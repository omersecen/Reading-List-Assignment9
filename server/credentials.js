import bcrypt from 'bcrypt';
import { bodyObject, RequestError } from './errors.js';

export const bcryptCost = 12;

export function validPassword(password) {
  return typeof password === 'string' && [...password].length >= 8 && Buffer.byteLength(password, 'utf8') <= 72;
}

export function hashPassword(password) {
  if (!validPassword(password)) {
    throw new RequestError(400, 'Password must have at least 8 characters and at most 72 bytes');
  }
  return bcrypt.hash(password, bcryptCost);
}

export function readCredentials(body) {
  const { email, password } = bodyObject(body);
  if (typeof email !== 'string' || typeof password !== 'string') {
    throw new RequestError(400, 'Email and password must be strings');
  }
  return { email, password };
}
