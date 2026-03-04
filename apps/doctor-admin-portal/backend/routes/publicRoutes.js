import express from 'express';
import { getPublicVerifiedDoctors } from '../controllers/publicController.js';
import {
	deleteExternalAppointment,
	upsertExternalAppointment,
	verifyDoctorPortalSyncKey,
} from '../controllers/integrationController.js';

const router = express.Router();

router.get('/doctors', getPublicVerifiedDoctors);
router.post(
	'/integrations/appointments/sync',
	verifyDoctorPortalSyncKey,
	upsertExternalAppointment
);
router.delete(
	'/integrations/appointments/:externalId',
	verifyDoctorPortalSyncKey,
	deleteExternalAppointment
);

export default router;
