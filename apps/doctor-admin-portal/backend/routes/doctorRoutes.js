import express from 'express';
import {
  getDoctorProfile,
  updateDoctorProfile,
  getDoctorDashboard,
  getDoctorAppointments,
  getDoctorAppointmentsNew,
  getDoctorAppointmentById,
  updateAppointmentStatus,
  acceptAppointment,
  startAppointmentVideoSession,
  completeAppointment,
  cancelAppointment,
  getDoctorPatients,
  getPatientProfile,
  updatePatientRiskLevel,
  listPatientPrescriptions,
  createPatientPrescriptionFromDoctor,
  listPatientDiagnostics,
  createPatientDiagnosticFromDoctor,
  getPatientHealthTrends,
  getDoctorAlerts,
  acknowledgeAlert,
  resolveAlert,
  getDoctorSchedule,
  updateSchedule,
  getDoctorEarnings,
  getDoctorReviews
} from '../controllers/doctorController.js';
import { verifyDoctor } from '../middleware/authMiddleware.js';

const router = express.Router();

// Profile
router.get('/profile', verifyDoctor, getDoctorProfile);
router.put('/profile', verifyDoctor, updateDoctorProfile);

// Dashboard
router.get('/dashboard', verifyDoctor, getDoctorDashboard);

// Appointments
router.get('/appointments', verifyDoctor, getDoctorAppointments);
router.get('/appointments-v2', verifyDoctor, getDoctorAppointmentsNew);
router.get('/appointments/:appointmentId', verifyDoctor, getDoctorAppointmentById);
router.put('/appointments/:appointmentId/status', verifyDoctor, updateAppointmentStatus);
router.patch('/appointments/:appointmentId/accept', verifyDoctor, acceptAppointment);
router.patch('/appointments/:appointmentId/video/start', verifyDoctor, startAppointmentVideoSession);
router.patch('/appointments/:appointmentId/complete', verifyDoctor, completeAppointment);
router.patch('/appointments/:appointmentId/cancel', verifyDoctor, cancelAppointment);

// Patients
router.get('/patients', verifyDoctor, getDoctorPatients);
router.get('/patients/:patientId', verifyDoctor, getPatientProfile);
router.patch('/patients/:patientId/risk', verifyDoctor, updatePatientRiskLevel);
router.get('/patients/:patientId/prescriptions', verifyDoctor, listPatientPrescriptions);
router.post('/patients/:patientId/prescriptions', verifyDoctor, createPatientPrescriptionFromDoctor);
router.get('/patients/:patientId/diagnostics', verifyDoctor, listPatientDiagnostics);
router.post('/patients/:patientId/diagnostics', verifyDoctor, createPatientDiagnosticFromDoctor);
router.get('/patients/:patientId/trends', verifyDoctor, getPatientHealthTrends);

// Alerts
router.get('/alerts', verifyDoctor, getDoctorAlerts);
router.patch('/alerts/:alertId/acknowledge', verifyDoctor, acknowledgeAlert);
router.patch('/alerts/:alertId/resolve', verifyDoctor, resolveAlert);

// Schedule
router.get('/schedule', verifyDoctor, getDoctorSchedule);
router.put('/schedule', verifyDoctor, updateSchedule);

// Earnings
router.get('/earnings', verifyDoctor, getDoctorEarnings);

// Reviews
router.get('/reviews', verifyDoctor, getDoctorReviews);

export default router;
