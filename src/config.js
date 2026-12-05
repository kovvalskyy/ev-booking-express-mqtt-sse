import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { loadEnvFile } from 'node:process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const ROOT_DIR = path.join(__dirname, '..');
export const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
export const DB_PATH = path.join(ROOT_DIR, 'data', 'app.db');

const envFile = path.join(ROOT_DIR, '.env');
if (fs.existsSync(envFile)) {
  loadEnvFile(envFile);
}

export const HTTPS_PORT = Number(process.env.HTTPS_PORT || 3443);
export const JWT_SECRET = process.env.JWT_SECRET?.trim();
if (!JWT_SECRET || Buffer.byteLength(JWT_SECRET, 'utf8') < 32) {
  throw new Error('Ustaw własny JWT_SECRET o długości co najmniej 32 bajtów.');
}

export const ADMIN_EMAIL = process.env.ADMIN_EMAIL?.trim().toLowerCase() || '';
export const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
if (Boolean(ADMIN_EMAIL) !== Boolean(ADMIN_PASSWORD)) {
  throw new Error('Ustaw ADMIN_EMAIL i ADMIN_PASSWORD razem.');
}
if (ADMIN_PASSWORD && (ADMIN_PASSWORD.trim().length < 8 || Buffer.byteLength(ADMIN_PASSWORD, 'utf8') > 72)) {
  throw new Error('ADMIN_PASSWORD musi mieć co najmniej 8 znaków i maksymalnie 72 bajty.');
}

export const MQTT_URL = process.env.MQTT_URL || 'mqtt://127.0.0.1:1883';

export const PFX_PATH = path.join(ROOT_DIR, 'certs', 'server.pfx');
export const PFX_PASSPHRASE = process.env.TLS_PFX_PASSPHRASE || '';

export const TLS_HAS_PFX = fs.existsSync(PFX_PATH);
