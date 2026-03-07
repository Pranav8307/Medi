import express from 'express';
import {
  getDashboardStats,
  getAllDoctors,
  getDoctorById,
  verifyDoctor,
  rejectDoctor,
  suspendDoctor,
  unsuspendDoctor,
  deleteDoctor,
  getAppointments,
  getFeedback,
  getReports,
  getAnalytics,
  getActivityLogs,
  logActivity,
  exportPatientData,
  getSystemOverview,
} from '../controllers/adminController.js';
import * as patientController from '../controllers/patientController.js';
import * as healthRecordController from '../controllers/healthRecordController.js';
import * as alertController from '../controllers/alertController.js';
import { verifyAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

// ============================================
// DASHBOARD & OVERVIEW
// ============================================

// Dashboard stats (existing)
router.get('/stats', verifyAdmin, getDashboardStats);

// System overview
router.get('/overview', verifyAdmin, getSystemOverview);

// Analytics dashboard
router.get('/analytics', verifyAdmin, getAnalytics);

// ============================================
// DOCTOR MANAGEMENT
// ============================================

// Get all doctors
router.get('/doctors', verifyAdmin, getAllDoctors);

// Get single doctor
router.get('/doctors/:id', verifyAdmin, getDoctorById);

// Verify doctor
router.put('/doctors/:id/verify', verifyAdmin, verifyDoctor);

// Reject doctor
router.put('/doctors/:id/reject', verifyAdmin, rejectDoctor);

// Suspend doctor
router.patch('/doctors/:id/suspend', verifyAdmin, suspendDoctor);

// Unsuspend doctor
router.patch('/doctors/:id/unsuspend', verifyAdmin, unsuspendDoctor);

// Delete doctor
router.delete('/doctors/:id', verifyAdmin, deleteDoctor);

// ============================================
// PATIENT MANAGEMENT
// ============================================

// Get all patients
router.get('/patients', verifyAdmin, patientController.getAllPatients);

// Get patient statistics
router.get('/patients/stats', verifyAdmin, patientController.getPatientStats);

// Get high-risk patients
router.get('/patients/high-risk', verifyAdmin, patientController.getHighRiskPatients);

// Create new patient
router.post('/patients', verifyAdmin, patientController.createPatient);

// Get specific patient
router.get('/patients/:patientId', verifyAdmin, patientController.getPatientById);

// Update patient
router.put('/patients/:patientId', verifyAdmin, patientController.updatePatient);

// Assign doctor to patient
router.post('/patients/assign-doctor', verifyAdmin, patientController.assignDoctor);

// Unassign doctor from patient
router.delete('/patients/:patientId/doctor', verifyAdmin, patientController.unassignDoctor);

// Get patient health timeline
router.get('/patients/:patientId/timeline', verifyAdmin, patientController.getPatientHealthTimeline);

// ============================================
// HEALTH RECORDS
// ============================================

// Create health record
router.post('/health-records', verifyAdmin, healthRecordController.createHealthRecord);

// Get health records for patient
router.get('/health-records/:patientId', verifyAdmin, healthRecordController.getHealthRecords);

// Get latest health record
router.get('/health-records/:patientId/latest', verifyAdmin, healthRecordController.getLatestHealthRecord);

// Update health record
router.put('/health-records/:recordId', verifyAdmin, healthRecordController.updateHealthRecord);

// Add prescription
router.post('/health-records/:recordId/prescription', verifyAdmin, healthRecordController.addPrescription);

// Get health trends
router.get('/health-records/:patientId/trends', verifyAdmin, healthRecordController.getHealthTrends);

// Check critical escalation
router.post('/health-records/:patientId/check-escalation', verifyAdmin, healthRecordController.checkCriticalEscalation);

// ============================================
// ALERTS MANAGEMENT
// ============================================

// Get all alerts
router.get('/alerts', verifyAdmin, alertController.getAllAlerts);

// Get critical alerts
router.get('/alerts/critical', verifyAdmin, alertController.getCriticalAlerts);

// Get patient alerts
router.get('/alerts/patient/:patientId', verifyAdmin, alertController.getPatientAlerts);

// Get doctor's patient alerts
router.get('/alerts/doctor/:doctorId', verifyAdmin, alertController.getDoctorAlerts);

// Get alert statistics
router.get('/alerts/admin/stats', verifyAdmin, alertController.getAlertStats);

// Get high-risk count
router.get('/alerts/admin/high-risk-count', verifyAdmin, alertController.getHighRiskCount);

// Acknowledge alert
router.patch('/alerts/:alertId/acknowledge', verifyAdmin, alertController.acknowledgeAlert);

// Resolve alert
router.patch('/alerts/:alertId/resolve', verifyAdmin, alertController.resolveAlert);

// Reassign alert
router.patch('/alerts/:alertId/reassign', verifyAdmin, alertController.reassignAlert);

// ============================================
// APPOINTMENTS
// ============================================

// Get all appointments
router.get('/appointments', verifyAdmin, getAppointments);

// ============================================
// FEEDBACK & REPORTS
// ============================================

// Get feedback
router.get('/feedback', verifyAdmin, getFeedback);

// Get reports
router.get('/reports', verifyAdmin, getReports);

// ============================================
// ACTIVITY LOGS & AUDIT
// ============================================

// Get activity logs
router.get('/logs', verifyAdmin, getActivityLogs);

// Log activity
router.post('/logs', verifyAdmin, logActivity);

// ============================================
// DATA EXPORT
// ============================================

// Export patient data as CSV
router.get('/export/patients', verifyAdmin, exportPatientData);

export default router;
