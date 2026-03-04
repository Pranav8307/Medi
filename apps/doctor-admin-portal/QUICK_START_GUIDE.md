# 🚀 Quick Start & Testing Guide

## Installation & Setup

### 1. Backend Setup
```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Create .env file
cat > .env << EOF
MONGODB_URI=mongodb+srv://your-user:your-password@cluster.mongodb.net/medbook
JWT_SECRET=your_super_secret_key_here
JWT_EXPIRE=7d
PORT=5000
NODE_ENV=development
PYTHON_AI_URL=http://127.0.0.1:8000
N8N_WEBHOOK_URL=
EOF

# Start backend server
npm run dev
# Server will run on http://localhost:5000
```

### 2. Frontend Setup
```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Create .env.local file (optional, defaults to localhost:5000)
cat > .env.local << EOF
VITE_API_URL=http://localhost:5000/api
EOF

# Start frontend development server
npm run dev
# App will run on http://localhost:5173
```

---

## Testing the APIs

### Admin Authentication
```bash
# Admin Login
curl -X POST http://localhost:5000/api/auth/admin/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@medbook.com",
    "password": "admin123"
  }'

# Response will include JWT token
# Copy token for subsequent requests
```

### Doctor Authentication
```bash
# Doctor Login
curl -X POST http://localhost:5000/api/auth/doctor/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "doctor@example.com",
    "password": "password123"
  }'

# For subsequent requests, add header:
# Authorization: Bearer <token>
```

### Public Verified Doctors (for patient/mobile app)
```bash
curl -X GET http://localhost:5000/api/public/doctors
```

This endpoint returns only admin-verified doctors and is intended for app doctor discovery.

### Admin Endpoints - Examples

#### Get Dashboard Stats
```bash
curl -X GET http://localhost:5000/api/admin/stats \
  -H "Authorization: Bearer <token>"
```

#### Create Patient
```bash
curl -X POST http://localhost:5000/api/admin/patients \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "userId": "patient_user_id",
    "dateOfBirth": "1990-05-15",
    "gender": "Male",
    "bloodType": "O+",
    "address": "123 Main St",
    "emergencyContact": {
      "name": "John Doe",
      "phone": "+1234567890",
      "relationship": "Brother"
    }
  }'
```

#### Create Health Record (with AI Risk Scoring)
```bash
curl -X POST http://localhost:5000/api/admin/health-records \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "patientId": "patient_id",
    "bloodPressure": {
      "systolic": 145,
      "diastolic": 92
    },
    "heartRate": 85,
    "temperature": 98.6,
    "respiratoryRate": 18,
    "bloodSugar": 180,
    "weight": 75,
    "height": 175,
    "symptoms": ["Headache", "Fatigue"],
    "doctorNotes": "Patient reports recent stress"
  }'

# Response will include:
# - Calculated BMI
# - Health Score (0-100)
# - Risk Level (Low/Medium/High)
# - AI-generated health summary
# - Auto-generated alerts if needed
```

#### Get All Alerts
```bash
curl -X GET "http://localhost:5000/api/admin/alerts?page=1&limit=10&status=active" \
  -H "Authorization: Bearer <token>"
```

#### Resolve Alert
```bash
curl -X PATCH http://localhost:5000/api/admin/alerts/alert_id/resolve \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "resolutionNotes": "Patient started taking medication",
    "doctorId": "doctor_id"
  }'
```

### Doctor Endpoints - Examples

#### Get Doctor Dashboard
```bash
curl -X GET http://localhost:5000/api/doctor/dashboard \
  -H "Authorization: Bearer <doctor_token>"
```

#### Get Assigned Patients
```bash
curl -X GET "http://localhost:5000/api/doctor/patients?page=1&limit=20&riskLevel=High" \
  -H "Authorization: Bearer <doctor_token>"
```

#### Get Patient Health Trends
```bash
curl -X GET http://localhost:5000/api/doctor/patients/patient_id/trends \
  -H "Authorization: Bearer <doctor_token>"

# Response includes 30-day data for:
# - Blood Pressure (systolic/diastolic)
# - Heart Rate
# - Blood Sugar
# - Health Score
```

#### Get Doctor's Alerts
```bash
curl -X GET "http://localhost:5000/api/doctor/alerts?status=active&limit=20" \
  -H "Authorization: Bearer <doctor_token>"
```

#### Accept Appointment
```bash
curl -X PATCH http://localhost:5000/api/doctor/appointments/appointment_id/accept \
  -H "Authorization: Bearer <doctor_token>"
```

#### Complete Appointment
```bash
curl -X PATCH http://localhost:5000/api/doctor/appointments/appointment_id/complete \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <doctor_token>" \
  -d '{
    "notes": "Patient is recovering well. Continue current medications."
  }'
```

---

## Feature Verification Checklist

### Core Features
- [ ] Admin can view dashboard with stats
- [ ] Admin can manage doctors (view, verify, reject)
- [ ] Admin can manage patients (create, edit, delete)
- [ ] Admin can assign/unassign doctors to patients
- [ ] Admin can view all alerts
- [ ] Admin can export patient data as CSV
- [ ] Doctor can view assigned patients
- [ ] Doctor can view patient health timeline
- [ ] Doctor can view health trends
- [ ] Doctor can manage appointments
- [ ] Doctor can acknowledge and resolve alerts

### AI Features
- [ ] Health records auto-calculate risk score
- [ ] Risk categories: Low (≥60), Medium (30-59), High (<30)
- [ ] Alerts auto-generate for high-risk values
- [ ] Critical escalation triggers after 3 consecutive high-risk days
- [ ] AI health summary generates automatically

