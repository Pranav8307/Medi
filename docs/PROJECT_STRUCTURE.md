# Project Structure

## Top-level layout

```text
MedicalAI-main/
├─ apps/
│  ├─ doctor-admin-portal/
│  │  ├─ backend/
│  │  └─ frontend/
│  ├─ patient-backend/
│  └─ patient-mobile/
├─ services/
│  └─ ai-python/
├─ legacy/
│  └─ frontend-static/
├─ docs/
└─ README.md
```

## Responsibility split

- `apps/doctor-admin-portal/backend`: doctor/admin auth, doctor verification workflow, public verified doctor endpoint.
- `apps/doctor-admin-portal/frontend`: doctor and admin web UI.
- `apps/patient-backend`: patient API and shared healthcare data routes.
- `apps/patient-mobile`: Expo mobile app for patients.
- `services/ai-python`: optional FastAPI-like Python microservice for triage and diagnostics helpers.
- `legacy/frontend-static`: old static frontend preserved for reference only.

## Cross-app integration contract

1. Doctor registers via doctor portal.
2. Admin verifies/rejects via admin portal.
3. Verified doctors are published via `GET /api/public/doctors` from doctor/admin backend.
4. Patient mobile consumes verified doctor data for discovery.

## Recommended start order

1. `apps/doctor-admin-portal/backend`
2. `apps/doctor-admin-portal/frontend`
3. `apps/patient-backend`
4. `services/ai-python` (optional)
5. `apps/patient-mobile`
