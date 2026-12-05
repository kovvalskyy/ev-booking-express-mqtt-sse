import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

import { JWT_SECRET } from '../../config.js';
import { authRequired, buildCookieOptions } from '../../services/auth.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function createAuthRoutes({ get, run }) {
  const router = express.Router();

  router.post('/auth/register', async (req, res) => {
    try {
      const { firstName, lastName, email, password } = req.body ?? {};
      if ([firstName, lastName, email, password].some((value) => typeof value !== 'string' || !value.trim())) {
        return res.status(400).json({ error: 'Imię, nazwisko, e-mail i hasło muszą być niepustym tekstem' });
      }
      if (!EMAIL_PATTERN.test(email)) {
        return res.status(400).json({ error: 'Nieprawidłowy adres e-mail' });
      }

      const hash = await bcrypt.hash(password, 10);
      const result = await run(
        `INSERT INTO users(firstName,lastName,email,passwordHash,role,createdAt)
         VALUES(?,?,?,?,?,?) ON CONFLICT(email) DO NOTHING`,
        [firstName.trim(), lastName.trim(), email.toLowerCase(), hash, 'user', new Date().toISOString()]
      );
      if (!result.changes) return res.status(409).json({ error: 'Podany adres e-mail już istnieje' });
      res.status(201).json({ ok: true });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  router.post('/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body ?? {};
      if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password.trim()) {
        return res.status(400).json({ error: 'E-mail i hasło muszą być niepustym tekstem' });
      }
      const normalizedEmail = email.trim().toLowerCase();
      const user = await get('SELECT * FROM users WHERE email = ?', [normalizedEmail]);
      if (!user) return res.status(401).json({ error: 'Nieprawidłowe dane logowania' });

      const ok = await bcrypt.compare(password, user.passwordHash);
      if (!ok) return res.status(401).json({ error: 'Nieprawidłowe dane logowania' });

      const token = jwt.sign({ id: user.id, role: user.role, email: user.email }, JWT_SECRET, { expiresIn: '8h' });
      const cookieOptions = buildCookieOptions(req);
      res.cookie('token', token, cookieOptions);

      res.json({
        id: user.id,
        role: user.role,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email
      });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  router.post('/auth/logout', (req, res) => {
    const cookieOptions = buildCookieOptions(req);
    res.clearCookie('token', {
      httpOnly: cookieOptions.httpOnly,
      sameSite: cookieOptions.sameSite,
      secure: cookieOptions.secure
    });
    res.json({ ok: true });
  });

  router.get('/auth/me', authRequired, (req, res) => {
    res.json(req.user);
  });

  router.patch('/users/me/email', authRequired, async (req, res) => {
    try {
      const nextEmailRaw = (req.body?.email || '').toString().trim().toLowerCase();
      if (!nextEmailRaw) {
        return res.status(400).json({ error: 'Brak wymaganych pól' });
      }
      if (!EMAIL_PATTERN.test(nextEmailRaw)) {
        return res.status(400).json({ error: 'Nieprawidłowy adres e-mail' });
      }

      const conflict = await get('SELECT id FROM users WHERE email = ? AND id != ?', [nextEmailRaw, req.user.id]);
      if (conflict) {
        return res.status(409).json({ error: 'Podany adres e-mail już istnieje' });
      }

      await run('UPDATE users SET email = ? WHERE id = ?', [nextEmailRaw, req.user.id]);
      const user = await get('SELECT id, firstName, lastName, email, role FROM users WHERE id = ?', [req.user.id]);
      if (!user) return res.status(404).json({ error: 'Nie znaleziono użytkownika' });

      const token = jwt.sign({ id: user.id, role: user.role, email: user.email }, JWT_SECRET, { expiresIn: '8h' });
      const cookieOptions = buildCookieOptions(req);
      res.cookie('token', token, cookieOptions);

      res.json(user);
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  return router;
}
