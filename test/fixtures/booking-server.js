import { cp, symlink } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import cookieParser from 'cookie-parser';
import express from 'express';

const directory = process.argv[2];
const project = fileURLToPath(new URL('../..', import.meta.url));

// Import the real API from a temporary copy so its SQLite file stays isolated.
await cp(path.join(project, 'src'), path.join(directory, 'src'), { recursive: true });
await cp(path.join(project, 'package.json'), path.join(directory, 'package.json'));
await symlink(path.join(project, 'node_modules'), path.join(directory, 'node_modules'), 'junction');

const fromCopy = (file) => import(pathToFileURL(path.join(directory, 'src', file)).href);
const { createApiRouter } = await fromCopy('routes/api.js');
const { initDb } = await fromCopy('services/initDb.js');
const { get, all, run } = await fromCopy('services/sqlite.js');
const { eventsHandler, sendEvent } = await fromCopy('services/sse.js');
const { createChargerService } = await fromCopy('services/chargers.js');
const mqttPublish = () => {};
const { updateChargerStatus } = createChargerService({ get, all, run, sendEvent, mqttPublish });

await initDb({ get, run });

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api', createApiRouter({
  get, all, run, eventsHandler, sendEvent, mqttPublish, updateChargerStatus
}));

const server = app.listen(0, '127.0.0.1', () => {
  process.send(server.address().port);
});
