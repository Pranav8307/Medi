import { request } from './httpClient';

export function createConsultationRecording(token, payload) {
  return request('/consultations/recordings', {
    method: 'POST',
    token,
    body: payload,
  });
}

export function listConsultationRecordings(token) {
  return request('/consultations/recordings', {
    token,
  });
}
