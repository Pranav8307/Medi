import HealthRecord from '../models/HealthRecord.js';
import Patient from '../models/Patient.js';
import Alert from '../models/Alert.js';
import { asyncHandler, ApiError } from '../utils/errors.js';
import { calculateHealthScore, generateHealthSummary } from '../utils/helpers.js';

/**
 * Create new health record with risk scoring
 */
export const createHealthRecord = asyncHandler(async (req, res) => {
  const {
    patientId,
    doctorId,
    bloodPressure,
    heartRate,
    temperature,
    respiratoryRate,
    bloodSugar,
    weight,
    height,
    symptoms,
    diagnosis,
    prescription,
    doctorNotes,
    lifestyleRecommendations,
  } = req.body;

  if (!patientId) {
    throw new ApiError(400, 'patientId is required');
  }

  // Calculate BMI if weight and height provided
  let bmi = 0;
  if (weight > 0 && height > 0) {
    // BMI = weight(kg) / (height(m))^2
    const heightInMeters = height / 100;
    bmi = weight / (heightInMeters * heightInMeters);
  }

  // Calculate health score and risk level
  const healthData = {
    bloodPressure: bloodPressure || { systolic: 0, diastolic: 0 },
    heartRate: heartRate || 0,
    temperature: temperature || 0,
    bloodSugar: bloodSugar || 0,
    bmi: bmi || 0,
    weight: weight || 0,
    height: height || 0,
  };

  const { healthScore, riskLevel } = calculateHealthScore(healthData);
  const aiSummary = generateHealthSummary(healthData, riskLevel);

  // Create health record
  const healthRecord = new HealthRecord({
    patientId,
    doctorId: doctorId || null,
    bloodPressure: bloodPressure || { systolic: 0, diastolic: 0 },
    heartRate,
    temperature,
    respiratoryRate,
    bloodSugar,
    weight,
    height,
    bmi,
    healthScore,
    riskLevel,
    symptoms,
    diagnosis,
    prescription,
    doctorNotes,
    lifestyleRecommendations: lifestyleRecommendations || aiSummary,
    recordedByDoctorId: doctorId || null,
  });

  await healthRecord.save();

  // Update patient with latest health score and risk level
  const patient = await Patient.findById(patientId);
  if (patient) {
    patient.lastHealthScore = healthScore;
    patient.riskLevel = riskLevel;
    patient.lastRecordDate = new Date();
    await patient.save();
  }

  // Check for alerts
  await checkAndCreateAlerts(patientId, healthRecord, healthData);

  res.status(201).json({
    success: true,
    message: 'Health record created successfully',
    data: {
      ...healthRecord.toObject(),
      aiSummary,
    },
  });
});

/**
 * Get patient health records with pagination
 */
export const getHealthRecords = asyncHandler(async (req, res) => {
  const { patientId } = req.params;
  const { page = 1, limit = 20 } = req.query;
  const skip = (page - 1) * limit;

  const records = await HealthRecord.find({ patientId })
    .populate('doctorId', 'userId specialization')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(Number(limit));

  const total = await HealthRecord.countDocuments({ patientId });

  res.status(200).json({
    success: true,
    message: 'Health records retrieved',
    data: records,
    pagination: {
      total,
      pages: Math.ceil(total / limit),
      currentPage: Number(page),
    },
  });
});

/**
 * Get latest health record
 */
export const getLatestHealthRecord = asyncHandler(async (req, res) => {
  const { patientId } = req.params;

  const record = await HealthRecord.findOne({ patientId })
    .populate('doctorId', 'userId specialization')
    .sort({ createdAt: -1 });

  if (!record) {
    throw new ApiError(404, 'No health records found');
  }

  res.status(200).json({
    success: true,
    message: 'Latest health record retrieved',
    data: record,
  });
});

/**
 * Update health record with notes
 */
export const updateHealthRecord = asyncHandler(async (req, res) => {
  const { recordId } = req.params;
  const { doctorNotes, prescription, status } = req.body;

  const record = await HealthRecord.findByIdAndUpdate(
    recordId,
    {
      doctorNotes,
      prescription,
      status,
    },
    { new: true }
  ).populate('doctorId', 'userId specialization');

  if (!record) {
    throw new ApiError(404, 'Health record not found');
  }

  res.status(200).json({
    success: true,
    message: 'Health record updated successfully',
    data: record,
  });
});

