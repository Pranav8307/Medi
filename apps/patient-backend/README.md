# Patient Backend API

Node/Express backend used by patient-facing clients in this workspace.

## Location

`apps/patient-backend`

## Quick start (PowerShell)

```powershell
cd apps/patient-backend
npm install
npm run dev
```

Server runs on port `3000` by default.

## Doctor portal sync

Appointments created/updated/deleted here are mirrored to the doctor/admin portal backend.

Set these environment variables in `apps/patient-backend`:

- `DOCTOR_PORTAL_SYNC_BASE_URL=http://localhost:5001`
- `DOCTOR_PORTAL_SYNC_KEY=your_shared_sync_key` (optional but recommended)
- `PATIENT_BACKEND_SYNC_KEY=your_shared_sync_key` (optional; used for doctor-portal -> patient-backend callbacks, defaults to `DOCTOR_PORTAL_SYNC_KEY` when omitted)

Optional Google Meet auto-creation (recommended for real scheduled Meet links):

- `GOOGLE_CALENDAR_SERVICE_ACCOUNT_EMAIL=...@....iam.gserviceaccount.com`
- `GOOGLE_CALENDAR_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"`
- `GOOGLE_CALENDAR_ID=primary` (or a specific calendar id)
- `GOOGLE_CALENDAR_IMPERSONATE_USER=doctor-or-admin@yourdomain.com` (required for many Workspace setups)

Reverse sync endpoint (called by doctor/admin backend when doctor updates status):

- `PATCH /api/public/integrations/appointments/:externalId/status`

## Core endpoints

- `GET /api/health` - health check
- `POST /api/auth/register` - patient registration
- `POST /api/auth/login` - login
- `GET /api/auth/doctors` - patient backend doctor listing
- `GET /api/appointments` / `POST /api/appointments` - appointment flows
- `GET /api/diagnostics` - diagnostics data
- `GET /api/prescriptions` - prescriptions data
- `POST /api/voice-command` - voice automation entrypoint

## Data and storage

- JSON-backed data for several modules under `apps/patient-backend/data/`
- MongoDB-backed entities where configured via models/controllers

## Notes

- Static legacy frontend lives at `legacy/frontend-static`.
- Mobile app integration lives at `apps/patient-mobile`.
- Optional Python AI integration target is `services/ai-python` via `PYTHON_AI_URL`.
