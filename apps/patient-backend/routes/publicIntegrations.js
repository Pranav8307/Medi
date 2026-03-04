const express = require('express');
const {
  verifyPatientBackendSyncKey,
  syncExternalAppointmentStatus,
} = require('../controllers/integrationController');

const router = express.Router();

router.patch(
  '/appointments/:externalId/status',
  verifyPatientBackendSyncKey,
  syncExternalAppointmentStatus
);

module.exports = router;
