import jwt from 'jsonwebtoken';

export function issueToken(user, { secret, expiresIn }) {
  return jwt.sign({ role: user.role }, secret, {
    algorithm: 'HS256',
    subject: user.id,
    expiresIn,
  });
}

export function verifyToken(token, secret) {
  return jwt.verify(token, secret, { algorithms: ['HS256'] });
}

export function unauthorized(res, message = 'Authentication required') {
  return res.set('WWW-Authenticate', 'Bearer').status(401).json({ error: message });
}