### Data Features
- [ ] All data persists in MongoDB
- [ ] Proper relationships between collections
- [ ] Pagination works on all list endpoints
- [ ] Filtering works (by risk level, status, etc.)
- [ ] Sorting works on most endpoints

### Security Features
- [ ] JWT authentication required for protected routes
- [ ] Admin can only access admin routes
- [ ] Doctor can only access their assigned patients
- [ ] Tokens expire after specified time
- [ ] Invalid tokens rejected with 401

---

## Common Test Scenarios

### Scenario 1: Creating and Monitoring a High-Risk Patient

1. **Create patient**
   - POST /api/admin/patients
   - Record patient info

2. **Assign doctor**
   - POST /api/admin/patients/assign-doctor
   - Link patient with doctor

3. **Create health record with high risk values**
   - POST /api/admin/health-records
   - BP: 160/95, Blood Sugar: 280
   - System automatically calculates High risk
   - Auto-generates alerts

4. **Create 2 more high-risk records (consecutive days)**
   - Repeat Step 3

5. **Check critical escalation**
   - POST /api/admin/health-records/:patientId/check-escalation
   - After 3 consecutive high days → CRITICAL alert created
   - Patient risk level updates to "Critical"

6. **Doctor views alerts**
   - GET /api/doctor/alerts
   - See the critical escalation alert

7. **Resolve alert**
   - PATCH /api/doctor/alerts/:alertId/resolve
   - Add resolution notes

### Scenario 2: Doctor Managing Appointments

1. **Doctor views dashboard**
   - GET /api/doctor/dashboard
   - See total patients, risk breakdown, pending appointments

2. **Doctor views appointments**
   - GET /api/doctor/appointments?status=scheduled
   - See all pending appointments

3. **Doctor accepts appointment**
   - PATCH /api/doctor/appointments/:id/accept
   - Status changes to "confirmed"

4. **Doctor completes appointment**
   - PATCH /api/doctor/appointments/:id/complete
   - Add consultation notes

### Scenario 3: Analytics & Reporting

1. **Admin views analytics**
   - GET /api/admin/analytics
   - See risk distribution pie chart data
   - Patient growth timeline
   - Alert statistics

2. **Admin exports data**
   - GET /api/admin/export/patients
   - Download CSV with all patient data

---

## Troubleshooting

### MongoDB Connection Issues
- Verify MongoDB URI in .env
- Check if IP is whitelisted in MongoDB Atlas
- Ensure password is URL-encoded if contains special chars

### JWT Token Errors
- Token might be expired (default 7 days)
- Ensure token is in Authorization header as: `Bearer <token>`
- Check if JWT_SECRET matches in .env

### CORS Issues (Frontend)
- Ensure backend CORS is configured
- Check if frontend URL matches CORS whitelist
- For local dev, should work with http://localhost:5173

### Port Already in Use
```bash
# Find process using port 5000
lsof -i:5000 (Mac/Linux)
netstat -ano | findstr:5000 (Windows)

# Kill the process
kill -9 <PID> (Mac/Linux)
taskkill /F /PID <PID> (Windows)
```

---

## Performance Optimization

### Database Queries
- All collections have proper indexes
- Limit returned fields when possible
- Use pagination for large datasets
- Pre-calculate health scores

### Frontend
- Implement lazy loading for patient lists
- Cache API responses where appropriate
- Use React.memo for chart components
- Implement virtual scrolling for long lists

---

## Next Frontend Components to Build

### Ready-to-Build Components
```jsx
// Charts
<RiskDistributionChart /> - Pie chart of risk levels
<PatientGrowthChart /> - Line chart of patient growth
<HealthScoreTrendChart /> - Line chart of health score trends

// Cards
<MetricCard /> - Dashboard stat cards
<AlertCard /> - Alert display component
<PatientCard /> - Patient summary card
<HealthRecordCard /> - Health record display

// Modals
<CreatePatientModal />
<AssignDoctorModal />
<CreateHealthRecordModal />

// Lists
<PatientList />
<DoctorList />
<AlertList />
<AppointmentList />

// Tables
<DataTable /> - Reusable table component
<PatientTable />
<HealthRecordsTable />
```

---

## API Response Examples

### Health Record Response
```json
{
  "success": true,
  "message": "Health record created successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "patientId": "507f1f77bcf86cd799439012",
    "bloodPressure": { "systolic": 145, "diastolic": 92 },
    "heartRate": 85,
    "temperature": 98.6,
    "bloodSugar": 180,
    "weight": 75,
    "height": 175,
    "bmi": 24.5,
    "healthScore": 62,
    "riskLevel": "Medium",
    "lifestyleRecommendations": "⚠️ High blood pressure detected...",
    "createdAt": "2024-03-02T10:30:00Z"
  }
}
```

### Alert Response
```json
{
  "success": true,
  "message": "Alerts retrieved successfully",
  "data": [
    {
      "_id": "507f1f77bcf86cd799439013",
      "patientId": {
        "_id": "507f1f77bcf86cd799439012",
        "userId": { "name": "John Patient", "email": "john@example.com" }
      },
      "alertType": "HighBloodPressure",
      "severity": "High",
      "message": "High blood pressure detected: 145/92...",
      "status": "active",
      "createdAt": "2024-03-02T10:30:00Z"
    }
  ],
  "pagination": {
    "total": 15,
    "pages": 2,
    "currentPage": 1
  }
}
```

---

## Support & Resources

- **MongoDB Atlas:** https://www.mongodb.com/cloud/atlas
- **React Documentation:** https://react.dev
- **Express Documentation:** https://expressjs.com
- **Recharts:** https://recharts.org
- **Framer Motion:** https://www.framer.com/motion/

---

**Status:** ✅ All backend endpoints ready for testing
**Next:** Build frontend pages to consume these APIs
