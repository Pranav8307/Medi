const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const validate = require('../middleware/validation');
const {
    getAppointments,
    getAppointment,
    createAppointment,
    updateAppointment,
    deleteAppointment,
    getVideoAppointments,
    startVideoSession,
    getVideoIntegrationStatus,
} = require('../controllers/appointmentController');

// All routes require authentication
router.use(auth);

// List appointments for current user
router.get('/', getAppointments);

// Create appointment (legacy endpoint used by some UIs)
router.post('/create-appointment', validate('appointment'), createAppointment);

// Video consultation views/actions
router.get('/video', getVideoAppointments);
router.post('/:id/video/start', startVideoSession);
router.get('/video/integration-status', getVideoIntegrationStatus);

// Get single appointment (with permission check)
router.get('/:id', getAppointment);

// Create appointment (with validation)
router.post('/', validate('appointment'), createAppointment);

// Update appointment (with validation and permission check)
router.put('/:id', updateAppointment);

// Delete appointment (with permission check)
router.delete('/:id', deleteAppointment);

module.exports = router;
