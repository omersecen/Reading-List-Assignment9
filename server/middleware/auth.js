import mongoose from 'mongoose';
import User from '../models/User.js';
import { unauthorized, verifyToken } from '../tokens.js';

export function requireAuth(secret) {
  return async function authenticate(req, res, next) {
    const match = /^Bearer ([^\s]+)$/i.exec(req.get('Authorization') ?? '');
    if (!match) return unauthorized(res);

    let payload;
    try {
      payload = verifyToken(match[1], secret);
    } catch (error) {
      if (['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(error.name)) {
        return unauthorized(res);
      }
      return next(error);
    }

    if (!mongoose.isObjectIdOrHexString(payload?.sub) || !Number.isSafeInteger(payload.exp)) {
      return unauthorized(res);
    }
    try {
      const user = await User.findById(payload.sub);
      if (!user) return unauthorized(res);
      req.user = user;
      return next();
    } catch (error) {
      return next(error);
    }
  };
}

export function requireRole(...roles) {
  return function checkRole(req, res, next) {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have permission for this action' });
    }
    return next();
  };
}