/**
 * Add prescription to health record
 */
export const addPrescription = asyncHandler(async (req, res) => {
  const { recordId } = req.params;
  const { prescription, doctorId } = req.body;

  if (!prescription) {
    throw new ApiError(400, 'Prescription is required');
  }

  const record = await HealthRecord.findByIdAndUpdate(
    recordId,
    {
      prescription,
      recordedByDoctorId: doctorId,
      status: 'reviewed',
    },
    { new: true }
  );

  if (!record) {
    throw new ApiError(404, 'Health record not found');
  }

  res.status(200).json({
    success: true,
    message: 'Prescription added successfully',
    data: record,
  });
});

/**
 * Get health trends for a patient (last 30 days)
 */
export const getHealthTrends = asyncHandler(async (req, res) => {
  const { patientId } = req.params;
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
    message: 'Health trends retrieved',
    data: trends,
  });
});

/**
 * Helper function to check and create alerts based on health data
 */
const checkAndCreateAlerts = async (patientId, healthRecord, healthData) => {
  const alerts = [];
  const { bloodPressure = {}, heartRate = 0, bloodSugar = 0 } = healthData;
  const { systolic = 0, diastolic = 0 } = bloodPressure;

  // Check blood pressure
  if (systolic > 180 || diastolic > 120) {
    alerts.push({
      alertType: 'HighBloodPressure',
      severity: 'Critical',
      message: `Critical blood pressure detected: ${systolic}/${diastolic}. Immediate medical attention required.`,
    });
  } else if (systolic > 160 || diastolic > 100) {
    alerts.push({
      alertType: 'HighBloodPressure',
      severity: 'High',
      message: `High blood pressure detected: ${systolic}/${diastolic}. Medical review recommended.`,
    });
  }

  // Check heart rate
  if (heartRate > 120 || heartRate < 40) {
    alerts.push({
      alertType: 'AbnormalHeartRate',
      severity: 'High',
      message: `Abnormal heart rate: ${heartRate} bpm. Medical attention may be needed.`,
    });
  }

  // Check blood sugar
  if (bloodSugar > 300 || bloodSugar < 70) {
    alerts.push({
      alertType: bloodSugar > 250 ? 'HighBloodSugar' : 'LowBloodSugar',
      severity: 'High',
      message: `Abnormal blood sugar: ${bloodSugar} mg/dL. Immediate action required.`,
    });
  }

  // Check overall risk score
  if (healthRecord.riskLevel === 'High') {
    alerts.push({
      alertType: 'HighRiskScore',
      severity: 'High',
      message: `High health risk detected. Overall health score: ${healthRecord.healthScore}/100. Enhanced monitoring required.`,
    });
  }

  // Create alerts in database
  for (const alert of alerts) {
    await Alert.create({
      patientId,
      healthRecordId: healthRecord._id,
      alertType: alert.alertType,
      severity: alert.severity,
      message: alert.message,
      status: 'active',
    });
  }

  return alerts;
};

export const checkCriticalEscalation = asyncHandler(async (req, res) => {
  const { patientId } = req.params;

  // Check if patient has 3 consecutive days of high-risk records
  const threeDaysAgo = new Date();
  threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

  const recentRecords = await HealthRecord.find({
    patientId,
    riskLevel: 'High',
    createdAt: { $gte: threeDaysAgo },
  }).sort({ createdAt: -1 });

  if (recentRecords.length >= 3) {
    // Create critical escalation alert
    const alert = await Alert.create({
      patientId,
      alertType: 'CriticalEscalation',
      severity: 'Critical',
      message: `Patient has maintained HIGH risk level for 3+ consecutive days. CRITICAL ESCALATION - Immediate intervention required.`,
      consecutiveHighDays: recentRecords.length,
      status: 'active',
    });

    // Update patient to Critical
    await Patient.findByIdAndUpdate(patientId, { riskLevel: 'Critical' });

    res.status(200).json({
      success: true,
      message: 'Critical escalation detected and alert created',
      data: alert,
    });
  } else {
    res.status(200).json({
      success: true,
      message: 'No critical escalation detected',
      data: {
        consecutiveHighDays: recentRecords.length,
        requiredDays: 3,
      },
    });
  }
});
