import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import Appointment from '../models/Appointment.js';
import Doctor from '../models/Doctor.js';
import Patient from '../models/Patient.js';
import User from '../models/User.js';
import { asyncHandler, ApiError } from '../utils/errors.js';

const EXTERNAL_SOURCE = 'patient-backend';

const statusMap = {
  upcoming: 'scheduled',
  scheduled: 'scheduled',
  confirmed: 'confirmed',
  completed: 'completed',
  cancelled: 'cancelled',
  'no-show': 'no-show',
};

function normalizeText(value) {
  return String(value || '').trim();
}

function mapStatus(status) {
  const key = normalizeText(status).toLowerCase();
  return statusMap[key] || 'scheduled';
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildTimeSlot(appointmentDate, fallback) {
  const normalizedFallback = normalizeText(fallback);
  if (normalizedFallback) return normalizedFallback;

  const hours = String(appointmentDate.getHours()).padStart(2, '0');
  const minutes = String(appointmentDate.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

function resolveDateOfBirthFromAge(patientAge) {
  const age = Number(patientAge);
  if (Number.isFinite(age) && age > 0) {
    const date = new Date();
    date.setFullYear(date.getFullYear() - Math.floor(age));
    return date;
  }

  return new Date('1990-01-01T00:00:00.000Z');
}

async function resolveDoctorByReference({ doctorId, doctorName }) {
  const normalizedDoctorId = normalizeText(doctorId);
  if (normalizedDoctorId && mongoose.Types.ObjectId.isValid(normalizedDoctorId)) {
    const doctorById = await Doctor.findById(normalizedDoctorId);
    if (doctorById) return doctorById;
  }

  const normalizedDoctorName = normalizeText(doctorName);
  if (!normalizedDoctorName) {
    return null;
  }

  const exactRegex = new RegExp(`^${escapeRegex(normalizedDoctorName)}$`, 'i');
  const exactUsers = await User.find({ role: 'doctor', name: exactRegex }).select('_id').limit(10);

  if (exactUsers.length > 0) {
    const doctor = await Doctor.findOne({ userId: { $in: exactUsers.map((user) => user._id) } });
    if (doctor) return doctor;
  }

  const partialRegex = new RegExp(escapeRegex(normalizedDoctorName), 'i');
  const partialUsers = await User.find({ role: 'doctor', name: partialRegex }).select('_id').limit(10);

  if (partialUsers.length > 0) {
    const doctor = await Doctor.findOne({ userId: { $in: partialUsers.map((user) => user._id) } });
    if (doctor) return doctor;
  }

  return null;
}

async function ensurePortalPatientRecord({
  patientName,
  patientEmail,
  patientPhone,
  doctorId,
  patientAge,
}) {
  const normalizedEmail = normalizeText(patientEmail).toLowerCase();
  if (!normalizedEmail) {
    return null;
  }

  const normalizedName = normalizeText(patientName) || normalizedEmail.split('@')[0];
  const normalizedPhone = normalizeText(patientPhone);

  let user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    const generatedSecret = `${normalizedEmail}-${Date.now().toString(36)}`;
    const hashedPassword = await bcrypt.hash(generatedSecret, 10);

    user = await User.create({
      name: normalizedName,
      email: normalizedEmail,
      password: hashedPassword,
      role: 'patient',
      ...(normalizedPhone ? { phone: normalizedPhone } : {}),
    });
  } else {
    const shouldUpdateName = normalizedName && user.name !== normalizedName;
    const shouldUpdatePhone = normalizedPhone && user.phone !== normalizedPhone;

    if (shouldUpdateName || shouldUpdatePhone) {
      if (shouldUpdateName) user.name = normalizedName;
      if (shouldUpdatePhone) user.phone = normalizedPhone;
      await user.save();
    }
  }

  let patient = await Patient.findOne({ userId: user._id });
  if (!patient) {
    patient = await Patient.create({
      userId: user._id,
      assignedDoctorId: doctorId || null,
      dateOfBirth: resolveDateOfBirthFromAge(patientAge),
      gender: 'Other',
      notes: 'Auto-created from mobile appointment sync',
    });
  } else if (doctorId && String(patient.assignedDoctorId || '') !== String(doctorId)) {
    patient.assignedDoctorId = doctorId;
    await patient.save();
  }

  return patient;
}

async function updateDoctorAppointmentStats(doctorId) {
  if (!doctorId) return;

  const totalAppointments = await Appointment.countDocuments({ doctorId });
  const uniquePatientEmails = await Appointment.distinct('patientEmail', {
    doctorId,
    patientEmail: { $exists: true, $ne: '' },
  });

  await Doctor.findByIdAndUpdate(doctorId, {
    totalAppointments,
    totalPatients: uniquePatientEmails.length,
  });
}

async function updatePatientAppointmentStats(patientId, patientEmail) {
  if (!patientId || !patientEmail) return;

  const totalAppointments = await Appointment.countDocuments({
    patientEmail: normalizeText(patientEmail).toLowerCase(),
  });

  await Patient.findByIdAndUpdate(patientId, { totalAppointments });
}

export const verifyDoctorPortalSyncKey = (req, res, next) => {
  const expected = normalizeText(process.env.DOCTOR_PORTAL_SYNC_KEY);
  if (!expected) {
    next();
    return;
  }

  const provided = normalizeText(
    req.headers['x-sync-key'] || req.headers['x-doctor-portal-sync-key']
  );

  if (provided !== expected) {
    res.status(401).json({ success: false, message: 'Invalid integration sync key' });
    return;
  }

  next();
};

export const upsertExternalAppointment = asyncHandler(async (req, res) => {
  const {
    externalId,
    doctorId,
    doctor,
    datetime,
    timeSlot,
    reason,
    status,
    notes,
    consultationType,
    consultationFee,
    patientName,
    patientEmail,
    patientPhone,
    patientAge,
    paymentStatus,
  } = req.body || {};

  const normalizedExternalId = normalizeText(externalId);
  if (!normalizedExternalId) {
    throw new ApiError(400, 'externalId is required');
  }

  const appointmentDate = new Date(datetime);
  if (Number.isNaN(appointmentDate.getTime())) {
    throw new ApiError(400, 'datetime must be a valid ISO date');
  }

  const doctorRecord = await resolveDoctorByReference({
    doctorId,
    doctorName: doctor,
  });

  if (!doctorRecord) {
    throw new ApiError(404, 'Doctor not found for appointment sync');
  }

  const normalizedPatientEmail = normalizeText(patientEmail).toLowerCase();
  const parsedConsultationFee = Number(consultationFee);
  const resolvedConsultationFee = Number.isFinite(parsedConsultationFee)
    ? parsedConsultationFee
    : Number(doctorRecord.consultationFee || 0);

  let patientRecord = null;
  if (normalizedPatientEmail) {
    try {
      patientRecord = await ensurePortalPatientRecord({
        patientName,
        patientEmail: normalizedPatientEmail,
        patientPhone,
        doctorId: doctorRecord._id,
        patientAge,
      });
    } catch (error) {
      console.error('Portal patient sync warning:', error?.message || error);
    }
  }

  const payload = {
    doctorId: doctorRecord._id,
    patientName: normalizeText(patientName) || 'Patient',
    patientEmail: normalizedPatientEmail || `unknown+${normalizedExternalId}@local.invalid`,
    patientPhone: normalizeText(patientPhone) || 'N/A',
    appointmentDate,
    timeSlot: buildTimeSlot(appointmentDate, timeSlot),
    reason: normalizeText(reason) || normalizeText(notes) || normalizeText(consultationType) || '',
    status: mapStatus(status),
    notes: normalizeText(notes),
    consultationFee: resolvedConsultationFee,
    paymentStatus: ['pending', 'completed', 'refunded'].includes(paymentStatus)
      ? paymentStatus
      : 'pending',
    externalSource: EXTERNAL_SOURCE,
    externalId: normalizedExternalId,
  };

  const appointment = await Appointment.findOneAndUpdate(
    { externalSource: EXTERNAL_SOURCE, externalId: normalizedExternalId },
    { $set: payload },
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
      runValidators: true,
    }
  );

  await updateDoctorAppointmentStats(doctorRecord._id);

  if (patientRecord && normalizedPatientEmail) {
    await updatePatientAppointmentStats(patientRecord._id, normalizedPatientEmail);
  }

  res.status(200).json({
    success: true,
    message: 'Appointment synced successfully',
    data: appointment,
  });
});

export const deleteExternalAppointment = asyncHandler(async (req, res) => {
  const normalizedExternalId = normalizeText(req.params.externalId);
  if (!normalizedExternalId) {
    throw new ApiError(400, 'externalId is required');
  }

  const deletedAppointment = await Appointment.findOneAndDelete({
    externalSource: EXTERNAL_SOURCE,
    externalId: normalizedExternalId,
  });

  if (!deletedAppointment) {
    res.status(200).json({
      success: true,
      message: 'No matching synced appointment found',
      data: null,
    });
    return;
  }

  await updateDoctorAppointmentStats(deletedAppointment.doctorId);

  if (deletedAppointment.patientEmail) {
    const user = await User.findOne({ email: deletedAppointment.patientEmail.toLowerCase() }).select('_id');
    if (user) {
      const patient = await Patient.findOne({ userId: user._id }).select('_id');
      if (patient) {
        await updatePatientAppointmentStats(patient._id, deletedAppointment.patientEmail);
      }
    }
  }

  res.status(200).json({
    success: true,
    message: 'Appointment removed from portal sync',
    data: { externalId: normalizedExternalId },
  });
});
