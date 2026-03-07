import { request } from './httpClient';

export function listDiagnostics({ token, patientEmail, patientExternalId } = {}) {
  const params = new URLSearchParams();
  if (patientEmail) params.set('patientEmail', patientEmail);
  if (patientExternalId) params.set('patientExternalId', patientExternalId);
  const query = params.toString();
  return request(`/diagnostics${query ? `?${query}` : ''}`, { token });
}
