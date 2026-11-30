import { objectId, RequestError } from './errors.js';
import { genres } from './models/Book.js';

const queryNames = ['genre', 'read', 'author', 'tag', 'q', 'sort', 'order', 'limit', 'page'];

function positiveInteger(value, name, fallback, maximum) {
  if (value === undefined) return fallback;
  const number = Number(value);
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(number) || number < 1 || number > maximum) {
    const range = name === 'limit' ? 'an integer from 1 to 50' : 'a positive integer';
    throw new RequestError(400, name + ' must be ' + range);
  }
  return number;
}

export function bookQuery(query) {
  for (const [name, value] of Object.entries(query)) {
    if (!queryNames.includes(name)) throw new RequestError(400, 'Unknown query parameter: ' + name);
    if (typeof value !== 'string') throw new RequestError(400, 'Send ' + name + ' only once');
  }
  const { genre, read, author, tag, q, sort = 'createdAt', order = 'asc' } = query;
  const filter = {};

  if (genre !== undefined) {
    if (!genres.includes(genre)) throw new RequestError(400, 'Invalid genre');
    filter.genre = genre;
  }
  if (read !== undefined) {
    if (read !== 'true' && read !== 'false') throw new RequestError(400, 'read must be true or false');
    filter.read = read === 'true';
  }
  if (author !== undefined) filter.author = objectId(author);
  if (tag !== undefined) {
    const cleanTag = tag.trim().toLowerCase();
    if (!cleanTag || cleanTag.length > 20) throw new RequestError(400, 'tag must contain 1 to 20 characters');
    filter.tags = cleanTag;
  }
  if (q) filter.title = new RegExp(RegExp.escape(q), 'i');
  if (!['title', 'year', 'rating', 'createdAt'].includes(sort)) {
    throw new RequestError(400, 'sort must be title, year, rating or createdAt');
  }
  if (order !== 'asc' && order !== 'desc') {
    throw new RequestError(400, 'order must be asc or desc');
  }
  const limit = positiveInteger(query.limit, 'limit', 10, 50);
  const page = positiveInteger(query.page, 'page', 1, Number.MAX_SAFE_INTEGER);
  const skip = (page - 1) * limit;
  if (!Number.isSafeInteger(skip)) throw new RequestError(400, 'page is too large');

  return { filter, sort: { [sort]: order, _id: 'asc' }, limit, skip };
}
