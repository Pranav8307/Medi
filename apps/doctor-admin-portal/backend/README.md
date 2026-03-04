# Backend README

## Backend Structure

This is a REST API backend for the MedBook Healthcare platform built with Express.js.

### Folder Structure
```
backend/
├── config/          # Configuration files
├── controllers/     # Business logic
│   ├── authController.js
│   ├── adminController.js
│   └── doctorController.js
├── middleware/      # Express middleware
│   └── authMiddleware.js
├── models/          # Database models (Mongoose schemas)
├── routes/          # API routes
│   ├── authRoutes.js
│   ├── adminRoutes.js
│   └── doctorRoutes.js
├── utils/           # Utility functions
├── .env             # Environment variables
├── package.json     # Dependencies
└── server.js        # Main server file
```

### Installation

```bash
npm install
```

### Running the Server

Development mode (with auto-reload):
```bash
npm run dev
```

Production mode:
```bash
npm start
```

Server runs on `http://localhost:5000` by default.

### API Endpoints

#### Authentication
- `POST /api/auth/admin/login` - Admin login
- `POST /api/auth/doctor/login` - Doctor login
- `POST /api/auth/doctor/register` - Doctor registration
- `POST /api/auth/logout` - Logout

#### Public Routes (no auth)
- `GET /api/public/doctors` - List admin-verified and available doctors (for patient/mobile discovery)
- `POST /api/public/integrations/appointments/sync` - Upsert appointment mirrored from patient backend
- `DELETE /api/public/integrations/appointments/:externalId` - Remove mirrored appointment by patient-backend id

When doctor-side appointment status changes and the appointment came from patient backend (`externalSource=patient-backend`), this backend also attempts a callback to patient backend:

- `PATCH {PATIENT_BACKEND_SYNC_BASE_URL}/api/public/integrations/appointments/:externalId/status`

#### Admin Routes (requires admin token)
- `GET /api/admin/stats` - Dashboard statistics
- `GET /api/admin/doctors` - Get all doctors
- `GET /api/admin/doctors/:id` - Get doctor details
- `PUT /api/admin/doctors/:id/verify` - Verify doctor
- `PUT /api/admin/doctors/:id/reject` - Reject doctor
- `GET /api/admin/appointments` - Get all appointments
- `GET /api/admin/feedback` - Get feedback
- `GET /api/admin/reports` - Get reports

#### Doctor Routes (requires doctor token)
- `GET /api/doctor/profile` - Get doctor profile
- `PUT /api/doctor/profile` - Update doctor profile
- `GET /api/doctor/dashboard` - Get dashboard stats
- `GET /api/doctor/appointments` - Get all appointments
- `GET /api/doctor/appointments/:appointmentId` - Get appointment details
- `PUT /api/doctor/appointments/:appointmentId/status` - Update appointment status
- `GET /api/doctor/patients` - Get all patients
- `GET /api/doctor/schedule` - Get schedule
- `PUT /api/doctor/schedule` - Update schedule
- `GET /api/doctor/earnings` - Get earnings
- `GET /api/doctor/reviews` - Get reviews

### Environment Variables

Create a `.env` file in the backend folder:
```
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/medbook
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRE=7d
PYTHON_AI_URL=http://127.0.0.1:8000
N8N_WEBHOOK_URL=
DOCTOR_PORTAL_SYNC_KEY=
PATIENT_BACKEND_SYNC_BASE_URL=http://localhost:3000
PATIENT_BACKEND_SYNC_KEY=
```

`PYTHON_AI_URL` and `N8N_WEBHOOK_URL` are optional. If set:
- doctor registration sends a lightweight Python triage insight payload
- doctor registration/verification/rejection emits n8n workflow events

`DOCTOR_PORTAL_SYNC_KEY` is optional but recommended. When set, incoming integration sync calls must include the same value in the `x-sync-key` header.

`PATIENT_BACKEND_SYNC_BASE_URL` controls where reverse status callbacks are sent for mirrored appointments. `PATIENT_BACKEND_SYNC_KEY` is optional; when omitted, callbacks reuse `DOCTOR_PORTAL_SYNC_KEY`.

### Default Credentials

**Admin:**
- Email: `admin@medbook.com`
- Password: `admin123`

### Notes
- Currently using mock data (in-memory arrays)
- Replace with MongoDB integration in models folder for production
- JWT tokens are required for protected routes
- Include token in Authorization header: `Authorization: Bearer <token>`
