import mongoose from 'mongoose';
import { hashPassword } from './credentials.js';
import { connectDatabase } from './database.js';
import { RequestError } from './errors.js';
import User, { normalizeEmail } from './models/User.js';

try {
  if (!process.env.ADMIN_PASSWORD) throw new RequestError(400, 'Set ADMIN_PASSWORD in server/.env.');
  if (!process.env.ADMIN_EMAIL) throw new RequestError(400, 'Set ADMIN_EMAIL in server/.env.');

  const email = normalizeEmail(process.env.ADMIN_EMAIL);
  const passwordHash = await hashPassword(process.env.ADMIN_PASSWORD);
  await new User({ email, passwordHash }).validate();

  await connectDatabase();
  await User.init();
  await User.findOneAndUpdate(
    { email },
    { $set: { role: 'admin', passwordHash }, $setOnInsert: { email } },
    { upsert: true, runValidators: true },
  );
  console.log('Administrator account saved.');
} catch (error) {
  const message = error.status === 400 ? error.message : error.name;
  console.error('Could not seed administrator:', message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
