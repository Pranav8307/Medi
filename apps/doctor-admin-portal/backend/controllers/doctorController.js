import Doctor from '../models/Doctor.js';
import Appointment from '../models/Appointment.js';
import Review from '../models/Review.js';
import Patient from '../models/Patient.js';
import HealthRecord from '../models/HealthRecord.js';
import Alert from '../models/Alert.js';
import mongoose from 'mongoose';
import { asyncHandler, ApiError } from '../utils/errors.js';
import User from '../models/User.js';
import {
  syncAppointmentStatusToPatientBackend,
  createPatientPrescription,
  createPatientDiagnostic,
  listPatientPrescriptionsByEmail,
  listPatientDiagnosticsByEmail,
} from '../integrations/patientBackendSyncClient.js';

async function mirrorStatusToPatientBackend(appointment) {
  const result = await syncAppointmentStatusToPatientBackend(appointment);

  if (!result?.ok && !result?.skipped) {
    console.warn('Patient backend sync warning:', result.reason || 'Unknown sync failure');
  }
}

const VIDEO_JOIN_LEAD_MINUTES = 10;
const VIDEO_JOIN_GRACE_MINUTES = 60;

function normalizeDoctorLocation(location) {
  if (!location || typeof location !== 'object' || Array.isArray(location)) {
    throw new ApiError(400, 'Location must be an object');
  }

  const normalized = {
    clinicName: String(location.clinicName || '').trim(),
    addressLine1: String(location.addressLine1 || '').trim(),
    addressLine2: String(location.addressLine2 || '').trim(),
    city: String(location.city || '').trim(),
    state: String(location.state || '').trim(),
    country: String(location.country || '').trim(),
    postalCode: String(location.postalCode || '').trim(),
    latitude: null,
    longitude: null,
  };

  if (location.latitude !== undefined && location.latitude !== null && String(location.latitude).trim() !== '') {
    const latitude = Number(location.latitude);
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
      throw new ApiError(400, 'Latitude must be a number between -90 and 90');
    }
    normalized.latitude = latitude;
  }

  if (
    location.longitude !== undefined &&
    location.longitude !== null &&
    String(location.longitude).trim() !== ''
  ) {
    const longitude = Number(location.longitude);
    if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      throw new ApiError(400, 'Longitude must be a number between -180 and 180');
    }
    normalized.longitude = longitude;
  }

  if ((normalized.latitude === null) !== (normalized.longitude === null)) {
    throw new ApiError(400, 'Both latitude and longitude are required when adding coordinates');
  }

  const hasAnyLocationValue = Object.values(normalized).some((value) => value !== null && value !== '');
  const hasAnyAddressValue =
    normalized.clinicName ||
    normalized.addressLine1 ||
    normalized.addressLine2 ||
    normalized.city ||
    normalized.state ||
    normalized.country ||
    normalized.postalCode;

  if (hasAnyAddressValue) {
    if (!normalized.addressLine1) {
      throw new ApiError(400, 'Address line 1 is required when updating location');
    }
    if (!normalized.city) {
      throw new ApiError(400, 'City is required when updating location');
    }
    if (!normalized.state) {
      throw new ApiError(400, 'State is required when updating location');
    }
    if (!normalized.postalCode) {
      throw new ApiError(400, 'Postal code is required when updating location');
    }
  }

  if (normalized.postalCode && !/^[A-Za-z0-9][A-Za-z0-9 -]{2,9}$/.test(normalized.postalCode)) {
    throw new ApiError(400, 'Postal code format is invalid');
  }

  if (hasAnyLocationValue && !hasAnyAddressValue && normalized.latitude === null && normalized.longitude === null) {
    throw new ApiError(400, 'Provide either a valid address or both latitude and longitude');
  }

  if (!normalized.country) {
    normalized.country = 'India';
  }

  return normalized;
}

function isVideoJoinWindowOpen(appointmentDate) {
  const date = new Date(appointmentDate);
  if (Number.isNaN(date.getTime())) return false;

  const now = Date.now();
  const startsAt = date.getTime() - VIDEO_JOIN_LEAD_MINUTES * 60 * 1000;
  const endsAt = date.getTime() + VIDEO_JOIN_GRACE_MINUTES * 60 * 1000;

  return now >= startsAt && now <= endsAt;
}

