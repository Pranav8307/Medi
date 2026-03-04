import express from 'express';
import * as doctorController from '../controllers/doctorController.js';
import { verifyDoctor, verifyToken } from '../middleware/authMiddleware.js';

const router = express.Router();

// ============================================
// DOCTOR DASHBOARD & PROFILE
// ============================================

// Get doctor dashboard
router.get('/dashboard', verifyDoctor, doctorController.getDoctorDashboard);

// Get doctor profile (existing, uses req.user.doctorId)
router.get('/profile', verifyDoctor, doctorController.getDoctorProfile);

// Update doctor profile
router.put('/profile', verifyDoctor, doctorController.updateDoctorProfile);

// ============================================
// DOCTOR'S PATIENTS
// ============================================

// Get all patients assigned to doctor
router.get('/patients', verifyDoctor, doctorController.getDoctorPatients);

// Get specific patient profile
router.get('/patients/:patientId', verifyDoctor, doctorController.getPatientProfile);

// Get patient health trends
router.get('/patients/:patientId/trends', verifyDoctor, doctorController.getPatientHealthTrends);

// ============================================
// DOCTOR'S APPOINTMENTS
// ============================================

// Get doctor's appointments
router.get('/appointments', verifyDoctor, doctorController.getDoctorAppointmentsNew);

// Accept appointment
router.patch('/appointments/:appointmentId/accept', verifyDoctor, doctorController.acceptAppointment);

// Complete appointment
router.patch('/appointments/:appointmentId/complete', verifyDoctor, doctorController.completeAppointment);

// Cancel appointment
router.patch('/appointments/:appointmentId/cancel', verifyDoctor, doctorController.cancelAppointment);

// ============================================
// DOCTOR'S ALERTS
// ============================================

// Get doctor's alerts
router.get('/alerts', verifyDoctor, doctorController.getDoctorAlerts);

// Acknowledge alert
router.patch('/alerts/:alertId/acknowledge', verifyDoctor, doctorController.acknowledgeAlert);

// Resolve alert
router.patch('/alerts/:alertId/resolve', verifyDoctor, doctorController.resolveAlert);

// ============================================
// DOCTOR'S REVIEWS (existing)
// ============================================

// Get doctor reviews
router.get('/reviews', verifyDoctor, doctorController.getDoctorReviews);

// Get appointments (existing)
router.get('/appointments-legacy', verifyDoctor, doctorController.getAppointments);

export default router;
