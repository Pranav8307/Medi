import { request } from './httpClient';

export function listPrescriptions({ token, patientEmail, patientExternalId } = {}) {
  const params = new URLSearchParams();
  if (patientEmail) params.set('patientEmail', patientEmail);
  if (patientExternalId) params.set('patientExternalId', patientExternalId);
  const query = params.toString();
  return request(`/prescriptions${query ? `?${query}` : ''}`, { token });
}
