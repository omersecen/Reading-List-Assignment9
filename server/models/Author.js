import mongoose from 'mongoose';
import { toJSON } from './toJSON.js';

const authorSchema = new mongoose.Schema({
  name: {
    type: String, cast: false, trim: true, required: true, minlength: 1, maxlength: 100, unique: true,
  },
  born: {
    type: Number,
    cast: false,
    min: 1000,
    max: new Date().getFullYear(),
    validate: { validator: Number.isInteger, message: 'Birth year must be an integer' },
  },
}, { timestamps: true, strict: true, toJSON: { transform: toJSON } });

export default mongoose.model('Author', authorSchema);