export const getDoctorProfile = asyncHandler(async (req, res) => {
  const { doctorId } = req.user;

  const doctor = await Doctor.findById(doctorId).populate('userId', 'name email phone avatar');

  if (!doctor) {
    throw new ApiError(404, 'Doctor profile not found');
  }

  res.status(200).json({
    success: true,
    message: 'Doctor profile retrieved successfully',
    data: doctor,
  });
});

export const updateDoctorProfile = asyncHandler(async (req, res) => {
  const { doctorId } = req.user;
  const { bio, qualifications, consultationFee, availableSlots, workingDays, avatar, location } = req.body;

  const doctor = await Doctor.findById(doctorId);

  if (!doctor) {
    throw new ApiError(404, 'Doctor profile not found');
  }

  const doctorUpdates = {};

  if (typeof bio === 'string') {
    doctorUpdates.bio = bio.trim();
  }

  if (Array.isArray(qualifications)) {
    doctorUpdates.qualifications = qualifications
      .map((item) => String(item || '').trim())
      .filter(Boolean);
  } else if (typeof qualifications === 'string') {
    doctorUpdates.qualifications = qualifications
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  if (consultationFee !== undefined) {
    const normalizedFee = Number(consultationFee);
    if (!Number.isFinite(normalizedFee) || normalizedFee < 0) {
      throw new ApiError(400, 'Consultation fee must be a valid non-negative number');
    }
    doctorUpdates.consultationFee = normalizedFee;
  }

  if (Array.isArray(availableSlots)) {
    doctorUpdates.availableSlots = availableSlots
      .map((slot) => String(slot || '').trim())
      .filter(Boolean);
  }

  if (Array.isArray(workingDays)) {
    doctorUpdates.workingDays = workingDays
      .map((day) => String(day || '').trim())
      .filter(Boolean);
  }

  if (location !== undefined) {
    doctorUpdates.location = normalizeDoctorLocation(location);
  }

  if (avatar !== undefined) {
    if (avatar !== null && typeof avatar !== 'string') {
      throw new ApiError(400, 'Avatar must be a string URL');
    }

    const normalizedAvatar = typeof avatar === 'string' ? avatar.trim() : '';
    if (normalizedAvatar.length > 4_500_000) {
      throw new ApiError(400, 'Avatar image is too large (max 2 MB)');
    }
    if (normalizedAvatar && !/^https?:\/\//i.test(normalizedAvatar) && !/^data:image\//i.test(normalizedAvatar)) {
      throw new ApiError(400, 'Avatar must be a valid image URL');
    }

    await User.findByIdAndUpdate(doctor.userId, {
      $set: {
        avatar: normalizedAvatar || null,
      },
    });
  }

  if (Object.keys(doctorUpdates).length > 0) {
    doctor.set(doctorUpdates);
    await doctor.save();
  }

  const updatedDoctor = await Doctor.findById(doctorId).populate('userId', 'name email phone avatar');

  if (!updatedDoctor) {
    throw new ApiError(404, 'Doctor profile not found');
  }

  res.status(200).json({
    success: true,
    message: 'Doctor profile updated successfully',
    data: updatedDoctor,
  });
});

export const getDoctorSchedule = asyncHandler(async (req, res) => {
  const { doctorId } = req.user;

  const doctor = await Doctor.findById(doctorId);

  if (!doctor) {
    throw new ApiError(404, 'Doctor not found');
  }

  res.status(200).json({
    success: true,
    message: 'Doctor schedule retrieved successfully',
    data: {
      workingDays: doctor.workingDays,
      availableSlots: doctor.availableSlots,
      isAvailable: doctor.isAvailable,
      maxAppointmentsPerDay: doctor.maxAppointmentsPerDay,
      scheduleStatus: doctor.scheduleStatus,
      scheduleNotes: doctor.scheduleNotes,
    },
  });
});

export const updateSchedule = asyncHandler(async (req, res) => {
  const { doctorId } = req.user;
  const { workingDays, availableSlots, isAvailable, maxAppointmentsPerDay } = req.body;

  const doctor = await Doctor.findByIdAndUpdate(
    doctorId,
    {
      $set: {
        ...(workingDays && { workingDays }),
        ...(availableSlots && { availableSlots }),
        ...(isAvailable !== undefined && { isAvailable }),
        ...(typeof maxAppointmentsPerDay === 'number' && maxAppointmentsPerDay > 0 && {
          maxAppointmentsPerDay,
        }),
        scheduleStatus: 'approved',
        scheduleNotes: '',
      },
    },
    { new: true }
  );

  if (!doctor) {
    throw new ApiError(404, 'Doctor not found');
  }

  res.status(200).json({
    success: true,
    message: 'Doctor schedule updated successfully',
    data: doctor,
  });
});

export const getDoctorEarnings = asyncHandler(async (req, res) => {
  const { doctorId } = req.user;

  const appointments = await Appointment.find({
    doctorId,
    paymentStatus: 'completed',
  }).sort({ createdAt: -1 });

  const thisMonth = new Date().getMonth();
  const thisYear = new Date().getFullYear();

  const thisMonthEarnings = appointments
    .filter((a) => {
      const d = new Date(a.createdAt);
      return d.getMonth() === thisMonth && d.getFullYear() === thisYear;
    })
    .reduce((sum, a) => sum + a.consultationFee, 0);

  const totalEarnings = appointments.reduce((sum, a) => sum + a.consultationFee, 0);

  const monthlyBreakdown = {};
  appointments.forEach((apt) => {
    const month = new Date(apt.createdAt).toLocaleString('default', { month: 'short', year: 'numeric' });
    monthlyBreakdown[month] = (monthlyBreakdown[month] || 0) + apt.consultationFee;
  });

  res.status(200).json({
    success: true,
    message: 'Earnings retrieved successfully',
    data: {
      thisMonth: thisMonthEarnings,
      totalEarnings,
      breakdown: Object.entries(monthlyBreakdown).map(([month, amount]) => ({
        month,
        amount,
      })),
    },
  });
});

export const getDoctorReviews = asyncHandler(async (req, res) => {
  const { doctorId } = req.user;
  const { page = 1, limit = 10 } = req.query;
  const normalizedPage = Math.max(Number(page) || 1, 1);
  const normalizedLimit = Math.min(Math.max(Number(limit) || 10, 1), 50);

  const reviews = await Review.find({ doctorId })
    .limit(normalizedLimit)
    .skip((normalizedPage - 1) * normalizedLimit)
    .sort({ createdAt: -1 });

  const total = await Review.countDocuments({ doctorId });

  const normalizedDoctorId = mongoose.Types.ObjectId.isValid(String(doctorId))
    ? new mongoose.Types.ObjectId(String(doctorId))
    : doctorId;

  const [ratingStats] = await Review.aggregate([
    { $match: { doctorId: normalizedDoctorId } },
    { $group: { _id: '$doctorId', averageRating: { $avg: '$rating' } } },
  ]);
  const avgRating = Number(ratingStats?.averageRating || 0).toFixed(1);

  res.status(200).json({
    success: true,
    message: 'Reviews retrieved successfully',
    data: reviews,
    pagination: {
      total,
      pages: Math.ceil(total / normalizedLimit),
      currentPage: normalizedPage,
    },
    averageRating: avgRating,
  });
});

/**
 * Get doctor dashboard stats
 */
export const getDoctorDashboard = asyncHandler(async (req, res) => {
  const { doctorId } = req.user;

  const doctor = await Doctor.findById(doctorId).populate('userId', 'name email');
  if (!doctor) {
    throw new ApiError(404, 'Doctor not found');
  }

  // Get all assigned patients
  const assignedPatients = await Patient.find({ assignedDoctorId: doctorId });
  const patientIds = assignedPatients.map((p) => p._id);

  // Risk breakdown
  const lowRisk = assignedPatients.filter((p) => p.riskLevel === 'Low').length;
  const mediumRisk = assignedPatients.filter((p) => p.riskLevel === 'Medium').length;
  const highRisk = assignedPatients.filter((p) => p.riskLevel === 'High').length;

  // Pending appointments
  const pendingAppointments = await Appointment.countDocuments({
    doctorId,
    status: 'scheduled',
  });

  // Active alerts
  const activeAlerts = await Alert.find({
    patientId: { $in: patientIds },
    status: 'active',
  }).limit(5);

  res.status(200).json({
    success: true,
    message: 'Doctor dashboard retrieved',
    data: {
      doctor: doctor.toObject(),
      stats: {
        totalPatients: assignedPatients.length,
        lowRisk,
        mediumRisk,
        highRisk,
        pendingAppointments,
      },
      recentAlerts: activeAlerts,
    },
  });
});

/**
 * Get doctor's assigned patients with filtering
 */
export const getDoctorPatients = asyncHandler(async (req, res) => {
  const { doctorId } = req.user;
  const { page = 1, limit = 20, search, riskLevel } = req.query;
  const skip = (page - 1) * limit;

  let query = { assignedDoctorId: doctorId };

  if (riskLevel) {
    query.riskLevel = riskLevel;
  }

  let patients = await Patient.find(query)
    .populate('userId', 'name email phone')
    .sort({ createdAt: -1 });

  if (search) {
    patients = patients.filter((p) =>
      p.userId?.name?.toLowerCase().includes(search.toLowerCase()) ||
      p.userId?.email?.toLowerCase().includes(search.toLowerCase())
    );
  }

  const total = patients.length;
  const paginatedPatients = patients.slice(skip, skip + Number(limit));

  res.status(200).json({
    success: true,
    message: 'Doctor patients retrieved',
    data: paginatedPatients,
    pagination: {
      total,
      pages: Math.ceil(total / limit),
      currentPage: Number(page),
    },
  });
});

/**
 * Get patient profile with health history
 */
export const getPatientProfile = asyncHandler(async (req, res) => {
  const { doctorId } = req.user;
  const { patientId } = req.params;

  // Verify doctor has access to patient
  const patient = await Patient.findOne({
    _id: patientId,
    assignedDoctorId: doctorId,
  })
    .populate('userId', 'name email phone')
    .populate('assignedDoctorId', 'specialization userId');

  if (!patient) {
    throw new ApiError(403, 'Doctor does not have access to this patient');
  }

  // Get health records
  const healthRecords = await HealthRecord.find({ patientId })
    .sort({ createdAt: -1 })
    .limit(20);

  // Get alerts
  const alerts = await Alert.find({
    patientId,
    status: { $in: ['active', 'acknowledged'] },
  }).sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    message: 'Patient profile retrieved',
    data: {
      patient: patient.toObject(),
      healthRecords,
      alerts,
    },
  });
});

