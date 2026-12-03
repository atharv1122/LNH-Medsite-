const express = require('express');
const path = require('path');
const cors = require('cors');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const pool = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Health check
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (error) {
    res.status(503).json({ status: 'degraded', database: 'disconnected', message: error.message });
  }
});

// ============================================================================
// AUTHENTICATION ROUTES (Patient Signup + User/Admin Login)
// ============================================================================

// POST /api/signup - Register a new patient account in MySQL `users` table
app.post('/api/signup', async (req, res) => {
  try {
    const { full_name, age, gender, blood_group, email, phone, password } = req.body;

    if (!full_name || !email || !phone || !password) {
      return res.status(400).json({ error: 'Name, email, phone, and password are required.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const [existing] = await pool.execute('SELECT id FROM users WHERE email = ?', [cleanEmail]);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'An account with this email already exists. Please log in.' });
    }

    const password_hash = await bcrypt.hash(password, 10);

    const [result] = await pool.execute(
      `INSERT INTO users (full_name, age, gender, blood_group, email, phone, password_hash, role)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'user')`,
      [
        full_name.trim(),
        age ? Number(age) : null,
        gender || 'Male',
        blood_group || 'O+',
        cleanEmail,
        phone.trim(),
        password_hash
      ]
    );

    res.status(201).json({
      message: 'Patient account created successfully!',
      user: {
        id: result.insertId,
        full_name: full_name.trim(),
        age: age ? Number(age) : null,
        gender: gender || 'Male',
        blood_group: blood_group || 'O+',
        email: cleanEmail,
        phone: phone.trim(),
        role: 'user'
      }
    });
  } catch (error) {
    console.error('Signup error:', error.message);
    res.status(500).json({ error: 'Failed to create account. Check database connection.' });
  }
});

// POST /api/login - Authenticate User or Admin against MySQL `users` table
app.post('/api/login', async (req, res) => {
  try {
    const { email, password, expectedRole } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const [rows] = await pool.execute('SELECT * FROM users WHERE email = ?', [cleanEmail]);

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = rows[0];
    if (expectedRole && user.role !== expectedRole) {
      return res.status(403).json({ error: `This account is not registered as ${expectedRole}.` });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    res.json({
      message: 'Login successful',
      user: {
        id: user.id,
        full_name: user.full_name,
        age: user.age,
        gender: user.gender,
        blood_group: user.blood_group,
        email: user.email,
        phone: user.phone,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Login error:', error.message);
    res.status(500).json({ error: 'Login failed due to server error.' });
  }
});

// ============================================================================
// DOCTORS, APPOINTMENTS & FEEDBACK ROUTES
// ============================================================================

app.get('/api/doctors', async (req, res) => {
  try {
    const { department, search } = req.query;
    let sql = 'SELECT * FROM doctors WHERE is_active = 1';
    const params = [];

    if (department && department !== 'All') {
      sql += ' AND department = ?';
      params.push(department);
    }
    if (search) {
      sql += ' AND (full_name LIKE ? OR department LIKE ? OR qualification LIKE ?)';
      const likeVal = `%${search}%`;
      params.push(likeVal, likeVal, likeVal);
    }

    sql += ' ORDER BY department ASC, experience_years DESC';
    const [rows] = await pool.execute(sql, params);
    res.json(rows);
  } catch (error) {
    console.error('Error fetching doctors:', error.message);
    res.status(500).json({ error: 'Failed to retrieve doctor profiles.' });
  }
});

app.get('/api/appointments', async (req, res) => {
  try {
    const { doctor_id, date } = req.query;
    let sql = `
      SELECT a.*, d.full_name AS doctor_name, d.department, d.consultation_fee
      FROM appointments a
      JOIN doctors d ON a.doctor_id = d.id
      WHERE 1=1
    `;
    const params = [];

    if (doctor_id) {
      sql += ' AND a.doctor_id = ?';
      params.push(doctor_id);
    }
    if (date) {
      sql += ' AND a.appointment_date = ?';
      params.push(date);
    }

    sql += ' ORDER BY a.appointment_date DESC, a.created_at DESC LIMIT 100';
    const [rows] = await pool.execute(sql, params);
    res.json(rows);
  } catch (error) {
    console.error('Error fetching appointments:', error.message);
    res.status(500).json({ error: 'Failed to retrieve appointments.' });
  }
});

app.post('/api/appointments', async (req, res) => {
  try {
    const {
      patient_name,
      patient_email,
      patient_phone,
      patient_age,
      patient_gender,
      blood_group,
      doctor_id,
      appointment_date,
      time_slot,
      reason
    } = req.body;

    if (!patient_name || !patient_email || !patient_phone || !patient_age || !doctor_id || !appointment_date || !time_slot) {
      return res.status(400).json({ error: 'Please fill in all required appointment fields.' });
    }

    const [existing] = await pool.execute(
      `SELECT id FROM appointments
       WHERE doctor_id = ? AND appointment_date = ? AND time_slot = ? AND status != 'Cancelled'`,
      [doctor_id, appointment_date, time_slot]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        error: 'This time slot is already booked for the selected doctor. Please pick another slot.'
      });
    }

    const reference_code = 'LNH-' + new Date().getFullYear() + '-' + Math.floor(1000 + Math.random() * 9000);

    const [result] = await pool.execute(
      `INSERT INTO appointments
        (reference_code, patient_name, patient_email, patient_phone, patient_age, patient_gender, blood_group, doctor_id, appointment_date, time_slot, reason)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        reference_code,
        patient_name.trim(),
        patient_email.trim(),
        patient_phone.trim(),
        Number(patient_age),
        patient_gender || 'Male',
        blood_group || 'O+',
        Number(doctor_id),
        appointment_date,
        time_slot,
        reason ? reason.trim() : null
      ]
    );

    res.status(201).json({
      message: 'Appointment booked successfully!',
      appointmentId: result.insertId,
      reference_code
    });
  } catch (error) {
    console.error('Error booking appointment:', error.message);
    res.status(500).json({ error: 'Unable to book appointment. Please check database connectivity.' });
  }
});

app.patch('/api/appointments/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!['Confirmed', 'Completed', 'Cancelled'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status value.' });
    }
    await pool.execute('UPDATE appointments SET status = ? WHERE id = ?', [status, id]);
    res.json({ message: 'Appointment status updated.' });
  } catch (error) {
    console.error('Error updating status:', error.message);
    res.status(500).json({ error: 'Failed to update appointment status.' });
  }
});

app.get('/api/feedback', async (req, res) => {
  try {
    const [rows] = await pool.execute(`
      SELECT f.*, d.full_name AS doctor_name
      FROM feedback f
      LEFT JOIN doctors d ON f.doctor_id = d.id
      ORDER BY f.created_at DESC
      LIMIT 30
    `);
    res.json(rows);
  } catch (error) {
    console.error('Error fetching feedback:', error.message);
    res.status(500).json({ error: 'Failed to load patient feedback.' });
  }
});

app.post('/api/feedback', async (req, res) => {
  try {
    const { patient_name, patient_email, department, doctor_id, rating, comments } = req.body;

    if (!patient_name || !department || !rating || !comments) {
      return res.status(400).json({ error: 'Name, department, rating, and comments are required.' });
    }

    const numericRating = Number(rating);
    if (numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5.' });
    }

    const [result] = await pool.execute(
      `INSERT INTO feedback (patient_name, patient_email, department, doctor_id, rating, comments)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        patient_name.trim(),
        patient_email ? patient_email.trim() : null,
        department,
        doctor_id ? Number(doctor_id) : null,
        numericRating,
        comments.trim()
      ]
    );

    res.status(201).json({
      message: 'Thank you for sharing your feedback!',
      feedbackId: result.insertId
    });
  } catch (error) {
    console.error('Error saving feedback:', error.message);
    res.status(500).json({ error: 'Failed to submit feedback.' });
  }
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`LNH Medsite server running at http://localhost:${PORT}`);
});
