import { request } from './httpClient';

export function login(payload) {
  return request('/auth/login', {
    method: 'POST',
    body: payload,
  });
}

export function register(payload) {
  return request('/auth/register', {
    method: 'POST',
    body: payload,
  });
}

export function getMe(token) {
  return request('/auth/me', {
    method: 'GET',
    token,
  });
}

export function logout(token) {
  return request('/auth/logout', {
    method: 'POST',
    token,
  });
}
