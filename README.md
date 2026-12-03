# LNH Medsite — Hospital Website (Final Year Project)

A full-stack, responsive Hospital Management, Patient Portal & Admin Dashboard built with **HTML5, CSS3, JavaScript, Node.js (Express), bcryptjs, and MySQL**.

## Key Features
- **Patient Sign Up & Login (`users` table)**: Secure patient registration and authentication using `bcryptjs` password hashing.
- **Hospital Admin Dashboard**: Role-based admin login showing total appointments, confirmed/completed/cancelled counts, OPD time-slot distribution, department load, and full booking details with status controls.
- **6 Specialized Medical Departments**: Cardiology, Neurology, Orthopedics, Pediatrics, General Medicine, and Dermatology.
- **Doctor Profiles Directory**: Filterable specialist cards displaying qualifications, years of experience, consultation fees, and OPD timings.
- **Conflict-Safe Appointment Booking**: Real-time OPD slot booking with composite unique validation (`UNIQUE KEY (doctor_id, appointment_date, time_slot)`) to prevent double-booking.
- **Patient Feedback & Ratings**: Interactive 5-star review system linked to hospital departments.
- **Embedded Google Maps**: Interactive hospital campus map and travel directions.

---

## Tech Stack
| Layer | Technology |
| :--- | :--- |
| **Frontend** | HTML5, CSS3 (Responsive Grid & Flex), Vanilla JavaScript (ES6+) |
| **Backend** | Node.js, Express.js (`REST API`), `bcryptjs` |
| **Database** | MySQL 8.0 (`mysql2/promise` connection pool) |
| **Location Services** | Embedded Google Maps & Directions |

---

## Project Folder Structure
```text
lnh-medsite/
├── public/
│   ├── index.html        # Responsive hospital portal, login/signup & admin dashboard
│   ├── style.css         # Custom responsive stylesheet
│   └── app.js            # Frontend API integration
├── sql/
│   └── schema.sql        # MySQL tables (users, doctors, appointments, feedback) + seed data
├── db.js                 # MySQL connection pool configuration
├── server.js             # Express REST API & auth endpoints
├── .env.example          # Sample environment variables
├── .gitignore            # Git ignore rules
├── package.json          # Node dependencies & start scripts
└── README.md             # Project documentation
```

---

## Local Setup & Installation

### 1. Install Node.js dependencies
```bash
npm install
```

### 2. Import the MySQL Database
```bash
mysql -u root -p < sql/schema.sql
```

### 3. Configure Environment Variables
```bash
cp .env.example .env
```
Update `.env` with your MySQL password.

### 4. Start the Server
```bash
npm start
```
Open `http://localhost:3000` in your browser.

---

## Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit: LNH Medsite full-stack hospital portal"
git branch -M main
git remote add origin https://github.com/<your-username>/lnh-medsite.git
git push -u origin main
```

---

## REST API Endpoints
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Check Express & MySQL connection health |
| `POST` | `/api/signup` | Register a new patient account in MySQL `users` table |
| `POST` | `/api/login` | Authenticate Patient (`user`) or Hospital Admin (`admin`) |
| `GET` | `/api/doctors` | List active doctor profiles (supports `?department=` & `?search=`) |
| `GET` | `/api/appointments` | List all appointments with doctor & patient details |
| `POST` | `/api/appointments` | Create a new appointment (checks slot availability) |
| `PATCH` | `/api/appointments/:id/status` | Update status (`Confirmed`, `Completed`, `Cancelled`) |
| `GET` | `/api/feedback` | Fetch patient feedback and ratings |
| `POST` | `/api/feedback` | Submit a new patient review |
