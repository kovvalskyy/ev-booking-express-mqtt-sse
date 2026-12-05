import express from 'express';

import { authRequired, roleRequired } from '../../services/auth.js';

export function createChargerRoutes({ get, all, run, updateChargerStatus, sendEvent }) {
  const router = express.Router();

  router.get('/chargers', authRequired, async (_req, res) => {
    const chargers = await all('SELECT id, status FROM chargers ORDER BY id');
    res.json(chargers);
  });

  router.patch('/admin/chargers/:id/status', authRequired, roleRequired('admin'), async (req, res) => {
    const id = Number(req.params.id);
    const { status } = req.body;
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Nieprawidłowe ID ładowarki' });
    }
    if (!['on', 'off'].includes(status)) {
      return res.status(400).json({ error: 'Dozwolone wartości: on/off' });
    }

    const charger = await get('SELECT id FROM chargers WHERE id = ?', [id]);
    if (!charger) {
      return res.status(404).json({ error: 'Nie znaleziono ładowarki' });
    }

    await run('UPDATE chargers SET status = ? WHERE id = ?', [status, id]);
    await updateChargerStatus(id);
    sendEvent('admin_action', { type: 'charger_toggle', chargerId: id, status });

    res.json({ ok: true });
  });

  return router;
}
