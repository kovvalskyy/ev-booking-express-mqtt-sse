import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';

const password = 'pass-for-local-tests';
const adminEmail = 'admin@example.test';
const today = new Date();
let directory;
let child;
let exited;
let baseUrl;

before(async () => {
  directory = await mkdtemp(path.join(tmpdir(), 'ev-booking-test-'));
  child = fork(new URL('./fixtures/booking-server.js', import.meta.url), [directory], {
    env: {
      ...process.env,
      JWT_SECRET: randomBytes(32).toString('hex'),
      ADMIN_EMAIL: adminEmail,
      ADMIN_PASSWORD: password
    },
    stdio: ['ignore', 'ignore', 'inherit', 'ipc']
  });
  exited = once(child, 'exit');
  const [port] = await Promise.race([
    once(child, 'message', { signal: AbortSignal.timeout(10000) }),
    exited.then(([code]) => { throw new Error(`Booking API exited during startup (${code})`); })
  ]);
  baseUrl = `http://127.0.0.1:${port}/api`;
});

after(async () => {
  if (child) {
    child.kill();
    await exited;
  }
  if (directory) {
    await rm(directory, { recursive: true, force: true, maxRetries: 3 });
  }
});

async function request(endpoint, { method = 'GET', body, cookie } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (cookie) headers.Cookie = cookie;

  const response = await fetch(`${baseUrl}${endpoint}`, {
    method,
    body: JSON.stringify(body),
    headers,
    signal: AbortSignal.timeout(5000)
  });
  return {
    status: response.status,
    data: await response.json(),
    cookie: response.headers.get('set-cookie')?.split(';', 1)[0]
  };
}

async function signIn(email) {
  const response = await request('/auth/login', { method: 'POST', body: { email, password } });
  assert.equal(response.status, 200);
  assert.ok(response.cookie);
  return response.cookie;
}

async function register(name) {
  const email = `${name}@example.test`;
  const response = await request('/auth/register', {
    method: 'POST',
    body: { firstName: name, lastName: 'Test', email, password }
  });
  assert.equal(response.status, 201);
  return signIn(email);
}

function slot(chargerId, daysAhead, hour = 10, minute = 0) {
  const start = new Date(today);
  start.setUTCDate(start.getUTCDate() + daysAhead);
  start.setUTCHours(hour, minute, 0, 0);
  return {
    chargerId,
    startAt: start.toISOString(),
    endAt: new Date(start.getTime() + 60 * 60 * 1000).toISOString()
  };
}

function book(cookie, body) {
  return request('/reservations', { method: 'POST', body, cookie });
}

test('only one of two simultaneous overlapping bookings succeeds', async () => {
  const firstUser = await register('overlap-one');
  const secondUser = await register('overlap-two');

  const results = await Promise.all([
    book(firstUser, slot(1, 2)),
    book(secondUser, slot(1, 2, 10, 30))
  ]);
  assert.deepEqual(results.map(({ status }) => status).sort((a, b) => a - b), [201, 409]);
  const conflict = results.find(({ status }) => status === 409);
  assert.match(conflict.data.error, /przedział czasu jest już zajęty/);
});

test('the daily limit spans chargers and is released on cancellation', async () => {
  const cookie = await register('daily-limit');
  const initial = await book(cookie, slot(2, 4));
  assert.equal(initial.status, 201);

  const alternative = slot(3, 4, 12);
  const rejected = await book(cookie, alternative);
  assert.equal(rejected.status, 400);
  assert.match(rejected.data.error, /limit/);
  assert.equal((await book(cookie, slot(3, 5))).status, 201);

  const canceled = await request(`/reservations/${initial.data.id}/cancel`, { method: 'PATCH', cookie });
  assert.equal(canceled.status, 200);
  assert.equal((await book(cookie, alternative)).status, 201);
});

test('admin endpoints require the admin role and booking requires the user role', async () => {
  const user = await register('role-user');
  const admin = await signIn(adminEmail);

  assert.equal((await request('/admin/reservations')).status, 401);
  assert.equal((await request('/admin/reservations', { cookie: user })).status, 403);
  assert.equal((await request('/admin/reservations', { cookie: admin })).status, 200);
  assert.equal((await book(admin, slot(4, 6))).status, 403);
});

test('users can view and cancel only their own bookings', async () => {
  const owner = await register('owner');
  const otherUser = await register('other-user');
  const booking = await book(owner, slot(5, 6));
  assert.equal(booking.status, 201);

  const otherBookings = await request('/reservations/me', { cookie: otherUser });
  assert.equal(otherBookings.status, 200);
  assert.deepEqual(otherBookings.data, []);

  const cancel = `/reservations/${booking.data.id}/cancel`;
  assert.equal((await request(cancel, { method: 'PATCH', cookie: otherUser })).status, 404);
  const ownBookings = await request('/reservations/me', { cookie: owner });
  assert.equal(ownBookings.status, 200);
  assert.equal(ownBookings.data[0].status, 'active');
  assert.equal((await request(cancel, { method: 'PATCH', cookie: owner })).status, 200);
});