export const updatePatientRiskLevel = asyncHandler(async (req, res) => {
  const { doctorId } = req.user;
  const { patientId } = req.params;
  const { riskLevel } = req.body || {};

  const allowedRiskLevels = ['Low', 'Medium', 'High', 'Critical'];
  if (!allowedRiskLevels.includes(riskLevel)) {
    throw new ApiError(400, `Invalid risk level. Allowed: ${allowedRiskLevels.join(', ')}`);
  }

  const patient = await Patient.findOne({
    _id: patientId,
    assignedDoctorId: doctorId,
  }).populate('userId', 'name email phone');

  if (!patient) {
    throw new ApiError(403, 'Doctor does not have access to this patient');
  }

  patient.riskLevel = riskLevel;
  await patient.save();

  res.status(200).json({
    success: true,
    message: 'Patient risk level updated',
    data: patient,
  });
});

export const listPatientPrescriptions = asyncHandler(async (req, res) => {
  const { doctorId } = req.user;
  const { patientId } = req.params;

  const patient = await Patient.findOne({
    _id: patientId,
    assignedDoctorId: doctorId,
  }).populate('userId', 'name email phone');

  if (!patient) {
    throw new ApiError(403, 'Doctor does not have access to this patient');
  }

  const patientEmail = String(patient.userId?.email || '').trim().toLowerCase();
  if (!patientEmail) {
    throw new ApiError(400, 'Patient email is missing');
  }

  const prescriptions = await listPatientPrescriptionsByEmail(patientEmail);

  res.status(200).json({
    success: true,
    message: 'Patient prescriptions retrieved',
    data: Array.isArray(prescriptions) ? prescriptions : [],
  });
});

