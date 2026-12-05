export function createChargerService({ get, all, run, sendEvent, mqttPublish }) {
  async function updateChargerStatus(chargerId) {
    const charger = await get('SELECT id, status FROM chargers WHERE id = ?', [chargerId]);
    if (!charger) return;

    if (charger.status === 'off') {
      sendEvent('charger_status', { chargerId, status: 'off' });
      mqttPublish(`station/chargers/${chargerId}/status`, { status: 'off', ts: new Date().toISOString() });
      return;
    }

    const now = new Date().toISOString();
    const activeNow = await get(
      `SELECT id FROM reservations
       WHERE chargerId = ? AND status = 'active' AND startAt <= ? AND endAt > ?
       LIMIT 1`,
      [chargerId, now, now]
    );

    const nextStatus = activeNow ? 'occupied' : 'on';
    if (charger.status !== nextStatus) {
      await run('UPDATE chargers SET status = ? WHERE id = ?', [nextStatus, chargerId]);
    }

    sendEvent('charger_status', { chargerId, status: nextStatus });
    mqttPublish(`station/chargers/${chargerId}/status`, { status: nextStatus, ts: now });
  }

  async function recomputeAllChargers() {
    const chargers = await all('SELECT id FROM chargers');
    for (const c of chargers) {
      await updateChargerStatus(c.id);
    }
  }

  return { updateChargerStatus, recomputeAllChargers };
}
