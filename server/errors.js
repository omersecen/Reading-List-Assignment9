import mongoose from 'mongoose';

export class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function bodyObject(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new RequestError(400, 'Send a JSON object with Content-Type: application/json');
  }
  return body;
}

export function objectId(value) {
  if (!mongoose.isObjectIdOrHexString(value)) {
    throw new RequestError(400, 'Id must be a 24-character hexadecimal ObjectId');
  }
  return value;
}

export function apiNotFound(req, res) {
  return res.status(404).json({ error: 'Not found' });
}

export function handleError(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error instanceof RequestError) {
    return res.status(error.status).json({ error: error.message });
  }
  if (error instanceof mongoose.Error.ValidationError) {
    const details = Object.values(error.errors).map((field) => (
      field.path === 'author' ? 'Author must be the id of an existing author' : field.message
    ));
    return res.status(400).json({ error: 'Validation failed', details });
  }
  if (error instanceof mongoose.Error.CastError) {
    return res.status(400).json({ error: 'Invalid value for ' + error.path });
  }
  if (error.code === 11000) {
    let message = 'A book with this title and author already exists';
    if (error.keyPattern?.name) message = 'An author with this name already exists';
    if (error.keyPattern?.email) message = 'An account with this email already exists';
    return res.status(409).json({ error: message });
  }
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Malformed JSON: check the request body' });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body is too large' });
  }
  if (error.type === 'charset.unsupported' || error.type === 'encoding.unsupported') {
    return res.status(415).json({ error: 'Unsupported request body encoding' });
  }
  if (error instanceof URIError && error.status === 400) {
    return res.status(400).json({ error: 'Malformed URL encoding' });
  }
  console.error('Request failed:', error.name, error.code ?? '');
  return res.status(500).json({ error: 'Something went wrong' });
}
