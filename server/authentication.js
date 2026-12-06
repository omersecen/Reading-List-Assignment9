import { randomBytes } from 'node:crypto';
import bcrypt from 'bcrypt';
import { hashPassword, readCredentials, validPassword } from './credentials.js';
import User, { normalizeEmail } from './models/User.js';
import { issueToken, unauthorized } from './tokens.js';

export async function register(req, res) {
  const { email, password } = readCredentials(req.body);
  const user = new User({ email });

  // Validate the email first so invalid input does not need a bcrypt hash.
  await user.validate(['email']);
  user.passwordHash = await hashPassword(password);
  await user.save();
  return res.status(201).json(user);
}

export async function loginHandler(config) {
  const dummyHash = await hashPassword(randomBytes(24).toString('hex'));

  return async function login(req, res) {
    const { email, password } = readCredentials(req.body);
    const user = await User.findOne({ email: normalizeEmail(email) }).select('+passwordHash');
    const usablePassword = validPassword(password);
    const passwordMatches = await bcrypt.compare(
      usablePassword ? password : '',
      usablePassword && user ? user.passwordHash : dummyHash,
    );
    if (!user || !usablePassword || !passwordMatches) {
      return unauthorized(res, 'Invalid email or password');
    }
    return res.json({ token: issueToken(user, config), user });
  };
}
