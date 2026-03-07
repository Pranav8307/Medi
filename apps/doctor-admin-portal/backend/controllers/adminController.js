import Doctor from '../models/Doctor.js';
import User from '../models/User.js';
import Appointment from '../models/Appointment.js';
import Review from '../models/Review.js';
import Feedback from '../models/Feedback.js';
import Patient from '../models/Patient.js';
import HealthRecord from '../models/HealthRecord.js';
import Alert from '../models/Alert.js';
import ActivityLog from '../models/ActivityLog.js';
import Notification from '../models/Notification.js';
import { asyncHandler, ApiError } from '../utils/errors.js';
import { getMonthlyStats } from '../utils/helpers.js';
import { publishN8nEvent } from '../integrations/n8nClient.js';

export const getDashboardStats = asyncHandler(async (req, res) => {
  const totalDoctors = await Doctor.countDocuments();
  const verifiedDoctors = await Doctor.countDocuments({ verificationStatus: 'verified' });
  const pendingDoctors = await Doctor.countDocuments({ verificationStatus: 'pending' });
  const totalAppointments = await Appointment.countDocuments();
  const completedAppointments = await Appointment.countDocuments({ status: 'completed' });
  const totalUsers = await User.countDocuments();
  const totalRevenue = await Appointment.aggregate([
    { $match: { paymentStatus: 'completed' } },
    { $group: { _id: null, total: { $sum: '$consultationFee' } } },
  ]);

  res.status(200).json({
    success: true,
    message: 'Dashboard stats retrieved',
    data: {
      totalDoctors,
      verifiedDoctors,
      pendingDoctors,
      totalAppointments,
      completedAppointments,
      totalUsers,
      totalRevenue: totalRevenue[0]?.total || 0,
      appointmentRate: ((completedAppointments / totalAppointments) * 100).toFixed(1) || 0,
    },
  });
});

export const getAllDoctors = asyncHandler(async (req, res) => {
  const { status, specialization, page = 1, limit = 10 } = req.query;
  let query = {};

  if (status) query.verificationStatus = status;
  if (specialization) query.specialization = specialization;

  const doctors = await Doctor.find(query)
    .populate('userId', 'name email phone')
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .sort({ createdAt: -1 });

  const total = await Doctor.countDocuments(query);

  res.status(200).json({
    success: true,
    message: 'Doctors retrieved successfully',
    data: doctors,
    pagination: {
      total,
      pages: Math.ceil(total / limit),
      currentPage: page,
    },
  });
});

export const getDoctorById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const doctor = await Doctor.findById(id).populate('userId', 'name email phone')
    .lean();

  if (!doctor) {
    throw new ApiError(404, 'Doctor not found');
  }

  const appointments = await Appointment.countDocuments({ doctorId: id });
  const reviews = await Review.find({ doctorId: id });

  res.status(200).json({
    success: true,
    message: 'Doctor retrieved successfully',
    data: {
      ...doctor,
      appointmentCount: appointments,
      reviewCount: reviews.length,
      reviews,
    },
  });
});

export const verifyDoctor = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const doctor = await Doctor.findByIdAndUpdate(
    id,
    { verificationStatus: 'verified', rejectionReason: null },
    { new: true }
  ).populate('userId', 'name email');

  if (!doctor) {
    throw new ApiError(404, 'Doctor not found');
  }

  // Notify doctor
  await Notification.create({
    senderUserId: req.user?.id || null,
    recipientUserId: doctor.userId?._id,
    recipientRole: 'doctor',
    category: 'VERIFICATION',
    title: 'Verification approved',
    message:
      'Your doctor profile has been approved by the admin team. You can now sign in and access all doctor features.',
    severity: 'success',
    metadata: { doctorId: doctor._id, verificationStatus: 'verified' },
  });

  await publishN8nEvent('doctor_verified', {
    doctorId: doctor._id,
    userId: doctor.userId?._id,
    email: doctor.userId?.email,
    name: doctor.userId?.name,
    verificationStatus: 'verified',
    verifiedBy: req.user?.id || null,
  });

  res.status(200).json({
    success: true,
    message: 'Doctor verified successfully',
    data: doctor,
  });
});

