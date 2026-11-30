import { Router } from 'express';
import { bookQuery } from './bookQuery.js';
import { withAuthorWrites } from './authorWrites.js';
import { bodyObject, objectId, RequestError } from './errors.js';
import Author from './models/Author.js';
import Book from './models/Book.js';

const router = Router();
const fields = ['title', 'author', 'year', 'genre', 'read', 'rating', 'tags'];

async function saveBook(book) {
  await book.validate();
  if (!(await Author.exists({ _id: book.author }))) {
    throw new RequestError(400, 'Author must be the id of an existing author');
  }
  await book.save();
  return await book.populate('author', 'name');
}

router.get('/', async (req, res) => {
  const { filter, sort, skip, limit } = bookQuery(req.query);
  const [books, total] = await Promise.all([
    Book.find(filter).sort(sort).skip(skip).limit(limit).populate('author', 'name'),
    Book.countDocuments(filter),
  ]);
  return res.set('X-Total-Count', String(total)).json(books);
});

router.get('/:id', async (req, res) => {
  const book = await Book.findById(objectId(req.params.id)).populate('author', 'name');
  if (!book) throw new RequestError(404, 'Book not found');
  return res.json(book);
});

router.post('/', async (req, res) => {
  const body = bodyObject(req.body);
  const book = new Book();
  for (const field of fields) {
    if (Object.hasOwn(body, field)) book.set(field, body[field]);
  }
  await withAuthorWrites(() => saveBook(book));
  return res.location('/api/books/' + book.id).status(201).json(book);
});

async function changeBook(req, res) {
  const id = objectId(req.params.id);
  const book = await withAuthorWrites(async () => {
    const current = await Book.findById(id);
    if (!current) throw new RequestError(404, 'Book not found');
    const body = bodyObject(req.body);
    const defaults = req.method === 'PUT' ? new Book() : null;
    for (const field of fields) {
      if (Object.hasOwn(body, field)) current.set(field, body[field]);
      else if (defaults) current.set(field, defaults.get(field));
    }
    return await saveBook(current);
  });
  return res.json(book);
}

router.put('/:id', changeBook);
router.patch('/:id', changeBook);

router.delete('/:id', async (req, res) => {
  const id = objectId(req.params.id);
  const removed = await withAuthorWrites(() => Book.findByIdAndDelete(id).exec());
  if (!removed) throw new RequestError(404, 'Book not found');
  return res.status(204).end();
});

export default router;
