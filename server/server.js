import authors from './authors.js';
import Author from './models/Author.js';
import Book from './models/Book.js';
import { connectDatabase } from './database.js';
import express from 'express';
import cors from 'cors';
import { createBook, deleteBook, findBook, getStats, queryBooks, updateBook } from './booksStore.js';
import { handleError } from './errors.js';
import { parseBookId, validateBook, validateBookQuery, validateBodyObject } from './validate.js';

const app = express();
const port = Number(process.env.PORT || 3000);
const clientOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

app.use(cors({ origin: [clientOrigin], preflightContinue: true }));
app.use(express.json());

app.options(['/api/books', '/api/books/:id', '/api/authors', '/api/authors/:id', '/api/stats'], async (req, res) => {
  return res.status(204).end();
});

app.use('/api/authors', authors);

app.get('/api/books', async (req, res) => {
  const query = validateBookQuery(req.query);
  return res.json(await queryBooks(query));
});

app.get('/api/books/:id', async (req, res) => {
  const id = parseBookId(req.params.id);
  const book = await findBook(id);
  if (!book) return res.status(404).json({ error: 'Book not found' });
  return res.json(book);
});

app.post('/api/books', async (req, res) => {
  const book = await createBook(validateBook(req.body));
  return res.location(`/api/books/${book.id}`).status(201).json(book);
});

app.put('/api/books/:id', async (req, res) => {
  const id = parseBookId(req.params.id);
  const book = await updateBook(id, () => validateBook(req.body));
  if (!book) return res.status(404).json({ error: 'Book not found' });
  return res.json(book);
});

app.patch('/api/books/:id', async (req, res) => {
  const id = parseBookId(req.params.id);
  const book = await updateBook(id, (existing) => (
    validateBook({ ...existing, ...validateBodyObject(req.body) })
  ));
  if (!book) return res.status(404).json({ error: 'Book not found' });
  return res.json(book);
});

app.delete('/api/books/:id', async (req, res) => {
  const id = parseBookId(req.params.id);
  const deleted = await deleteBook(id);
  if (!deleted) return res.status(404).json({ error: 'Book not found' });
  return res.status(204).end();
});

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
