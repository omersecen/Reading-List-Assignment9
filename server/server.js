import authors from './authors.js';
import books from './books.js';
import Author from './models/Author.js';
import Book from './models/Book.js';
import { connectDatabase } from './database.js';
import express from 'express';
import cors from 'cors';
import { getStats } from './booksStore.js';
import { handleError } from './errors.js';

const app = express();
const port = Number(process.env.PORT || 3000);
const clientOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

app.use(cors({
  origin: [clientOrigin],
  exposedHeaders: ['X-Total-Count', 'Location'],
  preflightContinue: true,
}));
app.use(express.json());

app.options(['/api/books', '/api/books/:id', '/api/authors', '/api/authors/:id', '/api/stats'], async (req, res) => {
  return res.status(204).end();
});

app.use('/api/authors', authors);

app.use('/api/books', books);

app.get('/api/stats', async (req, res) => res.json(await getStats()));

app.use('/api', async (req, res) => res.status(404).json({ error: 'Not found' }));

app.use(handleError);

try {
  await connectDatabase();
  await Promise.all([Author.init(), Book.init()]);
  app.listen(port, () => {
    console.log(`Reading List API listening on http://localhost:${port}`);
  });
} catch (error) {
  console.error('Could not connect to MongoDB:', error.message);
  process.exit(1);
}
