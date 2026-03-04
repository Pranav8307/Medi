import Patient from '../models/Patient.js';
import User from '../models/User.js';
import HealthRecord from '../models/HealthRecord.js';
import Alert from '../models/Alert.js';
import { asyncHandler, ApiError } from '../utils/errors.js';
import { calculateHealthScore, generateHealthSummary } from '../utils/helpers.js';

/**
 * Get all patients with pagination and filtering
 */
export const getAllPatients = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, search, doctorId, riskLevel } = req.query;
  const skip = (page - 1) * limit;

  let query = {};
  
  if (search) {
    const user = await User.findOne({ name: new RegExp(search, 'i'), role: 'patient' });
    if (user) {
      query.userId = user._id;
    }
  }

  if (doctorId) {
    query.assignedDoctorId = doctorId;
  }

  if (riskLevel) {
    query.riskLevel = riskLevel;
  }

  const patients = await Patient.find(query)
    .populate('userId', 'name email phone')
    .populate('assignedDoctorId', 'specialization')
    .skip(skip)
    .limit(Number(limit))
    .sort({ createdAt: -1 });

  const total = await Patient.countDocuments(query);

  res.status(200).json({
    success: true,
    message: 'Patients retrieved successfully',
    data: patients,
    pagination: {
      total,
      pages: Math.ceil(total / limit),
      currentPage: Number(page),
    },
  });
});

/**
 * Get single patient with health records and alerts
 */
export const getPatientById = asyncHandler(async (req, res) => {
  const { patientId } = req.params;

  const patient = await Patient.findById(patientId)
    .populate('userId', 'name email phone')
    .populate('assignedDoctorId', 'specialization userId');

  if (!patient) {
    throw new ApiError(404, 'Patient not found');
  }

  // Get latest health records (last 10)
  const healthRecords = await HealthRecord.find({ patientId })
    .sort({ createdAt: -1 })
    .limit(10);

  // Get active alerts
  const alerts = await Alert.find({ patientId, status: 'active' })
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    message: 'Patient details retrieved',
    data: {
      ...patient.toObject(),
      healthRecords,
      alerts,
    },
  });
});

/**
 * Create new patient record
 */
export const createPatient = asyncHandler(async (req, res) => {
  const { userId, dateOfBirth, gender, bloodType, address, medicalHistory, allergies, emergencyContact } = req.body;

  if (!userId || !dateOfBirth || !gender) {
    throw new ApiError(400, 'Required fields: userId, dateOfBirth, gender');
  }

  // Check if user exists
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  // Check if patient already exists
  const existingPatient = await Patient.findOne({ userId });
  if (existingPatient) {
    throw new ApiError(400, 'Patient record already exists for this user');
  }

  const patient = new Patient({
    userId,
    dateOfBirth,
    gender,
    bloodType,
    address,
    medicalHistory,
    allergies,
    emergencyContact,
  });

  await patient.save();

  res.status(201).json({
    success: true,
    message: 'Patient created successfully',
    data: patient,
  });
});

/**
 * Update patient information
 */
export const updatePatient = asyncHandler(async (req, res) => {
  const { patientId } = req.params;
  const { dateOfBirth, gender, bloodType, address, medicalHistory, allergies, emergencyContact, notes } = req.body;

  const patient = await Patient.findByIdAndUpdate(
    patientId,
    {
      dateOfBirth,
      gender,
      bloodType,
      address,
      medicalHistory,
      allergies,
      emergencyContact,
      notes,
    },
    { new: true }
  );

  if (!patient) {
    throw new ApiError(404, 'Patient not found');
  }

  res.status(200).json({
    success: true,
    message: 'Patient updated successfully',
    data: patient,
  });
});

/**
 * Assign patient to doctor
 */
export const assignDoctor = asyncHandler(async (req, res) => {
  const { patientId, doctorId } = req.body;

  if (!patientId || !doctorId) {
    throw new ApiError(400, 'patientId and doctorId required');
  }

  const patient = await Patient.findByIdAndUpdate(
    patientId,
    { assignedDoctorId: doctorId },
    { new: true }
  ).populate('assignedDoctorId', 'specialization userId');

  if (!patient) {
    throw new ApiError(404, 'Patient not found');
  }

  res.status(200).json({
    success: true,
    message: 'Doctor assigned to patient successfully',
    data: patient,
  });
});

/**
 * Remove doctor from patient
 */
export const unassignDoctor = asyncHandler(async (req, res) => {
  const { patientId } = req.params;

  const patient = await Patient.findByIdAndUpdate(
    patientId,
    { assignedDoctorId: null },
    { new: true }
  );

  if (!patient) {
    throw new ApiError(404, 'Patient not found');
  }

  res.status(200).json({
    success: true,
    message: 'Doctor removed from patient successfully',
    data: patient,
  });
});

/**
 * Get patient health timeline
 */
export const getPatientHealthTimeline = asyncHandler(async (req, res) => {
  const { patientId } = req.params;
  const { limit = 30 } = req.query;

  const healthRecords = await HealthRecord.find({ patientId })
    .populate('doctorId', 'userId')
    .sort({ createdAt: -1 })
    .limit(Number(limit));

  if (!healthRecords) {
    throw new ApiError(404, 'No health records found');
  }

  res.status(200).json({
    success: true,
    message: 'Patient health timeline retrieved',
    data: healthRecords,
  });
});

/**
 * Get high-risk patients
 */
export const getHighRiskPatients = asyncHandler(async (req, res) => {
  const { limit = 20 } = req.query;

  const patients = await Patient.find({ riskLevel: 'High' })
    .populate('userId', 'name email phone')
    .populate('assignedDoctorId', 'specialization userId')
    .limit(Number(limit))
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    message: 'High-risk patients retrieved',
    data: patients,
  });
});

/**
 * Get patient statistics for dashboard
 */
export const getPatientStats = asyncHandler(async (req, res) => {
  const totalPatients = await Patient.countDocuments();
  const lowRisk = await Patient.countDocuments({ riskLevel: 'Low' });
  const mediumRisk = await Patient.countDocuments({ riskLevel: 'Medium' });
  const highRisk = await Patient.countDocuments({ riskLevel: 'High' });
  const criticalRisk = await Patient.countDocuments({ riskLevel: 'Critical' });
  const assignedPatients = await Patient.countDocuments({ assignedDoctorId: { $exists: true, $ne: null } });

  res.status(200).json({
    success: true,
    message: 'Patient statistics retrieved',
    data: {
      totalPatients,
      assignedPatients,
      unassignedPatients: totalPatients - assignedPatients,
      riskDistribution: {
        low: lowRisk,
        medium: mediumRisk,
        high: highRisk,
        critical: criticalRisk,
      },
    },
  });
});
