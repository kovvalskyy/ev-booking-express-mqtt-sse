import express from 'express';
import cookieParser from 'cookie-parser';

import { PUBLIC_DIR } from './config.js';
import { run, get, all } from './services/sqlite.js';
import { sendEvent, eventsHandler } from './services/sse.js';
import { createMqttService } from './services/mqtt.js';
import { createChargerService } from './services/chargers.js';
import { createReservationLifecycleService } from './services/reservationLifecycle.js';
import { initDb } from './services/initDb.js';
import { createApiRouter } from './routes/api.js';
import { startHttpOrHttpsServer } from './services/httpsServer.js';

const app = express();

app.use(express.json());
app.use(cookieParser());
app.use(express.static(PUBLIC_DIR));

const mqtt = createMqttService(sendEvent);
const chargerService = createChargerService({
  get,
  all,
  run,
  sendEvent,
  mqttPublish: mqtt.publish
});
const reservationLifecycleService = createReservationLifecycleService({
  all,
  run,
  sendEvent,
  mqttPublish: mqtt.publish,
  updateChargerStatus: chargerService.updateChargerStatus
});

app.use('/api', createApiRouter({
  get,
  all,
  run,
  eventsHandler,
  sendEvent,
  mqttPublish: mqtt.publish,
  updateChargerStatus: chargerService.updateChargerStatus
}));

app.get('*', (_req, res) => {
  res.sendFile(`${PUBLIC_DIR}/index.html`);
});

initDb({ run, get })
  .then(async () => {
    const runScheduler = async () => {
      await reservationLifecycleService.expireEndedReservations();
      await chargerService.recomputeAllChargers();
    };

    await runScheduler();

    setInterval(async () => {
      try {
        await runScheduler();
      } catch (e) {
        console.error('[scheduler]', e.message);
      }
    }, 30000);

    startHttpOrHttpsServer(app);
  })
  .catch((err) => {
    console.error('Startup error:', err);
    process.exit(1);
  });
