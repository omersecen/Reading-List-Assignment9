import mongoose from 'mongoose';
import { connectDatabase } from './database.js';
import Author from './models/Author.js';
import Book from './models/Book.js';

const authors = [
  { name: 'Ursula K. Le Guin', born: 1929 },
  { name: 'J.R.R. Tolkien', born: 1892 },
  { name: 'Stephen Hawking', born: 1942 },
  { name: 'Anne Frank', born: 1929 },
  { name: 'Rick Rubin', born: 1963 },
];

const books = [
  { title: 'The Left Hand of Darkness', author: 0, year: 1969, genre: 'fiction', read: true, rating: 5, tags: ['classic', 'space'] },
  { title: 'The Hobbit', author: 1, year: 1937, genre: 'fantasy', read: true, rating: 4, tags: ['classic', 'adventure'] },
  { title: 'A Brief History of Time', author: 2, year: 1988, genre: 'science', tags: ['space'] },
  { title: 'The Diary of a Young Girl', author: 3, year: 1947, genre: 'history', read: true, rating: 5 },
  { title: 'The Creative Act', author: 4, year: 2023, genre: 'non-fiction' },
  { title: 'A Wizard of Earthsea', author: 0, year: 1968, genre: 'fantasy', read: true, tags: ['adventure'] },
  { title: 'The Dispossessed', author: 0, year: 1974, genre: 'fiction' },
  { title: 'The Fellowship of the Ring', author: 1, year: 1954, genre: 'fantasy' },
];

try {
  await connectDatabase();
  await Promise.all([Author.init(), Book.init()]);
  await Book.deleteMany({});
  await Author.deleteMany({});

  const savedAuthors = await Author.insertMany(authors);
  const savedBooks = await Book.insertMany(books.map((book) => ({
    ...book,
    author: savedAuthors[book.author]._id,
  })));
  console.log('Seeded ' + savedAuthors.length + ' authors and ' + savedBooks.length + ' books.');
} catch (error) {
  console.error('Could not seed the database:', error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