export const rejectDoctor = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;

  const doctor = await Doctor.findByIdAndUpdate(
    id,
    { verificationStatus: 'rejected', rejectionReason: reason || 'Not specified' },
    { new: true }
  ).populate('userId', 'name email');

  if (!doctor) {
    throw new ApiError(404, 'Doctor not found');
  }

  // Notify doctor
  await Notification.create({
    senderUserId: req.user?.id || null,
    recipientUserId: doctor.userId?._id,
    recipientRole: 'doctor',
    category: 'VERIFICATION',
    title: 'Verification rejected',
    message: `Your doctor profile was rejected by the admin team.${reason ? ` Reason: ${reason}` : ''}`,
    severity: 'error',
    metadata: { doctorId: doctor._id, verificationStatus: 'rejected', reason: reason || null },
  });

  await publishN8nEvent('doctor_rejected', {
    doctorId: doctor._id,
    userId: doctor.userId?._id,
    email: doctor.userId?.email,
    name: doctor.userId?.name,
    verificationStatus: 'rejected',
    reason: reason || null,
    rejectedBy: req.user?.id || null,
  });

  res.status(200).json({
    success: true,
    message: 'Doctor rejected',
    data: doctor,
  });
});

export const suspendDoctor = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body || {};

  const doctor = await Doctor.findByIdAndUpdate(
    id,
    {
      accountStatus: 'suspended',
      suspendedAt: new Date(),
      suspendedReason: reason || 'Suspended by admin',
      isAvailable: false,
    },
    { new: true }
  ).populate('userId', 'name email');

  if (!doctor) {
    throw new ApiError(404, 'Doctor not found');
  }

  await Notification.create({
    senderUserId: req.user?.id || null,
    recipientUserId: doctor.userId?._id,
    recipientRole: 'doctor',
    category: 'SYSTEM',
    title: 'Account suspended',
    message: `Your doctor account has been suspended by admin.${reason ? ` Reason: ${reason}` : ''}`,
    severity: 'warning',
    metadata: { doctorId: doctor._id, accountStatus: 'suspended', reason: reason || null },
  });

  await publishN8nEvent('doctor_suspended', {
    doctorId: doctor._id,
    userId: doctor.userId?._id,
    email: doctor.userId?.email,
    name: doctor.userId?.name,
    reason: reason || null,
    suspendedBy: req.user?.id || null,
  });

  res.status(200).json({
    success: true,
    message: 'Doctor suspended successfully',
    data: doctor,
  });
});

export const unsuspendDoctor = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const doctor = await Doctor.findByIdAndUpdate(
    id,
    {
      accountStatus: 'active',
      suspendedAt: null,
      suspendedReason: null,
      isAvailable: true,
    },
    { new: true }
  ).populate('userId', 'name email');

  if (!doctor) {
    throw new ApiError(404, 'Doctor not found');
  }

  await Notification.create({
    senderUserId: req.user?.id || null,
    recipientUserId: doctor.userId?._id,
    recipientRole: 'doctor',
    category: 'SYSTEM',
    title: 'Account restored',
    message: 'Your doctor account suspension has been removed by admin. You can now continue using your account.',
    severity: 'success',
    metadata: { doctorId: doctor._id, accountStatus: 'active' },
  });

  await publishN8nEvent('doctor_unsuspended', {
    doctorId: doctor._id,
    userId: doctor.userId?._id,
    email: doctor.userId?.email,
    name: doctor.userId?.name,
    unsuspendedBy: req.user?.id || null,
  });

  res.status(200).json({
    success: true,
    message: 'Doctor unsuspended successfully',
    data: doctor,
  });
});

export const deleteDoctor = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const doctor = await Doctor.findById(id).populate('userId', 'name email');
  if (!doctor) {
    throw new ApiError(404, 'Doctor not found');
  }

  const activeAppointments = await Appointment.countDocuments({
    doctorId: id,
    status: { $in: ['scheduled', 'confirmed'] },
  });

  if (activeAppointments > 0) {
    throw new ApiError(
      409,
      `Doctor has ${activeAppointments} active appointment(s). Reassign or cancel them before removal.`
    );
  }

  if (doctor.userId?._id) {
    await Notification.create({
      senderUserId: req.user?.id || null,
      recipientUserId: doctor.userId._id,
      recipientRole: 'doctor',
      category: 'SYSTEM',
      title: 'Account removed',
      message: 'Your doctor account has been removed by admin. Please contact support if you believe this is a mistake.',
      severity: 'error',
      metadata: { doctorId: doctor._id, accountStatus: 'deleted' },
    }).catch(() => null);
  }

  await publishN8nEvent('doctor_deleted', {
    doctorId: doctor._id,
    userId: doctor.userId?._id || null,
    email: doctor.userId?.email || null,
    name: doctor.userId?.name || null,
    deletedBy: req.user?.id || null,
  }).catch(() => null);

  await Promise.all([
    Appointment.deleteMany({ doctorId: id }),
    Review.deleteMany({ doctorId: id }),
    Patient.updateMany({ assignedDoctorId: id }, { $set: { assignedDoctorId: null } }),
    Notification.deleteMany({ senderUserId: doctor.userId?._id }),
  ]);

  await Doctor.findByIdAndDelete(id);

  if (doctor.userId?._id) {
    await User.findByIdAndDelete(doctor.userId._id);
  }

  res.status(200).json({
    success: true,
    message: 'Doctor removed successfully',
    data: {
      doctorId: id,
      name: doctor.userId?.name || 'Doctor',
      email: doctor.userId?.email || null,
    },
  });
});

