import Alert from '../models/Alert.js';
import HealthRecord from '../models/HealthRecord.js';
import Patient from '../models/Patient.js';
import { asyncHandler, ApiError } from '../utils/errors.js';

/**
 * Get all alerts with pagination and filtering
 */
export const getAllAlerts = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status = 'active', severity, doctorId } = req.query;
  const skip = (page - 1) * limit;

  let query = {};

  if (status) {
    query.status = status;
  }

  if (severity) {
    query.severity = severity;
  }

  if (doctorId) {
    query.doctorId = doctorId;
  }

  const alerts = await Alert.find(query)
    .populate('patientId', 'userId lastHealthScore riskLevel')
    .populate('doctorId', 'userId specialization')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(Number(limit));

  const total = await Alert.countDocuments(query);

  res.status(200).json({
    success: true,
    message: 'Alerts retrieved successfully',
    data: alerts,
    pagination: {
      total,
      pages: Math.ceil(total / limit),
      currentPage: Number(page),
    },
  });
});

/**
 * Get critical alerts only
 */
export const getCriticalAlerts = asyncHandler(async (req, res) => {
  const { limit = 10 } = req.query;

  const alerts = await Alert.find({ severity: 'Critical', status: 'active' })
    .populate('patientId', 'userId lastHealthScore riskLevel')
    .populate('doctorId', 'userId specialization')
    .sort({ createdAt: -1 })
    .limit(Number(limit));

  res.status(200).json({
    success: true,
    message: 'Critical alerts retrieved',
    data: alerts,
  });
});

/**
 * Get alerts for a specific patient
 */
export const getPatientAlerts = asyncHandler(async (req, res) => {
  const { patientId } = req.params;
  const { status = 'active' } = req.query;

  let query = { patientId };

  if (status) {
    query.status = status;
  }

  const alerts = await Alert.find(query)
    .populate('healthRecordId')
    .sort({ createdAt: -1 });

  if (!alerts) {
    throw new ApiError(404, 'No alerts found for this patient');
  }

  res.status(200).json({
    success: true,
    message: 'Patient alerts retrieved',
    data: alerts,
  });
});

/**
 * Get alerts for a doctor's assigned patients
 */
export const getDoctorAlerts = asyncHandler(async (req, res) => {
  const { doctorId } = req.params;
  const { status = 'active', limit = 20 } = req.query;

  // Get all patients assigned to this doctor
  const patients = await Patient.find({ assignedDoctorId: doctorId });
  const patientIds = patients.map((p) => p._id);

  let query = {
    patientId: { $in: patientIds },
  };

  if (status) {
    query.status = status;
  }

  const alerts = await Alert.find(query)
    .populate('patientId', 'userId lastHealthScore riskLevel')
    .sort({ createdAt: -1 })
    .limit(Number(limit));

  res.status(200).json({
    success: true,
    message: 'Doctor alerts retrieved',
    data: alerts,
  });
});

/**
 * Acknowledge an alert
 */
export const acknowledgeAlert = asyncHandler(async (req, res) => {
  const { alertId } = req.params;
  const { doctorId } = req.body;

  const alert = await Alert.findByIdAndUpdate(
    alertId,
    {
      status: 'acknowledged',
      acknowledgedAt: new Date(),
      acknowledgedByDoctorId: doctorId,
    },
    { new: true }
  ).populate('patientId', 'userId');

  if (!alert) {
    throw new ApiError(404, 'Alert not found');
  }

  res.status(200).json({
    success: true,
    message: 'Alert acknowledged',
    data: alert,
  });
});

/**
 * Resolve an alert
 */
export const resolveAlert = asyncHandler(async (req, res) => {
  const { alertId } = req.params;
  const { resolutionNotes, doctorId } = req.body;

  const alert = await Alert.findByIdAndUpdate(
    alertId,
    {
      status: 'resolved',
      resolutionNotes,
      resolvedAt: new Date(),
      acknowledgedByDoctorId: doctorId,
    },
    { new: true }
  ).populate('patientId', 'userId');

  if (!alert) {
    throw new ApiError(404, 'Alert not found');
  }

  // Check if patient can be marked as lower risk
  const activeAlerts = await Alert.countDocuments({
    patientId: alert.patientId,
    status: 'active',
  });

  if (activeAlerts === 0) {
    const latestRecord = await HealthRecord.findOne({
      patientId: alert.patientId,
    }).sort({ createdAt: -1 });

    if (latestRecord && latestRecord.riskLevel === 'High') {
      await Patient.findByIdAndUpdate(alert.patientId, {
        riskLevel: latestRecord.riskLevel,
      });
    }
  }

  res.status(200).json({
    success: true,
    message: 'Alert resolved',
    data: alert,
  });
});

/**
 * Get alert statistics
 */
export const getAlertStats = asyncHandler(async (req, res) => {
  const totalAlerts = await Alert.countDocuments();
  const activeAlerts = await Alert.countDocuments({ status: 'active' });
  const criticalAlerts = await Alert.countDocuments({ severity: 'Critical', status: 'active' });
  const highAlerts = await Alert.countDocuments({ severity: 'High', status: 'active' });
  const acknowledgedAlerts = await Alert.countDocuments({ status: 'acknowledged' });
  const resolvedAlerts = await Alert.countDocuments({ status: 'resolved' });

  const alertsByType = await Alert.aggregate([
    { $group: { _id: '$alertType', count: { $sum: 1 } } },
  ]);

  res.status(200).json({
    success: true,
    message: 'Alert statistics retrieved',
    data: {
      total: totalAlerts,
      active: activeAlerts,
      critical: criticalAlerts,
      high: highAlerts,
      acknowledged: acknowledgedAlerts,
      resolved: resolvedAlerts,
      byType: alertsByType,
    },
  });
});

/**
 * Get high-risk patient count
 */
export const getHighRiskCount = asyncHandler(async (req, res) => {
  const highRiskCount = await Patient.countDocuments({
    riskLevel: { $in: ['High', 'Critical'] },
  });

  const criticalCount = await Patient.countDocuments({
    riskLevel: 'Critical',
  });

  res.status(200).json({
    success: true,
    message: 'High-risk count retrieved',
    data: {
      highRiskPatients: highRiskCount,
      criticalPatients: criticalCount,
    },
  });
});

/**
 * Reassign alert to different doctor
 */
export const reassignAlert = asyncHandler(async (req, res) => {
  const { alertId } = req.params;
  const { newDoctorId } = req.body;

  if (!newDoctorId) {
    throw new ApiError(400, 'newDoctorId is required');
  }

  const alert = await Alert.findByIdAndUpdate(
    alertId,
    { doctorId: newDoctorId },
    { new: true }
  ).populate('patientId', 'userId');

  if (!alert) {
    throw new ApiError(404, 'Alert not found');
  }

  res.status(200).json({
    success: true,
    message: 'Alert reassigned successfully',
    data: alert,
  });
});
