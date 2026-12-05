import { DatabaseSync } from 'node:sqlite';
import fs from 'fs';
import path from 'path';
import { DB_PATH } from '../config.js';

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new DatabaseSync(DB_PATH, {
  // Keep the foreign key enforcement setting used by existing installations.
  enableForeignKeyConstraints: false,
  timeout: 5000
});

export async function run(sql, params = []) {
  const { changes, lastInsertRowid } = db.prepare(sql).run(...params);
  return { changes, lastID: lastInsertRowid };
}

export async function get(sql, params = []) {
  return db.prepare(sql).get(...params);
}

export async function all(sql, params = []) {
  return db.prepare(sql).all(...params);
}