export const createPatientPrescriptionFromDoctor = asyncHandler(async (req, res) => {
  const { doctorId } = req.user;
  const { patientId } = req.params;
  const {
    condition,
    medicines = [],
    notes,
    status = 'active',
    validUntil,
  } = req.body || {};

  if (!Array.isArray(medicines) || medicines.length === 0) {
    throw new ApiError(400, 'At least one medicine is required');
  }

  const patient = await Patient.findOne({
    _id: patientId,
    assignedDoctorId: doctorId,
  }).populate('userId', 'name email phone');

  if (!patient) {
    throw new ApiError(403, 'Doctor does not have access to this patient');
  }

  const doctor = await Doctor.findById(doctorId).populate('userId', 'name email');
  if (!doctor) {
    throw new ApiError(404, 'Doctor not found');
  }

  const payload = {
    patientName: patient.userId?.name || 'Patient',
    patientEmail: patient.userId?.email || '',
    patientExternalId: String(patient._id),
    doctor: doctor.userId?.name || 'Doctor',
    doctorSpecialty: doctor.specialization || '',
    condition: String(condition || '').trim(),
    medicines: medicines.map((item) => ({
      name: String(item?.name || '').trim(),
      dose: String(item?.dose || '').trim(),
      frequency: String(item?.frequency || '').trim(),
      duration: String(item?.duration || '').trim(),
      instructions: String(item?.instructions || '').trim(),
    })).filter((item) => item.name && item.dose && item.frequency),
    notes: String(notes || '').trim(),
    status: ['active', 'completed', 'expired'].includes(status) ? status : 'active',
    validUntil: validUntil || undefined,
  };

  if (payload.medicines.length === 0) {
    throw new ApiError(400, 'Medicines must include name, dose, and frequency');
  }

  const created = await createPatientPrescription(payload);

  res.status(201).json({
    success: true,
    message: 'Prescription created for patient app',
    data: created,
  });
});

