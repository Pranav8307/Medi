import express from 'express';
import {
	getPublicDoctorReviews,
	getPublicVerifiedDoctors,
	submitPublicDoctorReview,
} from '../controllers/publicController.js';
import {
	deleteExternalAppointment,
	upsertExternalAppointment,
	verifyDoctorPortalSyncKey,
} from '../controllers/integrationController.js';

const router = express.Router();

router.get('/doctors', getPublicVerifiedDoctors);
router.get('/doctors/:doctorId/reviews', getPublicDoctorReviews);
router.post('/doctors/:doctorId/reviews', submitPublicDoctorReview);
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
