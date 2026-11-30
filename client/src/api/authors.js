import { requestJson } from './request.js';

export function listAuthors(signal) {
  return requestJson('/authors', { signal });
}

export function createAuthor(body) {
  return requestJson('/authors', { method: 'POST', body });
}

export function deleteAuthor(id) {
  return requestJson('/authors/' + id, { method: 'DELETE' });
}
