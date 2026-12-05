import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config.js';
import { get } from './sqlite.js';

const cookieBaseOptions = {
  httpOnly: true,
  sameSite: 'lax',
  maxAge: 8 * 60 * 60 * 1000
};

export function buildCookieOptions(req) {
  return {
    ...cookieBaseOptions,
    secure: req.secure === true
  };
}

function parseAuthToken(req) {
  const token = req.cookies?.token;
  if (!token) return null;
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

export async function authRequired(req, res, next) {
  const payload = parseAuthToken(req);
  if (!Number.isSafeInteger(payload?.id)) {
    return res.status(401).json({ error: 'Brak autoryzacji' });
  }

  try {
    const user = await get('SELECT id, firstName, lastName, email, role FROM users WHERE id = ?', [payload.id]);
    if (!user) return res.status(401).json({ error: 'Brak autoryzacji' });
    req.user = user;
  } catch (error) {
    return next(error);
  }
  next();
}

export function roleRequired(role) {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role) {
      return res.status(403).json({ error: 'Brak dostępu' });
    }
    next();
  };
}
