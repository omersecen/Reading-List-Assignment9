import express from 'express';
import cors from 'cors';
import { loginHandler, register } from './authentication.js';
import mountAuthors from './authors.js';
import mountBooks from './books.js';
import { tokenConfig } from './config.js';
import { connectDatabase } from './database.js';
import { handleError } from './errors.js';
import { requireAuth } from './middleware/auth.js';
import { logRequest } from './middleware/request.js';
import Author from './models/Author.js';
import { initBookIndexes } from './models/Book.js';
import User from './models/User.js';
import { getStats } from './stats.js';

const app = express();
const port = Number(process.env.PORT || 3000);
const clientOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

try {
  const config = tokenConfig();
  await connectDatabase();
  await Promise.all([Author.init(), initBookIndexes(), User.init()]);

  app.use(logRequest);
  app.use(cors({
    origin: [clientOrigin],
    exposedHeaders: ['X-Total-Count', 'Location'],
  }));
  app.use(express.json());

  app.post('/api/auth/register', register);
  app.post('/api/auth/login', await loginHandler(config));

  app.use(['/api/me', '/api/authors', '/api/books', '/api/stats'], requireAuth(config.secret));
  app.get('/api/me', (req, res) => res.json(req.user));
  mountAuthors(app);
  mountBooks(app);
  app.get('/api/stats', async (req, res) => res.json(await getStats(req.user._id)));

  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
  app.use(handleError);

  app.listen(port, () => {
    console.log(`Reading List API listening on http://localhost:${port}`);
  });
} catch (error) {
  if (error.message.startsWith('JWT_')) console.error(error.message);
  else console.error('Could not start the Reading List API:', error.name);
  process.exit(1);
}
