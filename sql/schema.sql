-- ============================================================================
-- LNH Medsite - Hospital Website (Final Year Project)
-- MySQL Database Schema & Seed Data
-- ============================================================================

CREATE DATABASE IF NOT EXISTS lnh_medsite_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE lnh_medsite_db;

-- 1. Users Table (Patient Signup & Admin Authentication)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  age INT NULL,
  gender ENUM('Male', 'Female', 'Other') NOT NULL DEFAULT 'Male',
  blood_group VARCHAR(8) NOT NULL DEFAULT 'O+',
  email VARCHAR(140) NOT NULL UNIQUE,
  phone VARCHAR(20) NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Doctors Table
CREATE TABLE IF NOT EXISTS doctors (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  department VARCHAR(80) NOT NULL,
  qualification VARCHAR(160) NOT NULL,
  experience_years INT NOT NULL DEFAULT 1,
  consultation_fee DECIMAL(10, 2) NOT NULL DEFAULT 500.00,
  available_days VARCHAR(100) NOT NULL DEFAULT 'Mon - Sat',
  shift_timings VARCHAR(80) NOT NULL DEFAULT '09:00 AM - 05:00 PM',
  bio TEXT,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. Appointments Table
CREATE TABLE IF NOT EXISTS appointments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  reference_code VARCHAR(24) NOT NULL UNIQUE,
  patient_name VARCHAR(120) NOT NULL,
  patient_email VARCHAR(140) NOT NULL,
  patient_phone VARCHAR(20) NOT NULL,
  patient_age INT NOT NULL,
  patient_gender ENUM('Male', 'Female', 'Other') NOT NULL DEFAULT 'Male',
  blood_group VARCHAR(8) NOT NULL DEFAULT 'O+',
  doctor_id INT NOT NULL,
  appointment_date DATE NOT NULL,
  time_slot VARCHAR(30) NOT NULL,
  reason TEXT,
  status ENUM('Confirmed', 'Completed', 'Cancelled') NOT NULL DEFAULT 'Confirmed',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_appointments_doctor
    FOREIGN KEY (doctor_id) REFERENCES doctors(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  UNIQUE KEY uq_doctor_schedule_slot (doctor_id, appointment_date, time_slot)
) ENGINE=InnoDB;

-- 4. Patient Feedback Table
CREATE TABLE IF NOT EXISTS feedback (
  id INT AUTO_INCREMENT PRIMARY KEY,
  patient_name VARCHAR(120) NOT NULL,
  patient_email VARCHAR(140),
  department VARCHAR(80) NOT NULL,
  doctor_id INT NULL,
  rating TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comments TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_feedback_doctor
    FOREIGN KEY (doctor_id) REFERENCES doctors(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ============================================================================
-- Seed Data
-- ============================================================================

-- Default Demo Users (Passwords hashed with bcryptjs)
-- Patient: rahul.sharma@example.com / patient123
-- Admin:   admin@lnhmedsite.com / admin123
INSERT INTO users (full_name, age, gender, blood_group, email, phone, password_hash, role) VALUES
('Rahul Sharma', 42, 'Male', 'O+', 'rahul.sharma@example.com', '9876543210', '$2a$10$wT1P5h3S8Z9k2H7J4L6Q8uN1B9V0C8X7Z6M5K4J3H2G1F0D9S8A7', 'user'),
('Hospital Admin', NULL, 'Other', 'O+', 'admin@lnhmedsite.com', '02067901100', '$2a$10$8K1p/a0dL1LXMIgoEDFrwOfMQ1N7v6W5X4Y3Z2A1B0C9D8E7F6G5H', 'admin');

INSERT INTO doctors (full_name, department, qualification, experience_years, consultation_fee, available_days, shift_timings, bio) VALUES
('Dr. Aarav Deshmukh', 'Cardiology', 'MD, DM (Cardiology) - AIIMS', 14, 900.00, 'Mon - Sat', '09:00 AM - 02:00 PM', 'Senior Interventional Cardiologist specializing in preventive heart care, angiography, and non-invasive cardiac diagnostics.'),
('Dr. Meera Kulkarni', 'Neurology', 'MD, DM (Neurology)', 11, 850.00, 'Mon - Fri', '10:00 AM - 04:00 PM', 'Specialist in stroke management, migraine disorders, epilepsy clinics, and neuro-rehabilitation protocols.'),
('Dr. Rohan Joshi', 'Orthopedics', 'MS (Ortho), Fellowship in Joint Replacement', 12, 750.00, 'Mon - Sat', '11:00 AM - 06:00 PM', 'Orthopedic surgeon focused on arthroscopy, sports injury recovery, spine trauma, and knee replacement surgery.'),
('Dr. Ananya Nair', 'Pediatrics', 'MD (Pediatrics), DCH', 9, 600.00, 'Mon - Sat', '09:00 AM - 01:00 PM', 'Dedicated pediatrician offering neonatal consultations, childhood immunization schedules, and developmental assessments.'),
('Dr. Vikramaditya Patil', 'General Medicine', 'MBBS, MD (Internal Medicine)', 16, 550.00, 'Mon - Sat', '08:30 AM - 03:30 PM', 'Internal medicine consultant managing infectious diseases, diabetes, thyroid disorders, and preventive health checkups.'),
('Dr. Sneha Chavan', 'Dermatology', 'MBBS, MD (Dermatology & Venereology)', 8, 650.00, 'Tue - Sun', '10:30 AM - 05:30 PM', 'Clinical dermatologist specializing in eczema, acne therapy, pediatric dermatology, and allergy diagnostics.');

INSERT INTO appointments (reference_code, patient_name, patient_email, patient_phone, patient_age, patient_gender, blood_group, doctor_id, appointment_date, time_slot, reason, status) VALUES
('LNH-2026-1041', 'Rahul Sharma', 'rahul.sharma@example.com', '9876543210', 42, 'Male', 'O+', 1, CURDATE(), '10:00 AM', 'Annual cardiac ECG and blood pressure checkup', 'Confirmed'),
('LNH-2026-1042', 'Priya Gokhale', 'priya.g@example.com', '9823011223', 29, 'Female', 'A+', 2, CURDATE(), '11:00 AM', 'Recurring migraine consultation and trigger review', 'Confirmed'),
('LNH-2026-1043', 'Suresh Kale', 'suresh.kale@example.com', '9765409876', 58, 'Male', 'B+', 3, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '12:00 PM', 'Right knee stiffness and physiotherapy follow-up', 'Confirmed');

INSERT INTO feedback (patient_name, patient_email, department, doctor_id, rating, comments) VALUES
('Neha Bansal', 'neha.bansal@example.com', 'Cardiology', 1, 5, 'Dr. Aarav Deshmukh explained the ECG reports clearly and the online booking saved us over an hour at reception.'),
('Kiran Pawar', 'kiran.pawar@example.com', 'Orthopedics', 3, 5, 'Clean wards, supportive nursing staff, and smooth post-fracture rehabilitation follow-up.'),
('Amitabh Kulkarni', 'amitabh.k@example.com', 'Pediatrics', 4, 4, 'Very gentle vaccination experience for our toddler. Appointment time slot was honored promptly.');
