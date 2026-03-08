let googleApi = null;
try {
  ({ google: googleApi } = require('googleapis'));
} catch (error) {
  googleApi = null;
}

function normalizeText(value) {
  return String(value || '').trim();
}

function normalizePrivateKey(raw) {
  const value = normalizeText(raw);
  if (!value) return '';
  return value.replace(/\\n/g, '\n');
}

function getConfig() {
  return {
    serviceAccountEmail: normalizeText(process.env.GOOGLE_CALENDAR_SERVICE_ACCOUNT_EMAIL),
    privateKey: normalizePrivateKey(process.env.GOOGLE_CALENDAR_PRIVATE_KEY),
    calendarId: normalizeText(process.env.GOOGLE_CALENDAR_ID) || 'primary',
    impersonateUser: normalizeText(process.env.GOOGLE_CALENDAR_IMPERSONATE_USER),
  };
}

function hasCalendarConfig() {
  const cfg = getConfig();
  return Boolean(cfg.serviceAccountEmail && cfg.privateKey && cfg.calendarId);
}

function maskEmail(email) {
  const value = normalizeText(email);
  if (!value.includes('@')) return '';
  const [name, domain] = value.split('@');
  if (!name || !domain) return '';
  const shortName = name.length <= 2 ? `${name[0] || '*'}*` : `${name.slice(0, 2)}***`;
  return `${shortName}@${domain}`;
}

function getGoogleMeetConfigStatus() {
  const cfg = getConfig();
  return {
    calendarApiLibraryAvailable: Boolean(googleApi),
    hasServiceAccountEmail: Boolean(cfg.serviceAccountEmail),
    hasPrivateKey: Boolean(cfg.privateKey),
    hasCalendarId: Boolean(cfg.calendarId),
    hasImpersonateUser: Boolean(cfg.impersonateUser),
    serviceAccountEmailMasked: maskEmail(cfg.serviceAccountEmail),
    impersonateUserMasked: maskEmail(cfg.impersonateUser),
    calendarIdHint: cfg.calendarId || '',
  };
}

async function createGoogleMeetEvent({
  title,
  description,
  startAt,
  endAt,
  attendees = [],
}) {
  if (!googleApi || !hasCalendarConfig()) {
    return null;
  }

  const cfg = getConfig();

  const auth = new googleApi.auth.JWT({
    email: cfg.serviceAccountEmail,
    key: cfg.privateKey,
    scopes: ['https://www.googleapis.com/auth/calendar'],
    subject: cfg.impersonateUser || undefined,
  });

  const calendar = googleApi.calendar({ version: 'v3', auth });
  const requestId = `medbook-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  const validAttendees = Array.isArray(attendees)
    ? attendees
        .map((email) => normalizeText(email).toLowerCase())
        .filter((email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
        .map((email) => ({ email }))
    : [];

  const response = await calendar.events.insert({
    calendarId: cfg.calendarId,
    conferenceDataVersion: 1,
    sendUpdates: validAttendees.length ? 'all' : 'none',
    requestBody: {
      summary: normalizeText(title) || 'Video Consultation',
      description: normalizeText(description),
      start: { dateTime: new Date(startAt).toISOString() },
      end: { dateTime: new Date(endAt).toISOString() },
      attendees: validAttendees,
      conferenceData: {
        createRequest: {
          requestId,
          conferenceSolutionKey: { type: 'hangoutsMeet' },
        },
      },
    },
  });

  const data = response?.data || {};
  const entryPoints = data?.conferenceData?.entryPoints || [];
  const videoPoint = entryPoints.find((item) => item?.entryPointType === 'video');
  const meetUrl = normalizeText(data.hangoutLink || videoPoint?.uri);

  if (!meetUrl) {
    return null;
  }

  return {
    meetUrl,
    calendarUrl: normalizeText(data.htmlLink),
    eventId: normalizeText(data.id),
  };
}

module.exports = {
  createGoogleMeetEvent,
  hasCalendarConfig,
  getGoogleMeetConfigStatus,
};
