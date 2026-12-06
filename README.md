# FastCharging Gdańsk

[Polski](README.pl.md)

A booking system for five electric vehicle chargers. Users reserve time slots and manage their bookings, while administrators manage accounts, reservations, and charger status.

![Charger dashboard and booking form with active and cancelled reservations](docs/screenshots/reservation-confirmed.png)

## Context and contribution

University coursework project on web protocols. The author implemented the booking API and its SQLite scheduling rules, role-based access, live SSE updates, and MQTT event publishing.

## Features

- Supports user registration and sign-in, with separate access for the `user` and `admin` roles.
- Accepts future bookings of 30–180 minutes within a single UTC day. SQLite prevents overlapping active bookings for a charger and limits users to one active booking per UTC day.
- Supports booking cancellation. A scheduled task marks expired bookings as `finished` every 30 seconds.
- Streams changes to a live dashboard and publishes booking events and charger status changes over MQTT.

## Technology

- **Node.js and Express** serve the REST API and the HTML, CSS, and JavaScript frontend.
- **SQLite**, accessed through `node:sqlite`, stores users, chargers, and bookings.
- **JWT in an HttpOnly cookie** keeps users signed in.
- **SSE** delivers live updates to the browser. **MQTT** publishes events through a broker.

## Run locally

You need Node.js 24.15.0 or later and npm. MQTT additionally requires a broker such as Mosquitto.

Run these commands in PowerShell from the project directory.

```powershell
npm.cmd ci
Copy-Item .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Set `JWT_SECRET` in `.env` to the generated value. To use MQTT, run `mosquitto -v` in a separate terminal or point `MQTT_URL` to a running broker.

```powershell
npm.cmd start
```

Open the application and live event dashboard. Use the corresponding HTTPS addresses if TLS is configured. [Application](http://localhost:3443/) · [Live events](http://localhost:3443/live.html)

## Demo

1. Register an account and sign in.
2. In **Nowa rezerwacja** (New booking), select an available charger and book a future 30-minute slot within one UTC day.
3. Check **Moje rezerwacje** (My bookings) and look for the event in the live dashboard.
4. Click **Anuluj** (Cancel), check the updated status, and book the same slot again.
5. If an administrator account has been configured, sign in with it to view all bookings and manage charger status.

![SSE dashboard showing booking creation and cancellation events](docs/screenshots/reservation-events.png)

## Tests

Install dependencies with `npm.cmd ci` and run the booking API integration tests.

```powershell
npm.cmd test
```

The tests start the API on a temporary local port with an isolated SQLite database. They cover simultaneous overlapping bookings, the daily UTC limit and cancellation, role-based access, and booking ownership.

## Configuration

| Setting | Purpose |
| --- | --- |
| `JWT_SECRET` | JWT signing secret of at least 32 bytes. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Optional administrator credentials. Set both values. The password must be at least 8 characters and at most 72 bytes. |
| `HTTPS_PORT` | HTTP or HTTPS server port, set to `3443` by default. |
| `MQTT_URL` | MQTT broker address, set to `mqtt://127.0.0.1:1883` by default. REST and SSE also work without a broker connection. |
| `TLS_PFX_PASSPHRASE` | Optional passphrase for `certs/server.pfx`. The server uses HTTPS when that file is present and HTTP otherwise. |

The administrator credentials are used to create the account. Updating the password in `.env` leaves the password stored in SQLite unchanged. Local configuration, database files, and certificates are excluded from Git.

The main API paths are `/api/auth/*`, `/api/chargers`, `/api/reservations`, `/api/reservations/me`, and `/api/admin/*`. The SSE stream is at `GET /api/events`. The MQTT topics are `station/chargers/{id}/status` and `station/reservations/events`.
