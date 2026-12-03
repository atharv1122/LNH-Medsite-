// LNH Medsite - Frontend Controller (Connects to Node.js/Express + MySQL REST API with local fallback)
const FALLBACK_DOCTORS = [
  { id: 1, full_name: 'Dr. Aarav Deshmukh', department: 'Cardiology', qualification: 'MD, DM (Cardiology) - AIIMS', experience_years: 14, consultation_fee: 900, available_days: 'Mon - Sat', shift_timings: '09:00 AM - 02:00 PM', bio: 'Senior Interventional Cardiologist specializing in preventive heart care and non-invasive diagnostics.' },
  { id: 2, full_name: 'Dr. Meera Kulkarni', department: 'Neurology', qualification: 'MD, DM (Neurology)', experience_years: 11, consultation_fee: 850, available_days: 'Mon - Fri', shift_timings: '10:00 AM - 04:00 PM', bio: 'Specialist in stroke management, migraine disorders, epilepsy clinics, and neuro-rehabilitation.' },
  { id: 3, full_name: 'Dr. Rohan Joshi', department: 'Orthopedics', qualification: 'MS (Ortho), Fellowship in Joint Replacement', experience_years: 12, consultation_fee: 750, available_days: 'Mon - Sat', shift_timings: '11:00 AM - 06:00 PM', bio: 'Orthopedic surgeon focused on arthroscopy, sports injury recovery, and knee replacement.' },
  { id: 4, full_name: 'Dr. Ananya Nair', department: 'Pediatrics', qualification: 'MD (Pediatrics), DCH', experience_years: 9, consultation_fee: 600, available_days: 'Mon - Sat', shift_timings: '09:00 AM - 01:00 PM', bio: 'Dedicated pediatrician offering neonatal consultations and childhood immunization.' },
  { id: 5, full_name: 'Dr. Vikramaditya Patil', department: 'General Medicine', qualification: 'MBBS, MD (Internal Medicine)', experience_years: 16, consultation_fee: 550, available_days: 'Mon - Sat', shift_timings: '08:30 AM - 03:30 PM', bio: 'Internal medicine consultant managing infectious diseases, diabetes, and preventive checkups.' },
  { id: 6, full_name: 'Dr. Sneha Chavan', department: 'Dermatology', qualification: 'MBBS, MD (Dermatology)', experience_years: 8, consultation_fee: 650, available_days: 'Tue - Sun', shift_timings: '10:30 AM - 05:30 PM', bio: 'Clinical dermatologist specializing in eczema, acne therapy, and allergy diagnostics.' }
];

let doctorsCache = [];

async function loadDoctors() {
  const dept = document.getElementById('deptFilter').value;
  const search = document.getElementById('doctorSearch').value.trim();

  try {
    const params = new URLSearchParams();
    if (dept && dept !== 'All') params.set('department', dept);
    if (search) params.set('search', search);
    const res = await fetch(`/api/doctors?${params.toString()}`);
    if (!res.ok) throw new Error('API offline');
    doctorsCache = await res.json();
  } catch (err) {
    doctorsCache = FALLBACK_DOCTORS.filter(d => {
      const matchDept = dept === 'All' || d.department === dept;
      const matchSearch = !search || d.full_name.toLowerCase().includes(search.toLowerCase()) || d.department.toLowerCase().includes(search.toLowerCase());
      return matchDept && matchSearch;
    });
  }

  renderDoctors(doctorsCache);
  populateDoctorSelect(doctorsCache.length ? doctorsCache : FALLBACK_DOCTORS);
}

function renderDoctors(list) {
  const grid = document.getElementById('doctorsGrid');
  if (!list.length) {
    grid.innerHTML = `<div class="card"><p>No matching doctors found.</p></div>`;
    return;
  }
  grid.innerHTML = list.map(doc => `
    <div class="card" style="display:flex; flex-direction:column; justify-content:space-between;">
      <div>
        <span style="background:var(--primary-light); color:var(--primary-dark); padding:0.25rem 0.65rem; border-radius:999px; font-size:0.8rem; font-weight:700;">${doc.department}</span>
        <h3 style="margin-top:0.65rem;">${doc.full_name}</h3>
        <p style="font-size:0.88rem; color:var(--text-muted); margin-bottom:0.5rem;">${doc.qualification}</p>
        <p style="font-size:0.9rem; margin-bottom:0.85rem;">${doc.bio || ''}</p>
      </div>
      <div>
        <div style="font-size:0.85rem; color:var(--text-muted); border-top:1px solid var(--border); padding-top:0.75rem; margin-bottom:0.85rem;">
          <div><strong>Experience:</strong> ${doc.experience_years} Years | <strong>Fee:</strong> ₹${doc.consultation_fee}</div>
          <div><strong>Timings:</strong> ${doc.available_days} (${doc.shift_timings})</div>
        </div>
        <button class="btn btn-outline" style="width:100%;" onclick="selectDoctorForBooking(${doc.id})">Book with ${doc.full_name.split(' ').slice(0, 2).join(' ')}</button>
      </div>
    </div>
  `).join('');
}