export const getAppointments = asyncHandler(async (req, res) => {
  const { status, doctorId, page = 1, limit = 10 } = req.query;
  let query = {};

  if (status) query.status = status;
  if (doctorId) query.doctorId = doctorId;

  const appointments = await Appointment.find(query)
    .populate({
      path: 'doctorId',
      select: 'specialization userId',
      populate: { path: 'userId', select: 'name email' },
    })
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .sort({ appointmentDate: -1 });

  const total = await Appointment.countDocuments(query);

  res.status(200).json({
    success: true,
    message: 'Appointments retrieved successfully',
    data: appointments,
    pagination: {
      total,
      pages: Math.ceil(total / limit),
      currentPage: page,
    },
  });
});

export const getFeedback = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 10 } = req.query;
  let query = {};

  if (status) query.status = status;

  const feedback = await Feedback.find(query)
    .populate('userId', 'name email')
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .sort({ createdAt: -1 });

  const total = await Feedback.countDocuments(query);

  res.status(200).json({
    success: true,
    message: 'Feedback retrieved successfully',
    data: feedback,
    pagination: {
      total,
      pages: Math.ceil(total / limit),
      currentPage: page,
    },
  });
});

export const getReports = asyncHandler(async (req, res) => {
  const last30Days = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const monthlyAppointments = await Appointment.find({
    createdAt: { $gte: last30Days },
  });

  const appointmentsByStatus = await Appointment.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const appointmentsBySpecialization = await Appointment.aggregate([
    {
      $lookup: {
        from: 'doctors',
        localField: 'doctorId',
        foreignField: '_id',
        as: 'doctor',
      },
    },
    { $unwind: '$doctor' },
    { $group: { _id: '$doctor.specialization', count: { $sum: 1 } } },
  ]);

  const revenueData = await Appointment.aggregate([
    {
      $match: { paymentStatus: 'completed', createdAt: { $gte: last30Days } },
    },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        revenue: { $sum: '$consultationFee' },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  res.status(200).json({
    success: true,
    message: 'Reports retrieved successfully',
    data: {
      monthlyAppointments: monthlyAppointments.length,
      appointmentsByStatus,
      appointmentsBySpecialization,
      revenueData,
    },
  });
});

/**
 * Get comprehensive analytics for dashboard
 */
export const getAnalytics = asyncHandler(async (req, res) => {
  const last30Days = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  // Patient Analytics
  const totalPatients = await Patient.countDocuments();
  const newPatients = await Patient.countDocuments({ createdAt: { $gte: last30Days } });
  const patientRiskDistribution = {
    low: await Patient.countDocuments({ riskLevel: 'Low' }),
    medium: await Patient.countDocuments({ riskLevel: 'Medium' }),
    high: await Patient.countDocuments({ riskLevel: 'High' }),
    critical: await Patient.countDocuments({ riskLevel: 'Critical' }),
  };

  // Health Record Analytics
  const totalRecords = await HealthRecord.countDocuments();
  const newRecords = await HealthRecord.countDocuments({ createdAt: { $gte: last30Days } });

  // Alert Analytics
  const totalAlerts = await Alert.countDocuments();
  const activeAlerts = await Alert.countDocuments({ status: 'active' });
  const criticalAlerts = await Alert.countDocuments({ severity: 'Critical' });
  const alertsByType = await Alert.aggregate([
    { $group: { _id: '$alertType', count: { $sum: 1 } } },
  ]);

  // Doctor Analytics
  const totalDoctors = await Doctor.countDocuments();
  const verifiedDoctors = await Doctor.countDocuments({ verificationStatus: 'verified' });

  // Appointment Analytics
  const totalAppointments = await Appointment.countDocuments();
  const completedAppointments = await Appointment.countDocuments({ status: 'completed' });

  // Patient Growth Over Time (last 12 months)
  const patientGrowth = await Patient.aggregate([
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
    { $limit: 12 },
  ]);

  res.status(200).json({
    success: true,
    message: 'Analytics retrieved successfully',
    data: {
      patients: {
        total: totalPatients,
        new: newPatients,
        riskDistribution: patientRiskDistribution,
      },
      healthRecords: {
        total: totalRecords,
        new: newRecords,
      },
      alerts: {
        total: totalAlerts,
        active: activeAlerts,
        critical: criticalAlerts,
        byType: alertsByType,
      },
      doctors: {
        total: totalDoctors,
        verified: verifiedDoctors,
        pending: totalDoctors - verifiedDoctors,
      },
      appointments: {
        total: totalAppointments,
        completed: completedAppointments,
        completionRate: ((completedAppointments / totalAppointments) * 100).toFixed(1),
      },
      patientGrowth,
    },
  });
});

/**
 * Get activity logs with filtering
 */
export const getActivityLogs = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, userRole, actionType, entityType } = req.query;
  const skip = (page - 1) * limit;

  let query = {};
  if (userRole) query.userRole = userRole;
  if (actionType) query.actionType = actionType;
  if (entityType) query.entityType = entityType;

  const logs = await ActivityLog.find(query)
    .populate('userId', 'name email')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(Number(limit));

  const total = await ActivityLog.countDocuments(query);

  res.status(200).json({
    success: true,
    message: 'Activity logs retrieved',
    data: logs,
    pagination: {
      total,
      pages: Math.ceil(total / limit),
      currentPage: Number(page),
    },
  });
});

