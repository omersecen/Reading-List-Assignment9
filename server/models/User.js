import mongoose from 'mongoose';
import { toJSON } from './toJSON.js';

export const normalizeEmail = (email) => email.trim().toLowerCase();

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    cast: false,
    required: true,
    trim: true,
    lowercase: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address'],
    unique: true,
  },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, required: true, enum: ['user', 'admin'], default: 'user' },
}, { timestamps: true, strict: true, toJSON: { transform: toJSON } });

export default mongoose.model('User', userSchema);
