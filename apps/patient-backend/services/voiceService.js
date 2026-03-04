const intentEngineClient = require('./intentEngineClient');
const appointmentService = require('./appointmentService');
const User = require('../models/user');

let groqService = null;
try {
  const GroqService = require('./groqServices');
  groqService = new GroqService();
} catch (error) {
  groqService = null;
}

const DESTRUCTIVE_INTENTS = new Set(['CANCEL_APPOINTMENT', 'RESCHEDULE_APPOINTMENT']);
const pendingActionsByUser = new Map();

function getUserSessionKey(user) {
  return String(user?.id || user?._id || user?.email || 'unknown-user');
}

function normalizeText(value) {
  return String(value || '').trim();
}

function normalizeKey(value) {
  return normalizeText(value).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function formatDoctorChoices(doctors) {
  return doctors
    .slice(0, 6)
    .map((doctor) => `${doctor.name}${doctor.specialization ? ` (${doctor.specialization})` : ''}`)
    .join(', ');
}

async function getAvailableDoctors() {
  return User.find({ role: 'doctor', active: true })
    .select('name specialization')
    .sort({ name: 1 })
    .lean();
}

function matchDoctorByName(doctors, doctorText) {
  const key = normalizeKey(doctorText);
  if (!key) return null;

  return (
    doctors.find((doctor) => normalizeKey(doctor.name) === key) ||
    doctors.find((doctor) => normalizeKey(doctor.name).includes(key))
  );
}

function matchDoctorBySpecialty(doctors, specialtyText) {
  const key = normalizeKey(specialtyText);
  if (!key) return null;

  return doctors.find((doctor) => normalizeKey(doctor.specialization || '').includes(key));
}

async function enrichBookingClarification(interpreted) {
  const payload = interpreted?.action_payload;
  if (!payload || payload.intent !== 'BOOK_APPOINTMENT') {
    return interpreted;
  }

  const entities = payload.entities || {};
  const needsDoctor = !entities.doctor && !entities.specialty;
  if (!needsDoctor) {
    return interpreted;
  }

  const doctors = await getAvailableDoctors();
  if (doctors.length === 0) {
    return {
      ...interpreted,
      type: 'INFORMATION',
      message: 'No doctors are registered in the system yet, so I cannot book an appointment right now.',
      requires_confirmation: false,
      action_result: {
        intent: 'BOOK_APPOINTMENT',
        status: 'NO_DOCTORS_AVAILABLE',
        available_doctors: [],
      },
    };
  }

  return {
    ...interpreted,
    message: `Which doctor should I use for this appointment request? Available doctors: ${formatDoctorChoices(doctors)}. You can also say "any available doctor".`,
    action_result: {
      intent: 'BOOK_APPOINTMENT',
      status: 'DOCTOR_REQUIRED',
      available_doctors: doctors,
    },
  };
}

function resolveAppointmentDateTime(entities = {}) {
  if (entities.datetime) {
    const date = new Date(entities.datetime);
    if (!Number.isNaN(date.getTime())) return date;
  }

  if (entities.date) {
    const value = entities.time ? `${entities.date}T${entities.time}` : `${entities.date}T10:00`;
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date;
  }

  return null;
}

function ensureSafeIntent(intentResult) {
  if (!intentResult || typeof intentResult !== 'object') {
    return {
      type: 'ERROR',
      message: 'Intent engine returned an invalid response.',
      action_payload: null,
      confidence: 0,
      requires_confirmation: false,
    };
  }

  return {
    type: intentResult.type || 'INFORMATION',
    message: intentResult.message || 'Command received.',
    action_payload: intentResult.action_payload || null,
    confidence: intentResult.confidence ?? 0,
    requires_confirmation: !!intentResult.requires_confirmation,
  };
}

function isYes(text) {
  return /^(yes|y|confirm|ok|okay|sure|proceed|do it)$/i.test(text);
}

function isNo(text) {
  return /^(no|n|cancel|stop|dont|don't|never mind)$/i.test(text);
}

function isModify(text) {
  return /^(modify|change|edit|update)$/i.test(text);
}

function pendingExpired(pending) {
  if (!pending?.createdAt) return true;
  return Date.now() - pending.createdAt > 10 * 60 * 1000;
}

async function executeBook(user, entities = {}) {
  const parsedDate = resolveAppointmentDateTime(entities);
  if (!parsedDate || Number.isNaN(parsedDate.getTime())) {
    return {
      type: 'ERROR',
      message: 'I need a valid appointment date and time to book this appointment.',
    };
  }

  const doctors = await getAvailableDoctors();
  if (doctors.length === 0) {
    return {
      type: 'INFORMATION',
      message: 'No doctors are registered in the system yet, so I cannot book an appointment right now.',
      action_result: {
        intent: 'BOOK_APPOINTMENT',
        status: 'NO_DOCTORS_AVAILABLE',
      },
    };
  }

  const requestedDoctor = normalizeText(entities.doctor);
  const requestedSpecialty = normalizeText(entities.specialty);
  const isAnyDoctor = /any\s+available\s+doctor/i.test(requestedDoctor) || /any/i.test(requestedDoctor);

  let matchedDoctor = null;
  if (requestedDoctor && !isAnyDoctor) {
    matchedDoctor = matchDoctorByName(doctors, requestedDoctor);
    if (!matchedDoctor) {
      return {
        type: 'CLARIFICATION_REQUIRED',
        message: `I could not find doctor "${requestedDoctor}". Available doctors: ${formatDoctorChoices(doctors)}.`,
        action_result: {
          intent: 'BOOK_APPOINTMENT',
          status: 'DOCTOR_NOT_FOUND',
          available_doctors: doctors,
        },
      };
    }
  }

  if (!matchedDoctor && requestedSpecialty) {
    matchedDoctor = matchDoctorBySpecialty(doctors, requestedSpecialty);
    if (!matchedDoctor) {
      return {
        type: 'CLARIFICATION_REQUIRED',
        message: `No active doctor found for ${requestedSpecialty}. Available doctors: ${formatDoctorChoices(doctors)}.`,
        action_result: {
          intent: 'BOOK_APPOINTMENT',
          status: 'SPECIALTY_NOT_FOUND',
          available_doctors: doctors,
        },
      };
    }
  }

  if (!matchedDoctor) {
    matchedDoctor = doctors[0];
  }

  const payload = {
    patientName: user.name,
    patientEmail: user.email,
    doctor: matchedDoctor.name,
    datetime: parsedDate,
    consultationType: entities.consultation_type || 'Video Call',
    notes: entities.notes || 'Booked via voice command',
    status: 'upcoming',
  };

  const appointment = await appointmentService.create(user, payload);
  return {
    type: 'ACTION_EXECUTED',
    message: `Appointment booked with ${appointment.doctor} (${matchedDoctor.specialization || 'General'}) for ${new Date(appointment.datetime).toLocaleString()}.`,
    action_result: {
      appointment_id: appointment.id,
      intent: 'BOOK_APPOINTMENT',
      doctor: appointment.doctor,
      specialization: matchedDoctor.specialization || null,
      datetime: appointment.datetime,
      consultationType: appointment.consultationType,
    },
  };
}

async function executeCancel(user, entities = {}) {
  const appointment = await appointmentService.cancel(user, entities, entities.reason || 'Cancelled via voice command');
  if (!appointment) {
    return {
      type: 'INFORMATION',
      message: 'I could not find a matching upcoming appointment to cancel.',
    };
  }
  return {
    type: 'ACTION_EXECUTED',
    message: `Cancelled appointment with ${appointment.doctor} on ${new Date(appointment.datetime).toLocaleString()}.`,
    action_result: {
      appointment_id: appointment.id,
      intent: 'CANCEL_APPOINTMENT',
    },
  };
}

async function executeReschedule(user, entities = {}) {
  const appointment = await appointmentService.findMatching(user, entities, false);
  if (!appointment) {
    return {
      type: 'INFORMATION',
      message: 'I could not find a matching upcoming appointment to reschedule.',
    };
  }

  if (!entities.new_date) {
    return {
      type: 'CLARIFICATION_REQUIRED',
      message: 'Please tell me the new date for rescheduling.',
    };
  }

  const current = new Date(appointment.datetime);
  const nextDate = new Date(entities.new_date);
  if (Number.isNaN(nextDate.getTime())) {
    return {
      type: 'ERROR',
      message: 'The new date was not understood. Please provide it again in YYYY-MM-DD format.',
    };
  }

  const merged = new Date(nextDate);
  merged.setHours(current.getHours(), current.getMinutes(), 0, 0);
  const updated = await appointmentService.update(user, entities, {
    datetime: merged,
    status: 'upcoming',
    cancellationReason: undefined,
  });

  if (!updated) {
    return {
      type: 'INFORMATION',
      message: 'I could not update that appointment after locating it. Please try again.',
    };
  }

  return {
    type: 'ACTION_EXECUTED',
    message: `Rescheduled appointment with ${updated.doctor} to ${new Date(updated.datetime).toLocaleString()}.`,
    action_result: {
      appointment_id: updated.id,
      intent: 'RESCHEDULE_APPOINTMENT',
    },
  };
}

async function executeViewAppointments(user) {
  const appointments = await appointmentService.list(user, 5);

  if (appointments.length === 0) {
    return {
      type: 'INFORMATION',
      message: 'You have no appointments right now.',
      action_result: { intent: 'VIEW_APPOINTMENTS', appointments: [] },
    };
  }

  const summary = appointments
    .map((item) => `${item.doctor} on ${new Date(item.datetime).toLocaleDateString()} (${item.status})`)
    .join('; ');

  return {
    type: 'ACTION_EXECUTED',
    message: `Here are your next appointments: ${summary}`,
    action_result: {
      intent: 'VIEW_APPOINTMENTS',
      appointments: appointments.map((item) => ({
        id: item.id,
        doctor: item.doctor,
        datetime: item.datetime,
        status: item.status,
      })),
    },
    navigation: { screen: 'Appointments' },
  };
}

async function executeHealthQuestion(payload = {}) {
  const question = payload?.entities?.question || payload?.entities?.text || '';
  if (!question) {
    return {
      type: 'CLARIFICATION_REQUIRED',
      message: 'Please tell me your health question clearly.',
    };
  }

  const commandLike = /\b(book|appointment|schedule|cancel|reschedule|doctor|open|navigate)\b/i.test(question);
  if (commandLike) {
    return {
      type: 'CLARIFICATION_REQUIRED',
      message: 'This sounds like an automation command. Please say the full command, for example: "Book appointment with Dr Name tomorrow at 5 PM".',
      action_result: { intent: 'ASK_HEALTH_QUESTION', status: 'COMMAND_DETECTED' },
    };
  }

  if (!groqService) {
    return {
      type: 'INFORMATION',
      message: 'Health AI is temporarily unavailable. Please try again in a moment.',
      action_result: { intent: 'ASK_HEALTH_QUESTION' },
      navigation: { screen: 'AI' },
    };
  }

  const response = await groqService.processMessage(question, null, 'voice-command');
  return {
    type: 'ACTION_EXECUTED',
    message: response?.text || 'I have answered your health question.',
    action_result: {
      intent: 'ASK_HEALTH_QUESTION',
      source: 'groq',
    },
    navigation: { screen: 'AI' },
  };
}

function executeNavigation(payload = {}) {
  const screen = payload?.entities?.screen;
  if (!screen) {
    return {
      type: 'CLARIFICATION_REQUIRED',
      message: 'Which screen should I open?',
    };
  }

  return {
    type: 'NAVIGATION',
    message: `Opening ${screen} screen.`,
    navigation: { screen },
    action_result: {
      intent: 'NAVIGATE_SCREEN',
    },
  };
}

async function executeAction(payload, user) {
  const intent = payload?.intent;
  const entities = payload?.entities || {};

  switch (intent) {
    case 'BOOK_APPOINTMENT':
      return executeBook(user, entities);
    case 'CANCEL_APPOINTMENT':
      return executeCancel(user, entities);
    case 'RESCHEDULE_APPOINTMENT':
      return executeReschedule(user, entities);
    case 'VIEW_APPOINTMENTS':
      return executeViewAppointments(user);
    case 'ASK_HEALTH_QUESTION':
      return executeHealthQuestion(payload);
    case 'NAVIGATE_SCREEN':
      return executeNavigation(payload);
    default:
      return {
        type: 'INFORMATION',
        message: 'I understood your voice input but there is no mapped action yet.',
        action_result: { intent: intent || 'UNKNOWN' },
      };
  }
}

async function processVoiceCommand({ user, text }) {
  const cleanText = normalizeText(text);
  if (!cleanText) {
    return {
      type: 'ERROR',
      message: 'Voice command text is required.',
    };
  }

  const sessionKey = getUserSessionKey(user);
  const pending = pendingActionsByUser.get(sessionKey);

  if (pending && pendingExpired(pending)) {
    pendingActionsByUser.delete(sessionKey);
  }

  const freshPending = pendingActionsByUser.get(sessionKey);
  if (freshPending) {
    if (isYes(cleanText)) {
      pendingActionsByUser.delete(sessionKey);
      const execution = await executeAction(freshPending.action_payload, user);
      return {
        ...execution,
        confirmation_state: 'CONFIRMED_AND_EXECUTED',
      };
    }

    if (isNo(cleanText)) {
      pendingActionsByUser.delete(sessionKey);
      return {
        type: 'ACTION_CANCELLED',
        message: 'Okay, I did not execute that action.',
        confirmation_state: 'REJECTED',
      };
    }

    if (isModify(cleanText)) {
      pendingActionsByUser.delete(sessionKey);
      return {
        type: 'CLARIFICATION_REQUIRED',
        message: 'Sure, tell me the updated command and I will prepare it again.',
        confirmation_state: 'MODIFY_REQUESTED',
      };
    }

    return {
      type: 'CONFIRMATION_REQUIRED',
      message: `${freshPending.message} Please say Yes, No, or Modify.`,
      action_payload: freshPending.action_payload,
      requires_confirmation: true,
    };
  }

  let interpreted = ensureSafeIntent(
    await intentEngineClient.interpret({ text: cleanText, sessionId: sessionKey })
  );

  if (interpreted.type === 'CLARIFICATION_REQUIRED') {
    interpreted = await enrichBookingClarification(interpreted);
  }

  const payload = interpreted.action_payload;
  const intent = payload?.intent;
  const destructive = DESTRUCTIVE_INTENTS.has(intent);
  const mustConfirm = destructive || interpreted.requires_confirmation;

  if (mustConfirm && payload) {
    pendingActionsByUser.set(sessionKey, {
      action_payload: payload,
      message: interpreted.message,
      createdAt: Date.now(),
    });

    return {
      ...interpreted,
      type: 'CONFIRMATION_REQUIRED',
      requires_confirmation: true,
    };
  }

  if (interpreted.type === 'ACTION_READY' && payload) {
    return executeAction(payload, user);
  }

  return interpreted;
}

module.exports = {
  processVoiceCommand,
};
