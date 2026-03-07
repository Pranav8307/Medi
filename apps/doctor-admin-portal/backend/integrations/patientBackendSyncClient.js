const DEFAULT_TIMEOUT_MS = 4000;

let cachedPatientBackendApiBase = '';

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
    const key = normalizeBaseUrl(item);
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

function resolvePatientBackendApiBases() {
  const envCandidates = [
    process.env.PATIENT_BACKEND_SYNC_BASE_URL,
    process.env.PATIENT_BACKEND_API_BASE_URL,
    process.env.EXPO_PUBLIC_API_BASE_URL,
  ];

  const hostFromPortal = extractHost(process.env.DOCTOR_PORTAL_API_BASE_URL);
  const derivedHostCandidates = hostFromPortal ? [`http://${hostFromPortal}:3000`] : [];

  const fallbackCandidates = ['http://localhost:3000'];

  return unique([
    cachedPatientBackendApiBase,
    ...envCandidates.map(toApiBase),
    ...derivedHostCandidates.map(toApiBase),
    ...fallbackCandidates.map(toApiBase),
  ]);
}

function mapDoctorPortalStatusToPatientStatus(status) {
  const normalizedStatus = String(status || '').trim().toLowerCase();

  if (normalizedStatus === 'completed') return 'completed';
  if (normalizedStatus === 'cancelled' || normalizedStatus === 'no-show') return 'cancelled';
  if (normalizedStatus === 'confirmed' || normalizedStatus === 'scheduled') return 'upcoming';

  return '';
}

function buildHeaders() {
  const headers = {
    'Content-Type': 'application/json',
  };

  const syncKey = String(
    process.env.PATIENT_BACKEND_SYNC_KEY || process.env.DOCTOR_PORTAL_SYNC_KEY || ''
  ).trim();
  if (syncKey) {
    headers['x-sync-key'] = syncKey;
  }

  return headers;
}

async function parseErrorMessage(response) {
  try {
    const payload = await response.json();
    if (payload?.message) return payload.message;
    if (payload?.error) return payload.error;
  } catch (error) {
    // ignore parse failures
  }

  return `HTTP ${response.status}`;
}

async function requestPatientBackend({ method = 'GET', path = '', body, query } = {}) {
  const apiBases = resolvePatientBackendApiBases();
  if (apiBases.length === 0) {
    throw new Error('Patient backend API base URL is not configured');
  }

  const queryParams = new URLSearchParams();
  Object.entries(query || {}).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    queryParams.set(key, String(value));
  });

  const queryString = queryParams.toString();
  const resourcePath = path.startsWith('/') ? path : `/${path}`;
  const failures = [];

  for (const apiBase of apiBases) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

    try {
      const url = `${apiBase}${resourcePath}${queryString ? `?${queryString}` : ''}`;
      const response = await fetch(url, {
        method,
        headers: buildHeaders(),
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      if (!response.ok) {
        const message = await parseErrorMessage(response);
        failures.push(`${apiBase}${resourcePath} => ${message}`);
        continue;
      }

      let payload = null;
      try {
        payload = await response.json();
      } catch (error) {
        payload = null;
      }

      cachedPatientBackendApiBase = apiBase;
      return payload;
    } catch (error) {
      failures.push(`${apiBase}${resourcePath} => ${error.message}`);
    } finally {
      clearTimeout(timeoutId);
    }
  }

  throw new Error(`Patient backend request failed. Tried: ${failures.join(' | ')}`);
}

export async function createPatientPrescription(payload) {
  return requestPatientBackend({
    method: 'POST',
    path: '/prescriptions',
    body: payload,
  });
}

export async function createPatientDiagnostic(payload) {
  return requestPatientBackend({
    method: 'POST',
    path: '/diagnostics',
    body: payload,
  });
}

export async function listPatientPrescriptionsByEmail(patientEmail) {
  return requestPatientBackend({
    method: 'GET',
    path: '/prescriptions',
    query: { patientEmail },
  });
}

export async function listPatientDiagnosticsByEmail(patientEmail) {
  return requestPatientBackend({
    method: 'GET',
    path: '/diagnostics',
    query: { patientEmail },
  });
}

export async function syncAppointmentStatusToPatientBackend(appointment) {
  if (!appointment) {
    return { ok: false, reason: 'Missing appointment payload' };
  }

  if (appointment.externalSource !== 'patient-backend' || !appointment.externalId) {
    return { ok: true, skipped: true, reason: 'Appointment is not linked to patient backend' };
  }

  const mappedStatus = mapDoctorPortalStatusToPatientStatus(appointment.status);
  const apiBases = resolvePatientBackendApiBases();

  if (apiBases.length === 0) {
    return { ok: false, reason: 'Patient backend API base URL is not configured' };
  }

  const payload = {
    status: mappedStatus || undefined,
    notes: typeof appointment.notes === 'string' ? appointment.notes : undefined,
    datetime: appointment.appointmentDate instanceof Date ? appointment.appointmentDate.toISOString() : undefined,
    timeSlot: appointment.timeSlot || undefined,
    videoProvider: appointment.videoProvider || undefined,
    videoJoinUrl: appointment.videoJoinUrl || undefined,
    videoCalendarUrl: appointment.videoCalendarUrl || undefined,
    videoSessionStatus: appointment.videoSessionStatus || undefined,
    videoStartedAt:
      appointment.videoStartedAt instanceof Date ? appointment.videoStartedAt.toISOString() : undefined,
    videoEndedAt:
      appointment.videoEndedAt instanceof Date ? appointment.videoEndedAt.toISOString() : undefined,
    videoStartedByRole: appointment.videoStartedByRole || undefined,
  };

  const failures = [];

  for (const apiBase of apiBases) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

    try {
      const response = await fetch(
        `${apiBase}/public/integrations/appointments/${encodeURIComponent(appointment.externalId)}/status`,
        {
          method: 'PATCH',
          headers: buildHeaders(),
          body: JSON.stringify(payload),
          signal: controller.signal,
        }
      );

      if (!response.ok) {
        const message = await parseErrorMessage(response);
        failures.push(`${apiBase} => ${message}`);

        if (response.status === 401 || response.status === 403) {
          break;
        }

        continue;
      }

      cachedPatientBackendApiBase = apiBase;
      return {
        ok: true,
        skipped: false,
        apiBase,
      };
    } catch (error) {
      failures.push(`${apiBase} => ${error.message}`);
    } finally {
      clearTimeout(timeoutId);
    }
  }

  return {
    ok: false,
    reason: `Patient backend appointment status sync failed. Tried: ${failures.join(' | ')}`,
  };
}
