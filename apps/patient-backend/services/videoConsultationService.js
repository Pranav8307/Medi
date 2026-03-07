function normalizeText(value) {
  return String(value || '').trim();
}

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

function buildVideoLinkPayload(appointment) {
  const appointmentDate = new Date(appointment?.datetime);
  if (Number.isNaN(appointmentDate.getTime())) {
    return {
      videoProvider: 'google-meet',
      videoJoinUrl: 'https://meet.google.com/new',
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

  return {
    videoProvider: 'google-meet',
    videoJoinUrl: 'https://meet.google.com/new',
    videoCalendarUrl: buildGoogleCalendarUrl({
      title,
      startAt: appointmentDate,
      endAt: endDate,
      details,
    }),
  };
}

function isJoinWindowOpen(datetime) {
  const appointmentDate = new Date(datetime);
  if (Number.isNaN(appointmentDate.getTime())) return false;

  const now = Date.now();
  const startsAt = appointmentDate.getTime() - 10 * 60 * 1000;
  const endsAt = appointmentDate.getTime() + 60 * 60 * 1000;

  return now >= startsAt && now <= endsAt;
}

module.exports = {
  buildVideoLinkPayload,
  isJoinWindowOpen,
};