export const listPatientDiagnostics = asyncHandler(async (req, res) => {
  const { doctorId } = req.user;
  const { patientId } = req.params;

  const patient = await Patient.findOne({
    _id: patientId,
    assignedDoctorId: doctorId,
  }).populate('userId', 'name email phone');

  if (!patient) {
    throw new ApiError(403, 'Doctor does not have access to this patient');
  }

  const patientEmail = String(patient.userId?.email || '').trim().toLowerCase();
  if (!patientEmail) {
    throw new ApiError(400, 'Patient email is missing');
  }

  const diagnostics = await listPatientDiagnosticsByEmail(patientEmail);

  res.status(200).json({
    success: true,
    message: 'Patient diagnostics retrieved',
    data: Array.isArray(diagnostics) ? diagnostics : [],
  });
});

export const createPatientDiagnosticFromDoctor = asyncHandler(async (req, res) => {
  const { doctorId } = req.user;
  const { patientId } = req.params;
  const {
    test,
    type = 'lab',
    result,
    status = 'pending',
    date,
    description,
    referenceRange,
    additionalNotes,
  } = req.body || {};

  if (!test || !result) {
    throw new ApiError(400, 'test and result are required');
  }

  const patient = await Patient.findOne({
    _id: patientId,
    assignedDoctorId: doctorId,
  }).populate('userId', 'name email phone');

  if (!patient) {
    throw new ApiError(403, 'Doctor does not have access to this patient');
  }

  const doctor = await Doctor.findById(doctorId).populate('userId', 'name email');
  if (!doctor) {
    throw new ApiError(404, 'Doctor not found');
  }

  const created = await createPatientDiagnostic({
    patientName: patient.userId?.name || 'Patient',
    patientEmail: patient.userId?.email || '',
    patientExternalId: String(patient._id),
    test: String(test).trim(),
    type: ['vital', 'lab', 'imaging', 'genetic'].includes(type) ? type : 'lab',
    result: String(result).trim(),
    status: ['normal', 'abnormal', 'critical', 'pending'].includes(status) ? status : 'pending',
    date: date || undefined,
    description: String(description || '').trim(),
    doctor: doctor.userId?.name || 'Doctor',
    referenceRange: String(referenceRange || '').trim(),
    additionalNotes: String(additionalNotes || '').trim(),
  });

  res.status(201).json({
    success: true,
    message: 'Diagnostic record created for patient app',
    data: created,
  });
});

