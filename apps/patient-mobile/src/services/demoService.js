import { request } from './httpClient';

export function seedDemoData(token) {
  return request('/demo/seed', {
    method: 'POST',
    token,
  });
}
