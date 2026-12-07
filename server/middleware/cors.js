import cors from 'cors';
import { apiNotFound } from '../errors.js';

const knownPaths = [
  '/api/auth/register',
  '/api/auth/login',
  '/api/me',
  '/api/authors',
  '/api/authors/:id',
  '/api/books',
  '/api/books/:id',
  '/api/stats',
];

export function mountCors(app, clientOrigin) {
  const options = {
    origin: [clientOrigin],
    exposedHeaders: ['X-Total-Count', 'Location'],
  };

  app.options(knownPaths, cors(options));
  app.use(cors({ ...options, preflightContinue: true }));
  app.options(['/api', '/api/{*path}'], apiNotFound);
}
