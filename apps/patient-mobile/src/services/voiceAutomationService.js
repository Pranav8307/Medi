import { request } from './httpClient';

export function sendVoiceCommand(token, text) {
  return request('/voice-command', {
    method: 'POST',
    token,
    body: { text },
  });
}
