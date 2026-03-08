function normalizeText(value) {
  return String(value || '').trim();
}
const { createGoogleMeetEvent, hasCalendarConfig } = require('./googleMeetService');
const User = require('../models/user');

const VIDEO_JOIN_LEAD_MINUTES = 10;
const VIDEO_JOIN_GRACE_MINUTES = 60;
let warnedMissingCalendarConfig = false;

function toGoogleCalendarDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  // Google Calendar expects YYYYMMDDTHHmmssZ
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function buildGoogleCalendarUrl({ title, startAt, endAt, details }) {
  const start = toGoogleCalendarDate(startAt);
  const end = toGoogleCalendarDate(endAt);

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: normalizeText(title) || 'Video Consultation',
    dates: `${start}/${end}`,
    details: normalizeText(details),
    location: 'Google Meet',
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

async function buildVideoLinkPayload(appointment) {
  const appointmentDate = new Date(appointment?.datetime);
  if (Number.isNaN(appointmentDate.getTime())) {
    return {
      videoProvider: 'google-meet',
      videoJoinUrl: 'https://meet.google.com/',
      videoCalendarUrl: '',
    };
  }

  const endDate = new Date(appointmentDate.getTime() + 30 * 60 * 1000);
  const doctor = normalizeText(appointment?.doctor) || 'Doctor';
  const patient = normalizeText(appointment?.patientName) || 'Patient';
  const consultationType = normalizeText(appointment?.consultationType) || 'Video Call';
  const title = `${consultationType} with ${doctor}`;
  const details = `Consultation between ${patient} and ${doctor}. Appointment ID: ${
    appointment?.id || appointment?._id || 'N/A'
  }`;
  const fallbackCalendarUrl = buildGoogleCalendarUrl({
    title,
    startAt: appointmentDate,
    endAt: endDate,
    details,
  });

  const attendeeEmails = [normalizeText(appointment?.patientEmail).toLowerCase()].filter(Boolean);
  if (normalizeText(doctor)) {
    try {
      const doctorUser = await User.findOne({
        role: 'doctor',
        name: doctor,
        active: true,
      }).select('email');
      const doctorEmail = normalizeText(doctorUser?.email).toLowerCase();
      if (doctorEmail) attendeeEmails.push(doctorEmail);
    } catch (error) {
      // best-effort only
    }
  }

  if (hasCalendarConfig()) {
    try {
      const event = await createGoogleMeetEvent({
        title,
        description: details,
        startAt: appointmentDate,
        endAt: endDate,
        attendees: [...new Set(attendeeEmails)],
      });

      if (event?.meetUrl) {
        return {
          videoProvider: 'google-meet',
          videoJoinUrl: event.meetUrl,
          videoCalendarUrl: event.calendarUrl || fallbackCalendarUrl,
          videoCreationSource: 'google-calendar',
          videoCreationError: '',
        };
      }
    } catch (error) {
      console.warn(
        'Google Meet event creation failed, using fallback link:',
        error?.response?.data?.error?.message || error.message
      );
      return {
        videoProvider: 'google-meet',
        videoJoinUrl: 'https://meet.google.com/',
        videoCalendarUrl: fallbackCalendarUrl,
        videoCreationSource: 'fallback',
        videoCreationError: String(error?.response?.data?.error?.message || error.message || 'event-creation-failed'),
      };
    }
  }
  if (!warnedMissingCalendarConfig) {
    warnedMissingCalendarConfig = true;
    console.warn(
      'Google Calendar config missing. Falling back to generic Meet URL. Set GOOGLE_CALENDAR_* env vars.'
    );
  }

  return {
    videoProvider: 'google-meet',
    videoJoinUrl: 'https://meet.google.com/',
    videoCalendarUrl: fallbackCalendarUrl,
    videoCreationSource: 'fallback',
    videoCreationError: hasCalendarConfig() ? 'empty-meet-link' : 'missing-calendar-config',
  };
}

function isJoinWindowOpen(datetime) {
  const appointmentDate = new Date(datetime);
  if (Number.isNaN(appointmentDate.getTime())) return false;

  const now = Date.now();
  const startsAt = appointmentDate.getTime() - VIDEO_JOIN_LEAD_MINUTES * 60 * 1000;
  const endsAt = appointmentDate.getTime() + VIDEO_JOIN_GRACE_MINUTES * 60 * 1000;

  return now >= startsAt && now <= endsAt;
}

module.exports = {
  buildVideoLinkPayload,
  isJoinWindowOpen,
};

