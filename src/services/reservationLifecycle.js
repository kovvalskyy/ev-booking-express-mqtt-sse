export function createReservationLifecycleService({ all, run, sendEvent, mqttPublish, updateChargerStatus }) {
  async function expireEndedReservations() {
    const now = new Date().toISOString();
    const expired = await all(
      `SELECT id, userId, chargerId
       FROM reservations
       WHERE status = 'active' AND endAt <= ?`,
      [now]
    );

    if (!expired.length) return;

    const touchedChargers = new Set();

    for (const row of expired) {
      await run('UPDATE reservations SET status = ? WHERE id = ?', ['finished', row.id]);

      sendEvent('reservation', {
        type: 'expired',
        reservationId: row.id,
        chargerId: row.chargerId
      });

      mqttPublish('station/reservations/events', {
        type: 'expired',
        reservationId: row.id,
        chargerId: row.chargerId,
        userId: row.userId,
        ts: new Date().toISOString()
      });

      touchedChargers.add(row.chargerId);
    }

    for (const chargerId of touchedChargers) {
      await updateChargerStatus(chargerId);
    }
  }

  return { expireEndedReservations };
}
