import { request, requestJson } from './request.js';

export async function listBooks(filters, signal) {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(filters)) {
    if (value !== '' && value !== undefined) query.set(name, value);
  }
  const search = query.toString();
  const response = await request(search ? `/books?${search}` : '/books', { signal });
  const books = await response.json();
  return { books, total: Number(response.headers.get('X-Total-Count')) };
}

export function getStats(signal) {
  return requestJson('/stats', { signal });
}

export function createBook(body) {
  return requestJson('/books', { method: 'POST', body });
}

export function replaceBook(id, body) {
  return requestJson(`/books/${id}`, { method: 'PUT', body });
}

export function updateBook(id, body) {
  return requestJson(`/books/${id}`, { method: 'PATCH', body });
}

export function deleteBook(id) {
  return requestJson(`/books/${id}`, { method: 'DELETE' });
}
