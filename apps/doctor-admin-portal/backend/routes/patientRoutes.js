import express from 'express';
import * as patientController from '../controllers/patientController.js';
import * as healthRecordController from '../controllers/healthRecordController.js';
import * as alertController from '../controllers/alertController.js';
import { verifyAdmin, verifyDoctor, verifyToken } from '../middleware/authMiddleware.js';

const router = express.Router();

// ============================================
// PATIENT ROUTES
// ============================================

// Get all patients (Admin only)
router.get('/patients', verifyAdmin, patientController.getAllPatients);

// Get patient statistics
router.get('/patients/stats', verifyAdmin, patientController.getPatientStats);

// Get high-risk patients
router.get('/patients/high-risk', verifyAdmin, patientController.getHighRiskPatients);

// Create patient
router.post('/patients', verifyAdmin, patientController.createPatient);

// Get patient by ID
router.get('/patients/:patientId', verifyToken, patientController.getPatientById);

// Update patient
router.put('/patients/:patientId', verifyAdmin, patientController.updatePatient);

// Assign doctor to patient
router.post('/patients/assign-doctor', verifyAdmin, patientController.assignDoctor);

// Unassign doctor from patient
router.delete('/patients/:patientId/doctor', verifyAdmin, patientController.unassignDoctor);

// Get patient health timeline
router.get('/patients/:patientId/timeline', verifyToken, patientController.getPatientHealthTimeline);

// ============================================
// HEALTH RECORD ROUTES
// ============================================

// Create health record for patient
router.post('/health-records', verifyToken, healthRecordController.createHealthRecord);

// Get health records for patient
router.get('/health-records/:patientId', verifyToken, healthRecordController.getHealthRecords);

// Get latest health record
router.get('/health-records/:patientId/latest', verifyToken, healthRecordController.getLatestHealthRecord);

// Update health record with notes
router.put('/health-records/:recordId', verifyToken, healthRecordController.updateHealthRecord);

// Add prescription to health record
router.post('/health-records/:recordId/prescription', verifyToken, healthRecordController.addPrescription);

// Get health trends
router.get('/health-records/:patientId/trends', verifyToken, healthRecordController.getHealthTrends);

// Check critical escalation
router.post('/health-records/:patientId/check-escalation', verifyAdmin, healthRecordController.checkCriticalEscalation);

// ============================================
// ALERT ROUTES
// ============================================

// Get all alerts (Admin)
router.get('/alerts', verifyAdmin, alertController.getAllAlerts);

// Get critical alerts
router.get('/alerts/critical', verifyAdmin, alertController.getCriticalAlerts);

// Get patient-specific alerts
router.get('/alerts/patient/:patientId', verifyToken, alertController.getPatientAlerts);

// Acknowledge alert
router.patch('/alerts/:alertId/acknowledge', verifyToken, alertController.acknowledgeAlert);

// Resolve alert
router.patch('/alerts/:alertId/resolve', verifyToken, alertController.resolveAlert);

// Get alert stats
router.get('/alerts/admin/stats', verifyAdmin, alertController.getAlertStats);

// Get high-risk count
router.get('/alerts/admin/high-risk-count', verifyAdmin, alertController.getHighRiskCount);

// Reassign alert
router.patch('/alerts/:alertId/reassign', verifyAdmin, alertController.reassignAlert);

export default router;