/**
 * Get patient health trends (for charts)
 */
export const getPatientHealthTrends = asyncHandler(async (req, res) => {
  const { doctorId } = req.user;
  const { patientId } = req.params;

  // Verify doctor has access to patient
  const patient = await Patient.findOne({
    _id: patientId,
    assignedDoctorId: doctorId,
  });

  if (!patient) {
    throw new ApiError(403, 'Doctor does not have access to this patient');
  }

  // Get last 30 days of records
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const records = await HealthRecord.find({
    patientId,
    createdAt: { $gte: thirtyDaysAgo },
  }).sort({ createdAt: 1 });

  const trends = {
    bp: records.map((r) => ({
      date: r.createdAt,
      systolic: r.bloodPressure?.systolic,
      diastolic: r.bloodPressure?.diastolic,
    })),
    heartRate: records.map((r) => ({
      date: r.createdAt,
      value: r.heartRate,
    })),
    bloodSugar: records.map((r) => ({
      date: r.createdAt,
      value: r.bloodSugar,
    })),
    healthScore: records.map((r) => ({
      date: r.createdAt,
      value: r.healthScore,
    })),
  };

  res.status(200).json({
    success: true,
    message: 'Patient health trends retrieved',
    data: trends,
  });
});

/**
 * Get doctor's alerts
 */