function populateDoctorSelect(list) {
  const select = document.getElementById('appointmentDoctor');
  if (!select || select.options.length > 0) return;
  select.innerHTML = list.map(d => `<option value="${d.id}">${d.full_name} — ${d.department} (₹${d.consultation_fee})</option>`).join('');
}

window.selectDoctorForBooking = function(doctorId) {
  const select = document.getElementById('appointmentDoctor');
  if (select) select.value = String(doctorId);
  document.getElementById('appointments').scrollIntoView({ behavior: 'smooth' });
};

async function loadAppointments() {
  const container = document.getElementById('appointmentsList');
  try {
    const res = await fetch('/api/appointments');
    if (!res.ok) throw new Error('API unreachable');
    const rows = await res.json();
    container.innerHTML = rows.slice(0, 5).map(a => `
      <div style="padding:0.75rem; border:1px solid var(--border); border-radius:10px; background:#f8fafc;">
        <div style="display:flex; justify-content:space-between; font-size:0.82rem; font-weight:700; color:var(--primary-dark);">
          <span>${a.reference_code}</span>
          <span>${a.status}</span>
        </div>
        <div style="font-weight:700; margin-top:0.2rem;">${a.patient_name} (${a.patient_age} yrs)</div>
        <div style="font-size:0.86rem; color:var(--text-muted);">${a.doctor_name} (${a.department}) • ${String(a.appointment_date).slice(0, 10)} at ${a.time_slot}</div>
      </div>
    `).join('');
  } catch (err) {
    container.innerHTML = `<p style="color:var(--text-muted); font-size:0.9rem;">Connect MySQL and start <code>node server.js</code> to view live database bookings.</p>`;
  }
}

async function loadFeedback() {
  const container = document.getElementById('feedbackList');
  try {
    const res = await fetch('/api/feedback');
    if (!res.ok) throw new Error('API unreachable');
    const rows = await res.json();
    container.innerHTML = rows.map(f => `
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong>${f.patient_name}</strong>
          <span style="color:#d97706; font-weight:700;">${'★'.repeat(f.rating)}${'☆'.repeat(5 - f.rating)}</span>
        </div>
        <div style="font-size:0.82rem; color:var(--primary-dark); font-weight:600; margin-bottom:0.4rem;">Department: ${f.department}</div>
        <p style="font-size:0.92rem; color:var(--text-muted);">"${f.comments}"</p>
      </div>
    `).join('');
  } catch (err) {
    container.innerHTML = `<p style="color:var(--text-muted);">Start the Node.js & MySQL server to load live patient reviews.</p>`;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const dateInput = document.getElementById('appointmentDate');
  if (dateInput) dateInput.value = new Date().toISOString().split('T')[0];

  loadDoctors();
  loadAppointments();
  loadFeedback();

  document.getElementById('deptFilter').addEventListener('change', loadDoctors);
  document.getElementById('doctorSearch').addEventListener('input', loadDoctors);

  document.getElementById('appointmentForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const statusEl = document.getElementById('bookingStatusMsg');
    const payload = {
      patient_name: document.getElementById('patientName').value,
      patient_age: document.getElementById('patientAge').value,
      patient_email: document.getElementById('patientEmail').value,
      patient_phone: document.getElementById('patientPhone').value,
      doctor_id: document.getElementById('appointmentDoctor').value,
      appointment_date: document.getElementById('appointmentDate').value,
      time_slot: document.getElementById('appointmentSlot').value,
      reason: document.getElementById('appointmentReason').value
    };

    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Booking failed');
      statusEl.style.color = 'var(--success)';
      statusEl.textContent = `Confirmed! Reference ID: ${data.reference_code}`;
      e.target.reset();
      loadAppointments();
    } catch (err) {
      statusEl.style.color = 'var(--danger)';
      statusEl.textContent = err.message;
    }
  });

  document.getElementById('feedbackForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const statusEl = document.getElementById('feedbackStatusMsg');
    const payload = {
      patient_name: document.getElementById('fbName').value,
      department: document.getElementById('fbDept').value,
      rating: document.getElementById('fbRating').value,
      comments: document.getElementById('fbComments').value
    };

    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Submission failed');
      statusEl.style.color = 'var(--success)';
      statusEl.textContent = data.message;
      e.target.reset();
      loadFeedback();
    } catch (err) {
      statusEl.style.color = 'var(--danger)';
      statusEl.textContent = err.message;
    }
  });
});
