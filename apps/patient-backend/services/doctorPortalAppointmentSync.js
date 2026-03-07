const axios = require('axios');

let cachedDoctorPortalApiBase = '';

function normalizeBaseUrl(value) {
  return String(value || '').trim().replace(/\/$/, '');
}

function toApiBase(value) {
  const normalized = normalizeBaseUrl(value);
  if (!normalized) return '';
  return normalized.endsWith('/api') ? normalized : `${normalized}/api`;
}

function unique(values) {
  const seen = new Set();
  return values.filter((item) => {
    const key = String(item || '').trim();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function extractHost(urlLike) {
  const normalized = normalizeBaseUrl(urlLike);
  if (!normalized) return '';

  try {
    return new URL(normalized).hostname || '';
  } catch (error) {
    return '';
  }
}

function resolveDoctorPortalApiBases() {
  const envBaseCandidates = [
    process.env.DOCTOR_PORTAL_SYNC_BASE_URL,
    process.env.DOCTOR_PORTAL_API_BASE_URL,
    process.env.EXPO_PUBLIC_DOCTOR_PORTAL_API_BASE_URL,
  ];

  const hostFromPatientApi = extractHost(
    process.env.EXPO_PUBLIC_API_BASE_URL || process.env.PATIENT_BACKEND_BASE_URL
  );

  const derivedHostCandidates = hostFromPatientApi
    ? [`http://${hostFromPatientApi}:5001`, `http://${hostFromPatientApi}:5000`]
    : [];

  const fallbackCandidates = [
    'http://localhost:5001',
    'http://localhost:5000',
  ];

  const ordered = unique([
    cachedDoctorPortalApiBase,
    ...envBaseCandidates.map(toApiBase),
    ...derivedHostCandidates.map(toApiBase),
    ...fallbackCandidates.map(toApiBase),
  ]);

  return ordered;
}

function buildHeaders() {
  const headers = {};
  const syncKey = String(process.env.DOCTOR_PORTAL_SYNC_KEY || '').trim();
  if (syncKey) {
    headers['x-sync-key'] = syncKey;
  }
  return headers;
}

function toPlainObject(appointment) {
  if (!appointment) return null;
  if (typeof appointment.toObject === 'function') {
    return appointment.toObject();
  }
  return appointment;
}

function buildSyncPayload(appointment) {
  const source = toPlainObject(appointment);
  if (!source) return null;

  const externalId = source._id?.toString?.() || source.id;
  if (!externalId) return null;

  return {
    externalId,
    doctorId: source.doctorPortalDoctorId || source.doctorId || undefined,
    doctor: source.doctor,
    datetime: source.datetime || source.appointmentDate,
    timeSlot: source.timeSlot,
    reason: source.reason,
    status: source.status,
    notes: source.notes,
    consultationType: source.consultationType,
    consultationFee: source.consultationFee,
    videoProvider: source.videoProvider,
    videoJoinUrl: source.videoJoinUrl,
    videoCalendarUrl: source.videoCalendarUrl,
    videoSessionStatus: source.videoSessionStatus,
    videoStartedAt: source.videoStartedAt,
    videoEndedAt: source.videoEndedAt,
    videoStartedByRole: source.videoStartedByRole,
    patientName: source.patientName,
    patientEmail: source.patientEmail,
    patientPhone: source.patientPhone,
    patientAge: source.patientAge,
    paymentStatus: source.paymentStatus,
  };
}

function toMirrorError(error) {
  const status = error?.response?.status;
  const message =
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    'Unknown sync error';

  return {
    ok: false,
    status,
    reason: message,
  };
}

async function upsertAppointmentInDoctorPortal(payload) {
  const apiBases = resolveDoctorPortalApiBases();
  if (apiBases.length === 0) {
    return { ok: false, reason: 'Doctor portal API base URL is not configured' };
  }

  const failures = [];

  for (const apiBase of apiBases) {
    try {
      const response = await axios.post(
        `${apiBase}/public/integrations/appointments/sync`,
        payload,
        {
          headers: buildHeaders(),
          timeout: 3500,
        }
      );

      const data = response?.data?.data || {};
      cachedDoctorPortalApiBase = apiBase;

      return {
        ok: true,
        portalAppointmentId: String(data?._id || data?.id || ''),
        doctorPortalDoctorId: String(data?.doctorId || payload?.doctorId || ''),
      };
    } catch (error) {
      const mapped = toMirrorError(error);
      failures.push(`${apiBase} => ${mapped.reason}`);

      if (mapped.status === 401 || mapped.status === 403) {
        break;
      }
    }
  }

  return {
    ok: false,
    reason: `Doctor portal sync failed. Tried: ${failures.join(' | ')}`,
  };
}

async function mirrorCreateToDoctorPortal(appointment) {
  const payload = buildSyncPayload(appointment);
  if (!payload) {
    return { ok: false, reason: 'Missing appointment payload for sync' };
  }

  return upsertAppointmentInDoctorPortal(payload);
}

async function mirrorUpdateToDoctorPortal(appointment, updates = {}) {
  const source = toPlainObject(appointment);
  if (!source) {
    return { ok: false, reason: 'Missing appointment payload for sync' };
  }

  const payload = buildSyncPayload({
    ...source,
    ...updates,
    datetime: updates.datetime || source.datetime,
    timeSlot: updates.timeSlot || source.timeSlot,
    status: updates.status || source.status,
    notes: updates.notes !== undefined ? updates.notes : source.notes,
    consultationFee:
      updates.consultationFee !== undefined ? updates.consultationFee : source.consultationFee,
    videoProvider: updates.videoProvider || source.videoProvider,
    videoJoinUrl:
      updates.videoJoinUrl !== undefined ? updates.videoJoinUrl : source.videoJoinUrl,
    videoCalendarUrl:
      updates.videoCalendarUrl !== undefined ? updates.videoCalendarUrl : source.videoCalendarUrl,
    videoSessionStatus:
      updates.videoSessionStatus !== undefined
        ? updates.videoSessionStatus
        : source.videoSessionStatus,
    videoStartedAt:
      updates.videoStartedAt !== undefined ? updates.videoStartedAt : source.videoStartedAt,
    videoEndedAt:
      updates.videoEndedAt !== undefined ? updates.videoEndedAt : source.videoEndedAt,
    videoStartedByRole:
      updates.videoStartedByRole !== undefined
        ? updates.videoStartedByRole
        : source.videoStartedByRole,
    patientPhone: updates.patientPhone || source.patientPhone,
    patientAge: updates.patientAge !== undefined ? updates.patientAge : source.patientAge,
  });

  if (!payload) {
    return { ok: false, reason: 'Missing appointment payload for sync' };
  }

  if (updates.cancellationReason) {
    payload.status = 'cancelled';
    payload.notes = [payload.notes, `Cancellation reason: ${updates.cancellationReason}`]
      .filter(Boolean)
      .join('\n');
  }

  return upsertAppointmentInDoctorPortal(payload);
}

async function mirrorDeleteToDoctorPortal(appointment) {
  const source = toPlainObject(appointment);
  const externalId = source?._id?.toString?.() || source?.id;
  if (!externalId) {
    return { ok: false, reason: 'Missing appointment id for delete sync' };
  }

  const apiBases = resolveDoctorPortalApiBases();
  if (apiBases.length === 0) {
    return { ok: false, reason: 'Doctor portal API base URL is not configured' };
  }

  const failures = [];

  for (const apiBase of apiBases) {
    try {
      await axios.delete(`${apiBase}/public/integrations/appointments/${externalId}`, {
        headers: buildHeaders(),
        timeout: 3500,
      });

      cachedDoctorPortalApiBase = apiBase;

      return {
        ok: true,
        portalAppointmentId: String(source?.doctorPortalAppointmentId || ''),
      };
    } catch (error) {
      const mapped = toMirrorError(error);
      failures.push(`${apiBase} => ${mapped.reason}`);

      if (mapped.status === 401 || mapped.status === 403) {
        break;
      }
    }
  }

  return {
    ok: false,
    reason: `Doctor portal delete sync failed. Tried: ${failures.join(' | ')}`,
  };
}

module.exports = {
  mirrorCreateToDoctorPortal,
  mirrorUpdateToDoctorPortal,
  mirrorDeleteToDoctorPortal,
};
