import { API_BASE_URL } from '../config/api';

function normalizeErrorPayload(payload, fallback) {
  if (!payload) return fallback;
  if (typeof payload === 'string') return payload;

  if (payload.error) return payload.error;
  if (Array.isArray(payload.errors) && payload.errors.length > 0) {
    return payload.errors.map((item) => item.message || item.field || 'Validation error').join(', ');
  }

  return fallback;
}

export async function request(endpoint, { method = 'GET', token, body } = {}) {
  const headers = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    throw new Error(
      `Network request failed. Cannot reach backend at ${API_BASE_URL}. ` +
        `Ensure backend is running on port 3000 and EXPO_PUBLIC_API_BASE_URL is correct.`
    );
  }

  if (!response.ok) {
    let payload;
    try {
      payload = await response.json();
    } catch (error) {
      payload = null;
    }

    const fallback = `Request failed (${response.status})`;
    throw new Error(normalizeErrorPayload(payload, fallback));
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}
