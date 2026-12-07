import { requestJson } from './request.js';

export function login(email, password) {
  return requestJson('/auth/login', { method: 'POST', body: { email, password }, authenticated: false });
}

export function register(email, password) {
  return requestJson('/auth/register', { method: 'POST', body: { email, password }, authenticated: false });
}

export function getMe(signal) {
  return requestJson('/me', { signal });
}
