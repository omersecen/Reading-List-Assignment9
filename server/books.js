import { bookQuery } from './bookQuery.js';
import { withAuthorWrites } from './authorWrites.js';
import { bodyObject, RequestError } from './errors.js';
import Author from './models/Author.js';
import Book from './models/Book.js';
import { validateId } from './middleware/request.js';

const fields = ['title', 'author', 'year', 'genre', 'read', 'rating', 'tags'];

async function saveBook(book) {
  await book.validate();
  if (!(await Author.exists({ _id: book.author }))) {
    throw new RequestError(400, 'Author must be the id of an existing author');
  }
  await book.save();
  return await book.populate('author', 'name');
}

export default function mountBooks(app) {
  app.get('/api/books', async (req, res) => {
    const { filter, sort, skip, limit } = bookQuery(req.query);
    const ownedBooks = { ...filter, owner: req.user._id };
    const [books, total] = await Promise.all([
      Book.find(ownedBooks).sort(sort).skip(skip).limit(limit).populate('author', 'name'),
      Book.countDocuments(ownedBooks),
    ]);
    return res.set('X-Total-Count', String(total)).json(books);
  });

  app.get('/api/books/:id', validateId, async (req, res) => {
    const book = await Book.findOne({ _id: req.resourceId, owner: req.user._id }).populate('author', 'name');
    if (!book) throw new RequestError(404, 'Book not found');
    return res.json(book);
  });

  app.post('/api/books', async (req, res) => {
    const body = bodyObject(req.body);
    const book = new Book({ owner: req.user._id });
    for (const field of fields) {
      if (Object.hasOwn(body, field)) book.set(field, body[field]);
    }
    await withAuthorWrites(() => saveBook(book));
    return res.location('/api/books/' + book.id).status(201).json(book);
  });

  async function changeBook(req, res) {
    const filter = { _id: req.resourceId, owner: req.user._id };
    const book = await withAuthorWrites(async () => {
      const current = await Book.findOne(filter);
      if (!current) throw new RequestError(404, 'Book not found');
      const body = bodyObject(req.body);
      const defaults = req.method === 'PUT' ? new Book() : null;
      for (const field of fields) {
        if (Object.hasOwn(body, field)) current.set(field, body[field]);
        else if (defaults) current.set(field, defaults.get(field));
      }
      current.$where = { owner: req.user._id };
      return await saveBook(current);
    });
    return res.json(book);
  }

  app.put('/api/books/:id', validateId, changeBook);
  app.patch('/api/books/:id', validateId, changeBook);

  app.delete('/api/books/:id', validateId, async (req, res) => {
    const filter = { _id: req.resourceId, owner: req.user._id };
    const removed = await withAuthorWrites(() => Book.findOneAndDelete(filter).exec());
    if (!removed) throw new RequestError(404, 'Book not found');
    return res.status(204).end();
  });
}
