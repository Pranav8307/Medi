const Appointment = require('../models/appointment');
const {
  mirrorCreateToDoctorPortal,
  mirrorUpdateToDoctorPortal,
} = require('./doctorPortalAppointmentSync');
const { buildVideoLinkPayload } = require('./videoConsultationService');

function applyUserScope(query, user) {
  const scoped = { ...query };

  if (user.role === 'patient') {
    scoped.patientEmail = user.email;
  } else if (user.role === 'doctor') {
    scoped.doctor = user.name;
  }

  return scoped;
}

function toDateRange(dateText) {
  const date = new Date(dateText);
  if (Number.isNaN(date.getTime())) return null;

  const start = new Date(date);
  start.setHours(0, 0, 0, 0);

  const end = new Date(date);
  end.setHours(23, 59, 59, 999);

  return { start, end };
}

async function findMatching(user, entities = {}, includeAllStatuses = false) {
  let query = applyUserScope({}, user);

  if (entities.target === 'next') {
    if (!includeAllStatuses) {
      query.status = 'upcoming';
    }
    return Appointment.findOne(query).sort({ datetime: 1 });
  }

  if (entities.doctor) {
    query.doctor = { $regex: entities.doctor, $options: 'i' };
  }

  if (entities.date) {
    const range = toDateRange(entities.date);
    if (range) {
      query.datetime = { $gte: range.start, $lte: range.end };
    }
  }

  if (!includeAllStatuses) {
    query.status = 'upcoming';
  }

  return Appointment.findOne(query).sort({ datetime: 1 });
}

async function create(user, payload) {
  const basePayload = {
    patientName: payload.patientName || user.name,
    patientEmail: payload.patientEmail || user.email,
    doctor: payload.doctor,
    doctorPortalDoctorId: payload.doctorPortalDoctorId || null,
    datetime: payload.datetime,
    timeSlot: payload.timeSlot,
    consultationType: payload.consultationType || 'Video Call',
    notes: payload.notes,
    consultationFee: payload.consultationFee,
    status: payload.status || 'upcoming',
    patientPhone: payload.patientPhone,
    patientAge: payload.patientAge,
  };

  const isVideo = basePayload.consultationType === 'Video Call';
  if (isVideo) {
    const generated = buildVideoLinkPayload(basePayload);
    basePayload.videoProvider = generated.videoProvider;
    basePayload.videoJoinUrl = generated.videoJoinUrl;
    basePayload.videoCalendarUrl = generated.videoCalendarUrl;
    basePayload.videoSessionStatus = 'scheduled';
  }

  const appointment = await Appointment.create(basePayload);

  try {
    const mirrored = await mirrorCreateToDoctorPortal(appointment);
    if (mirrored?.ok) {
      appointment.doctorPortalAppointmentId = mirrored.portalAppointmentId;
      appointment.doctorPortalDoctorId = appointment.doctorPortalDoctorId || mirrored.doctorPortalDoctorId;
      await appointment.save();
    }
  } catch (error) {
    console.warn('⚠️ Voice appointment mirror create failed:', error.message);
  }

  return appointment;
}

async function cancel(user, entities = {}, reason = 'Cancelled via voice command') {
  const appointment = await findMatching(user, entities, false);
  if (!appointment) return null;

  appointment.status = 'cancelled';
  appointment.cancellationReason = reason;
  await appointment.save();

  try {
    await mirrorUpdateToDoctorPortal(appointment, {
      status: 'cancelled',
      cancellationReason: reason,
    });
  } catch (error) {
    console.warn('⚠️ Voice appointment mirror cancel failed:', error.message);
  }

  return appointment;
}

async function update(user, entities = {}, updates = {}) {
  const appointment = await findMatching(user, entities, false);
  if (!appointment) return null;

  Object.assign(appointment, updates);
  await appointment.save();

  try {
    await mirrorUpdateToDoctorPortal(appointment, updates);
  } catch (error) {
    console.warn('⚠️ Voice appointment mirror update failed:', error.message);
  }

  return appointment;
}

async function list(user, limit = 5) {
  const query = applyUserScope({}, user);
  return Appointment.find(query).sort({ datetime: 1 }).limit(limit);
}

module.exports = {
  create,
  cancel,
  update,
  list,
  findMatching,
};
