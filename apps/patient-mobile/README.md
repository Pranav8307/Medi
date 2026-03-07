# CarePulse AI User Mobile App (React Native + Expo)

This app is the **patient/user-side mobile app** ported from the existing web user experience.

## Feature Coverage (from existing frontend)

- Auth: login/register with JWT session persistence
- Dashboard: system status, emergency access, quick links
- Appointments: book, list, reschedule, cancel, delete
- Diagnostics: list reports + Python AI explanation per report
- E-Prescriptions: active/history/expired tabs + order actions
- Find Doctors: specialty/location search UI
- Video Consultation: consultation controls + live transcript simulation
- Order History: track/reorder/details flow
- Analytics: healthcare KPI dashboard
- AI Assistant: Groq response + Python triage + voice output
- Voice Automation: speech-to-text commands, confirmation workflow, and voice feedback

## Architecture for future doctor/admin apps

All clients (patient mobile, doctor web, admin web) should use the same backend:

- `apps/patient-backend` provides shared auth + role model (`patient`, `doctor`, `admin`)
- Future doctor/admin frontends should call existing role-safe endpoints and new role endpoints
- AI capability is shared through `/api/ai/*`
- Voice command automation is exposed via `/api/voice-command`
- Python intelligence is shared through `services/ai-python` and bridged via backend route

## Run Instructions

## 1) Start backend

```powershell
cd apps/patient-backend
npm install
npm start
```

Backend URL: `http://localhost:3000`

## 2) Start Python AI service (for real triage/explanations)

```powershell
cd services/ai-python
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python service.py
```

Python AI URL: `http://127.0.0.1:8000`

## 3) Start mobile app

```powershell
cd apps/patient-mobile
npm install
npx expo start
```

Optional web preview:

```powershell
npm run web
```

## Environment setup (`apps/patient-mobile/.env`)

Copy `.env.example` to `.env` and set API base:

- Android emulator: `EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:3000/api`
- iOS simulator/web: `EXPO_PUBLIC_API_BASE_URL=http://localhost:3000/api`
- Real phone: `EXPO_PUBLIC_API_BASE_URL=http://YOUR_PC_LAN_IP:3000/api`

For doctor/admin verified doctor sync (recommended):

- `EXPO_PUBLIC_DOCTOR_PORTAL_API_BASE_URL=http://localhost:5000`
- or `EXPO_PUBLIC_DOCTOR_PORTAL_API_BASE_URL=http://localhost:5000/api`

When this is set and the doctor/admin backend is running, `Find Doctor` shows admin-verified doctors from that system.

## Backend environment (`apps/patient-backend/.env`)

Ensure:

- `PORT=3000`
- `MONGODB_URI=...`
- `JWT_SECRET=...`
- `JWT_EXPIRE=7d`
- `GROQ_API_KEY=...`
- `PYTHON_AI_URL=http://127.0.0.1:8000`

Voice command endpoint:

- `POST /api/voice-command` (JWT required)
- Handles intent classification + confirmation-safe execution for appointment and navigation actions

`DEEPGRAM_API_KEY` and `N8N_WEBHOOK_URL` are optional unless you use those flows.
