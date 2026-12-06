import { withAuthorWrites } from './authorWrites.js';
import { bodyObject, RequestError } from './errors.js';
import Author from './models/Author.js';
import Book from './models/Book.js';
import { requireRole } from './middleware/auth.js';
import { validateId } from './middleware/request.js';


export default function mountAuthors(app) {
  app.get('/api/authors', async (req, res) => {
    const authors = await Author.find().sort({ name: 1 });
    return res.json(authors);
  });

  app.get('/api/authors/:id', validateId, async (req, res) => {
    const author = await Author.findById(req.resourceId);
    if (!author) throw new RequestError(404, 'Author not found');
    return res.json(author);
  });

  app.post('/api/authors', async (req, res) => {
    const { name, born } = bodyObject(req.body);
    const author = await Author.create({ name, born });
    return res.location('/api/authors/' + author.id).status(201).json(author);
  });

  app.patch('/api/authors/:id', requireRole('admin'), validateId, async (req, res) => {
    const author = await Author.findById(req.resourceId);
    if (!author) throw new RequestError(404, 'Author not found');

    const fields = bodyObject(req.body);
    if (Object.hasOwn(fields, 'name')) author.name = fields.name;
    if (Object.hasOwn(fields, 'born')) author.born = fields.born;
    await author.save();
    return res.json(author);
  });

  app.delete('/api/authors/:id', requireRole('admin'), validateId, async (req, res) => {
    const id = req.resourceId;
    await withAuthorWrites(async () => {
      const author = await Author.findById(id);
      if (!author) throw new RequestError(404, 'Author not found');
      if (await Book.exists({ author: id })) {
        throw new RequestError(409, 'This author still has books in the reading list');
      }
      await author.deleteOne();
    });
    return res.status(204).end();
  });
}
