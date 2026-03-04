# MedicalAI Platform (Patient + Doctor + Admin)

This repository is now organized as a clear multi-app workspace with separate app, service, and legacy areas.

## Workspace layout

- `apps/doctor-admin-portal` - doctor/admin web portal (`frontend` + `backend`)
- `apps/patient-backend` - patient-facing Node/Express API
- `apps/patient-mobile` - Expo mobile app
- `services/ai-python` - optional Python AI microservice
- `legacy/frontend-static` - older static frontend kept for reference
- `docs` - shared architecture and operational docs

For a full breakdown, see `docs/PROJECT_STRUCTURE.md`.

## Connected workflow

1. Doctor registers from doctor portal.
2. Admin verifies/rejects doctor from admin portal.
3. Verified doctors are exposed at `GET /api/public/doctors` on doctor/admin backend.
4. Patient mobile app consumes this verified list in `Find Doctor`.

## Run all services

### 1) Doctor/Admin backend (port 5000)

```bash
cd apps/doctor-admin-portal/backend
npm install
npm run dev
```

Set `.env`:

```env
PORT=5000
MONGODB_URI=your_mongodb_uri
JWT_SECRET=your_secret
JWT_EXPIRE=7d
PYTHON_AI_URL=http://127.0.0.1:8000
N8N_WEBHOOK_URL=
```

Seed admin (once):

```bash
npm run seed:admin
```

### 2) Doctor/Admin frontend (Vite)

```bash
cd apps/doctor-admin-portal/frontend
npm install
npm run dev
```

Optional `.env.local`:

```env
VITE_API_URL=http://localhost:5000/api
```

### 3) Patient backend (port 3000)

```bash
cd apps/patient-backend
npm install
npm run dev
```

### 4) Python AI service (optional)

```bash
cd services/ai-python
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
python service.py
```

### 5) Patient mobile app (Expo)

```bash
cd apps/patient-mobile
npm install
npx expo start
```

Set `apps/patient-mobile/.env`:

```env
EXPO_PUBLIC_API_BASE_URL=http://localhost:3000/api
EXPO_PUBLIC_DOCTOR_PORTAL_API_BASE_URL=http://localhost:5000
```

`EXPO_PUBLIC_DOCTOR_PORTAL_API_BASE_URL` can include or omit `/api`.

## Optional root scripts

If you use the root `package.json`, these shortcuts are available:

- `npm run dev:doctor-backend`
- `npm run dev:doctor-frontend`
- `npm run dev:patient-backend`
- `npm run dev:patient-mobile`