export const getDoctorAlerts = asyncHandler(async (req, res) => {
  const { doctorId } = req.user;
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
 * Acknowledge alert
 */
export const acknowledgeAlert = asyncHandler(async (req, res) => {
  const { doctorId } = req.user;
  const { alertId } = req.params;

  const alert = await Alert.findByIdAndUpdate(
    alertId,
    {
      status: 'acknowledged',
      acknowledgedAt: new Date(),
      acknowledgedByDoctorId: doctorId,
    },
    { new: true }
  );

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
 * Resolve alert
 */
export const resolveAlert = asyncHandler(async (req, res) => {
  const { doctorId } = req.user;
  const { alertId } = req.params;
  const { resolutionNotes } = req.body;

  const alert = await Alert.findByIdAndUpdate(
    alertId,
    {
      status: 'resolved',
      resolutionNotes,
      resolvedAt: new Date(),
      acknowledgedByDoctorId: doctorId,
    },
    { new: true }
  );

  if (!alert) {
    throw new ApiError(404, 'Alert not found');
  }

  res.status(200).json({
    success: true,
    message: 'Alert resolved',
    data: alert,
  });
});

/**
 * Get doctor's appointments
 */
export const getDoctorAppointmentsNew = asyncHandler(async (req, res) => {
  const { doctorId } = req.user;
  const { page = 1, limit = 20, status } = req.query;
  const skip = (page - 1) * limit;

  let query = { doctorId };
  if (status) {
    query.status = status;
  }

  const appointments = await Appointment.find(query)
    .populate('doctorId', 'specialization userId')
    .sort({ appointmentDate: -1 })
    .skip(skip)
    .limit(Number(limit));

  const total = await Appointment.countDocuments(query);

  res.status(200).json({
    success: true,
    message: 'Doctor appointments retrieved',
    data: appointments,
    pagination: {
      total,
      pages: Math.ceil(total / limit),
      currentPage: Number(page),
    },
  });
});

/**
 * Accept appointment
 */
export const acceptAppointment = asyncHandler(async (req, res) => {
  const { appointmentId } = req.params;

  const appointment = await Appointment.findByIdAndUpdate(
    appointmentId,
    { status: 'confirmed' },
    { new: true }
  );

  if (!appointment) {
    throw new ApiError(404, 'Appointment not found');
  }

  await mirrorStatusToPatientBackend(appointment);

  res.status(200).json({
    success: true,
    message: 'Appointment accepted',
    data: appointment,
  });
});

/**
 * Complete appointment with summary
 */
export const completeAppointment = asyncHandler(async (req, res) => {
  const { appointmentId } = req.params;
  const { notes } = req.body;

  const appointment = await Appointment.findByIdAndUpdate(
    appointmentId,
    { status: 'completed', notes },
    { new: true }
  );

  if (!appointment) {
    throw new ApiError(404, 'Appointment not found');
  }

  await mirrorStatusToPatientBackend(appointment);

  res.status(200).json({
    success: true,
    message: 'Appointment completed',
    data: appointment,
  });
});

/**
 * Cancel appointment
 */
export const cancelAppointment = asyncHandler(async (req, res) => {
  const { appointmentId } = req.params;

  const appointment = await Appointment.findByIdAndUpdate(
    appointmentId,
    { status: 'cancelled' },
    { new: true }
  );

  if (!appointment) {
    throw new ApiError(404, 'Appointment not found');
  }

  await mirrorStatusToPatientBackend(appointment);

  res.status(200).json({
    success: true,
    message: 'Appointment cancelled',
    data: appointment,
  });
});

export const startAppointmentVideoSession = asyncHandler(async (req, res) => {
  const { appointmentId } = req.params;
  const { doctorId } = req.user;

  const appointment = await Appointment.findOne({ _id: appointmentId, doctorId });
  if (!appointment) {
    throw new ApiError(404, 'Appointment not found');
  }

  if (appointment.consultationType !== 'Video Call') {
    throw new ApiError(400, 'This is not a video consultation');
  }

  if (!['scheduled', 'confirmed'].includes(appointment.status)) {
    throw new ApiError(400, 'Only upcoming appointments can start consultation');
  }

  if (!isVideoJoinWindowOpen(appointment.appointmentDate)) {
    throw new ApiError(
      400,
      'Video consultation can be started 10 minutes before scheduled time until 60 minutes after start'
    );
  }

  if (!String(appointment.videoJoinUrl || '').trim()) {
    appointment.videoJoinUrl = 'https://meet.google.com/';
  }
  appointment.videoProvider = appointment.videoProvider || 'google-meet';
  appointment.videoSessionStatus = 'active';
  appointment.videoStartedAt = appointment.videoStartedAt || new Date();
  appointment.videoStartedByRole = 'doctor';
  await appointment.save();

  await mirrorStatusToPatientBackend(appointment);

  res.status(200).json({
    success: true,
    message: 'Video consultation session started',
    data: appointment,
  });
});

// Legacy function aliases for backward compatibility
export const getDoctorAppointments = asyncHandler(async (req, res) => {
  const { doctorId } = req.user;
  const { status, page = 1, limit = 10 } = req.query;
  let query = { doctorId };

  if (status) query.status = status;

  const appointments = await Appointment.find(query)
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .sort({ appointmentDate: -1 });

  const total = await Appointment.countDocuments(query);

  res.status(200).json({
    success: true,
    message: 'Doctor appointments retrieved successfully',
    data: appointments,
    pagination: {
      total,
      pages: Math.ceil(total / limit),
      currentPage: page,
    },
  });
});

export const getDoctorAppointmentById = asyncHandler(async (req, res) => {
  const { appointmentId } = req.params;
  const { doctorId } = req.user;

  const appointment = await Appointment.findOne({
    _id: appointmentId,
    doctorId,
  });

  if (!appointment) {
    throw new ApiError(404, 'Appointment not found');
  }

  res.status(200).json({
    success: true,
    message: 'Appointment retrieved successfully',
    data: appointment,
  });
});

export const updateAppointmentStatus = asyncHandler(async (req, res) => {
  const { appointmentId } = req.params;
  const { doctorId } = req.user;
  const { status, notes } = req.body;

  if (!status) {
    throw new ApiError(400, 'Status is required');
  }

  const normalizedStatus = String(status).trim().toLowerCase();
  const allowedStatuses = ['scheduled', 'confirmed', 'completed', 'cancelled', 'no-show'];

  if (!allowedStatuses.includes(normalizedStatus)) {
    throw new ApiError(400, `Invalid status. Allowed values: ${allowedStatuses.join(', ')}`);
  }

  const appointment = await Appointment.findOneAndUpdate(
    { _id: appointmentId, doctorId },
    { $set: { status: normalizedStatus, ...(notes && { notes }) } },
    { new: true }
  );

  if (!appointment) {
    throw new ApiError(404, 'Appointment not found');
  }

  await mirrorStatusToPatientBackend(appointment);

  res.status(200).json({
    success: true,
    message: 'Appointment status updated successfully',
    data: appointment,
  });
});
