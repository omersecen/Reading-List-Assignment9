import { hashPassword, readCredentials } from './credentials.js';
import User from './models/User.js';

export async function register(req, res) {
  const { email, password } = readCredentials(req.body);
  const user = new User({ email });

  // Validate the email first so invalid input does not need a bcrypt hash.
  await user.validate(['email']);
  user.passwordHash = await hashPassword(password);
  await user.save();
  return res.status(201).json(user);
}
