import bcrypt from 'bcryptjs';

import { ADMIN_EMAIL, ADMIN_PASSWORD } from '../config.js';

export async function initDb({ run, get }) {
  await run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    firstName TEXT NOT NULL,
    lastName TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    passwordHash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('admin', 'user')),
    createdAt TEXT NOT NULL
  )`);

  await run(`CREATE TABLE IF NOT EXISTS chargers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    status TEXT NOT NULL CHECK(status IN ('on', 'off', 'occupied'))
  )`);

  await run(`CREATE TABLE IF NOT EXISTS reservations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER NOT NULL,
    chargerId INTEGER NOT NULL,
    startAt TEXT NOT NULL,
    endAt TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('active', 'canceled', 'finished')),
    createdAt TEXT NOT NULL,
    FOREIGN KEY(userId) REFERENCES users(id),
    FOREIGN KEY(chargerId) REFERENCES chargers(id)
  )`);

  const reservationTableSql = await get(`SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'reservations'`);
  const hasFinishedStatus = reservationTableSql?.sql?.includes("'finished'");
  if (!hasFinishedStatus) {
    await run('ALTER TABLE reservations RENAME TO reservations_old');
    await run(`CREATE TABLE reservations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      chargerId INTEGER NOT NULL,
      startAt TEXT NOT NULL,
      endAt TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('active', 'canceled', 'finished')),
      createdAt TEXT NOT NULL,
      FOREIGN KEY(userId) REFERENCES users(id),
      FOREIGN KEY(chargerId) REFERENCES chargers(id)
    )`);
    await run(`INSERT INTO reservations(id, userId, chargerId, startAt, endAt, status, createdAt)
      SELECT id, userId, chargerId, startAt, endAt, status, createdAt
      FROM reservations_old`);
    await run('DROP TABLE reservations_old');
  }

  await run(`CREATE TRIGGER IF NOT EXISTS check_active_reservation
    BEFORE INSERT ON reservations
    WHEN NEW.status = 'active'
    BEGIN
      SELECT RAISE(ABORT, 'charger_not_found')
      WHERE NOT EXISTS (SELECT 1 FROM chargers WHERE id = NEW.chargerId);

      SELECT RAISE(ABORT, 'charger_disabled')
      WHERE EXISTS (SELECT 1 FROM chargers WHERE id = NEW.chargerId AND status = 'off');

      SELECT RAISE(ABORT, 'reservation_overlap')
      WHERE EXISTS (
        SELECT 1 FROM reservations
        WHERE chargerId = NEW.chargerId AND status = 'active'
          AND julianday(startAt) < julianday(NEW.endAt)
          AND julianday(endAt) > julianday(NEW.startAt)
      );

      SELECT RAISE(ABORT, 'reservation_daily_limit')
      WHERE EXISTS (
        SELECT 1 FROM reservations
        WHERE userId = NEW.userId AND status = 'active'
          AND date(startAt) = date(NEW.startAt)
      );
    END`);

  await run(`CREATE TRIGGER IF NOT EXISTS cancel_reservations_after_user_delete
    AFTER DELETE ON users
    BEGIN
      UPDATE reservations SET status = 'canceled' WHERE userId = OLD.id;
    END`);

  if (ADMIN_EMAIL) {
    const account = await get('SELECT role FROM users WHERE email = ?', [ADMIN_EMAIL]);
    if (account && account.role !== 'admin') {
      throw new Error('ADMIN_EMAIL jest już używany przez konto bez roli administratora.');
    }

    if (!account) {
      const hash = await bcrypt.hash(ADMIN_PASSWORD, 10);
      await run(
        'INSERT INTO users(firstName,lastName,email,passwordHash,role,createdAt) VALUES(?,?,?,?,?,?)',
        ['Default', 'Admin', ADMIN_EMAIL, hash, 'admin', new Date().toISOString()]
      );
      console.log('[DB] Utworzono konto administratora.');
    }
  }

  const count = await get('SELECT COUNT(*) as count FROM chargers');
  if (!count || count.count < 5) {
    await run('DELETE FROM chargers');
    for (let i = 0; i < 5; i += 1) {
      await run('INSERT INTO chargers(status) VALUES(?)', ['on']);
    }
    console.log('[DB] Seeded 5 chargers');
  }
}
