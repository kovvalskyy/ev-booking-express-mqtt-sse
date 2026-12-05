import express from 'express';

import { authRequired, roleRequired } from '../../services/auth.js';

export function createAdminRoutes({ get, all, run, sendEvent, mqttPublish, updateChargerStatus }) {
  const router = express.Router();

  router.get('/admin/reservations', authRequired, roleRequired('admin'), async (_req, res) => {
    const rows = await all(
      `SELECT r.id, r.userId, u.firstName, u.lastName, u.email, r.chargerId, r.startAt, r.endAt, r.status
       FROM reservations r
       JOIN users u ON u.id = r.userId
       ORDER BY r.startAt DESC`
    );
    res.json(rows);
  });

  router.delete('/admin/reservations/:id', authRequired, roleRequired('admin'), async (req, res) => {
    const id = Number(req.params.id);
    const row = await get('SELECT * FROM reservations WHERE id = ?', [id]);
    if (!row) return res.status(404).json({ error: 'Nie znaleziono rekordu' });

    if (row.status === 'active') {
      await run('UPDATE reservations SET status = ? WHERE id = ?', ['canceled', id]);
      sendEvent('reservation', { type: 'canceled_by_admin', reservationId: id, chargerId: row.chargerId });
      mqttPublish('station/reservations/events', {
        type: 'canceled_by_admin',
        reservationId: id,
        chargerId: row.chargerId,
        ts: new Date().toISOString()
      });
      await updateChargerStatus(row.chargerId);
    }

    res.json({ ok: true });
  });

  router.get('/admin/users', authRequired, roleRequired('admin'), async (req, res) => {
    const search = (req.query.search || '').toString().trim().toLowerCase();
    const limit = 50;

    let where = '';
    const params = [];
    if (search) {
      where = 'WHERE LOWER(firstName) LIKE ? OR LOWER(lastName) LIKE ? OR LOWER(email) LIKE ?';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const items = await all(
      `SELECT id, firstName, lastName, email, role FROM users ${where} ORDER BY id DESC LIMIT ?`,
      [...params, limit]
    );

    res.json({ items });
  });

  router.delete('/admin/users/:id', authRequired, roleRequired('admin'), async (req, res) => {
    const id = Number(req.params.id);
    if (id === req.user.id) return res.status(400).json({ error: 'Nie możesz usunąć własnego konta' });

    const result = await run('DELETE FROM users WHERE id = ?', [id]);
    if (!result.changes) return res.status(404).json({ error: 'Nie znaleziono użytkownika' });
    sendEvent('admin_action', { type: 'user_deleted', userId: id });

    res.json({ ok: true });
  });

  return router;
}
