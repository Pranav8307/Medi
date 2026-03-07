import { request } from './httpClient';

export function listAppointments(token) {
  return request('/appointments', { token });
}

export function createAppointment(token, payload) {
  return request('/appointments', {
    method: 'POST',
    token,
    body: payload,
  });
}

export function updateAppointment(token, id, payload) {
  return request(`/appointments/${id}`, {
    method: 'PUT',
    token,
    body: payload,
  });
}

export function deleteAppointment(token, id) {
  return request(`/appointments/${id}`, {
    method: 'DELETE',
    token,
  });
}
