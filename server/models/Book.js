import mongoose from 'mongoose';
import { toJSON } from './toJSON.js';

export const genres = ['fiction', 'non-fiction', 'science', 'history', 'fantasy', 'other'];

const bookSchema = new mongoose.Schema({
  title: {
    type: String, cast: false, trim: true, required: true, minlength: 1, maxlength: 100,
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Author',
    required: true,
    cast(value) {
      if (!mongoose.isObjectIdOrHexString(value)) {
        throw new TypeError('Author must be an ObjectId or a 24-character hexadecimal string');
      }
      return typeof value === 'string' ? new mongoose.Types.ObjectId(value) : value;
    },
  },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  year: {
    type: Number,
    cast: false,
    required: true,
    min: 1000,
    max: new Date().getFullYear(),
    validate: { validator: Number.isInteger, message: 'Publication year must be an integer' },
  },
  genre: { type: String, cast: false, enum: genres, default: 'other', required: true },
  read: { type: Boolean, cast: false, default: false, required: true },
  rating: {
    type: Number,
    cast: false,
    min: 1,
    max: 5,
    default: null,
    validate: {
      validator(value) {
        return value === null || (Number.isInteger(value) && this.read === true);
      },
      message: 'Rating must be a whole number from 1 to 5 and the book must be marked as read',
    },
  },
  tags: {
    type: [{ type: String, cast: false, trim: true, lowercase: true, required: true, minlength: 1, maxlength: 20 }],
    castNonArrays: false,
    default: [],
    required: true,
    validate: { validator: (tags) => tags.length <= 5, message: 'A book can have at most 5 tags' },
  },
}, { timestamps: true, strict: true, toJSON: { transform: toJSON } });

bookSchema.index({ owner: 1, title: 1, author: 1 }, {
  unique: true,
  collation: { locale: 'en', strength: 2 },
});

const Book = mongoose.model('Book', bookSchema);

export async function initBookIndexes() {
  await Book.init();
  const indexes = await Book.listIndexes();
  const oldIndex = 'title_1_author_1';
  if (indexes.some((index) => index.name === oldIndex)) {
    try {
      await Book.cleanIndexes({ toDrop: [oldIndex] });
    } catch (error) {
      if (error.code !== 27) throw error;
    }
  }
}

export default Book;
