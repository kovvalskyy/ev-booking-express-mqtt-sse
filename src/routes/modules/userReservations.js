import express from 'express';

import { authRequired, roleRequired } from '../../services/auth.js';
import { isSameDay, minutesDiff } from '../../services/time.js';

const RESERVATION_ERRORS = new Map([
  ['charger_not_found', [404, 'Nie znaleziono ładowarki']],
  ['charger_disabled', [400, 'Ładowarka jest wyłączona']],
  ['reservation_overlap', [409, 'Wybrany przedział czasu jest już zajęty']],
  ['reservation_daily_limit', [400, 'Przekroczono limit: maks. 1 aktywna rezerwacja na dzień']]
]);

export function createUserReservationRoutes({ get, all, run, sendEvent, mqttPublish, updateChargerStatus }) {
  const router = express.Router();

  router.post('/reservations', authRequired, roleRequired('user'), async (req, res) => {
    try {
      const { chargerId, startAt: requestedStart, endAt: requestedEnd } = req.body;
      const cId = Number(chargerId);
      if (!cId || !requestedStart || !requestedEnd) return res.status(400).json({ error: 'Brak wymaganych pól' });

      const start = new Date(requestedStart);
      const end = new Date(requestedEnd);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start >= end) {
        return res.status(400).json({ error: 'Nieprawidłowy zakres czasu' });
      }
      const now = new Date();
      if (start <= now) {
        return res.status(400).json({ error: 'Początek rezerwacji musi być w przyszłości' });
      }
      const startAt = start.toISOString();
      const endAt = end.toISOString();
      if (!isSameDay(startAt, endAt)) {
        return res.status(400).json({ error: 'Rezerwacja musi mieścić się w jednym dniu UTC' });
      }

      const minutes = minutesDiff(startAt, endAt);
      if (minutes < 30 || minutes > 180) {
        return res.status(400).json({ error: 'Długość rezerwacji musi być w zakresie 30-180 minut' });
      }

      const createdAt = now.toISOString();
      const result = await run(
        `INSERT INTO reservations(userId, chargerId, startAt, endAt, status, createdAt)
         SELECT id, ?, ?, ?, 'active', ? FROM users WHERE id = ? AND role = 'user'`,
        [cId, startAt, endAt, createdAt, req.user.id]
      );
      if (!result.changes) return res.status(401).json({ error: 'Brak autoryzacji' });

      sendEvent('reservation', { type: 'created', reservationId: result.lastID, chargerId: cId, startAt, endAt });
      mqttPublish('station/reservations/events', {
        type: 'created',
        reservationId: result.lastID,
        chargerId: cId,
        userId: req.user.id,
        startAt,
        endAt,
        ts: createdAt
      });

      await updateChargerStatus(cId);

      res.status(201).json({ id: result.lastID, status: 'active' });
    } catch (e) {
      if (e.code === 'ERR_SQLITE_ERROR') {
        const failure = RESERVATION_ERRORS.get(e.message);
        if (failure) {
          const [status, error] = failure;
          return res.status(status).json({ error });
        }
      }
      res.status(500).json({ error: e.message });
    }
  });

  router.get('/reservations/me', authRequired, roleRequired('user'), async (req, res) => {
    const rows = await all(
      `SELECT r.id, r.chargerId, r.startAt, r.endAt, r.status
       FROM reservations r
       WHERE r.userId = ?
       ORDER BY r.startAt DESC`,
      [req.user.id]
    );
    res.json(rows);
  });

  router.patch('/reservations/:id/cancel', authRequired, roleRequired('user'), async (req, res) => {
    const id = Number(req.params.id);
    const row = await get('SELECT * FROM reservations WHERE id = ? AND userId = ?', [id, req.user.id]);
    if (!row) return res.status(404).json({ error: 'Nie znaleziono rezerwacji' });

    const result = await run(
      "UPDATE reservations SET status = 'canceled' WHERE id = ? AND status = 'active'",
      [id]
    );
    if (result.changes > 0) {
      sendEvent('reservation', { type: 'canceled', reservationId: id, chargerId: row.chargerId });
      mqttPublish('station/reservations/events', {
        type: 'canceled',
        reservationId: id,
        chargerId: row.chargerId,
        userId: row.userId,
        ts: new Date().toISOString()
      });
      await updateChargerStatus(row.chargerId);
    }

    res.json({ ok: true });
  });

  return router;
}