/**
 * Log system activity
 */
export const logActivity = asyncHandler(async (req, res) => {
  const { userId, userRole, action, actionType, entityType, entityId, description, metadata, ipAddress, userAgent } = req.body;

  const log = new ActivityLog({
    userId,
    userRole,
    action,
    actionType,
    entityType,
    entityId,
    description,
    metadata,
    ipAddress,
    userAgent,
    status: 'success',
  });

  await log.save();

  res.status(201).json({
    success: true,
    message: 'Activity logged',
    data: log,
  });
});

/**
 * Export patient data as CSV
 */
export const exportPatientData = asyncHandler(async (req, res) => {
  const patients = await Patient.find()
    .populate('userId', 'name email phone')
    .populate('assignedDoctorId', 'specialization');

  if (!patients.length) {
    throw new ApiError(404, 'No patients found');
  }

  // Generate CSV
  const csv = generateCSV(patients);

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="patients.csv"');
  res.send(csv);

  // Log the export action
  const userId = req.user?.id || 'system';
  await ActivityLog.create({
    userId,
    userRole: 'admin',
    action: 'patients_exported',
    actionType: 'EXPORT',
    entityType: 'Patient',
    description: `Exported ${patients.length} patient records`,
    status: 'success',
  });
});

/**
 * Helper function to generate CSV from patient data
 */
const generateCSV = (patients) => {
  const headers = ['ID', 'Name', 'Email', 'Phone', 'Gender', 'Blood Type', 'Health Score', 'Risk Level', 'Doctor', 'Created Date'];
  const rows = patients.map((p) => [
    p._id.toString(),
    p.userId?.name || 'N/A',
    p.userId?.email || 'N/A',
    p.userId?.phone || 'N/A',
    p.gender || 'N/A',
    p.bloodType || 'N/A',
    p.lastHealthScore,
    p.riskLevel,
    p.assignedDoctorId?.specialization || 'Unassigned',
    new Date(p.createdAt).toLocaleDateString(),
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map((row) => row.map((cell) => `"${cell}"`).join(',')),
  ].join('\n');

  return csvContent;
};

/**
 * Get system overview/dashboard
 */
export const getSystemOverview = asyncHandler(async (req, res) => {
  const totalDoctors = await Doctor.countDocuments();
  const totalPatients = await Patient.countDocuments();
  const totalAppointments = await Appointment.countDocuments();
  const activeAlerts = await Alert.countDocuments({ status: 'active' });
  const highRiskPatients = await Patient.countDocuments({ riskLevel: { $in: ['High', 'Critical'] } });

  res.status(200).json({
    success: true,
    message: 'System overview retrieved',
    data: {
      totalDoctors,
      totalPatients,
      totalAppointments,
      activeAlerts,
      highRiskPatients,
    },
  });
});
