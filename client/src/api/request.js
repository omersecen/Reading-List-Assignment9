import { getSession } from '../session.js';

const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '');

let unauthorizedHandler;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export async function request(path, { method = 'GET', body, signal, authenticated = true } = {}) {
  if (!baseUrl) throw new Error('Set VITE_API_URL in client/.env and restart Vite');

  const token = authenticated ? getSession()?.token : null;
  const headers = {};
  if (token) headers.Authorization = 'Bearer ' + token;

  const options = { method, signal, headers };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${baseUrl}/api${path}`, options);
  if (response.status === 401 && token && getSession()?.token === token) {
    unauthorizedHandler?.();
  }
  if (!response.ok) {
    const isJson = response.headers.get('content-type')?.includes('application/json');
    const data = isJson ? await response.json() : null;
    const error = new Error(data?.error || `The API returned HTTP ${response.status}`);
    if (Array.isArray(data?.details)) error.details = data.details;
    throw error;
  }
  return response;
}

export async function requestJson(path, options) {
  const response = await request(path, options);
  if (response.status === 204) return undefined;
  return response.json();
}
