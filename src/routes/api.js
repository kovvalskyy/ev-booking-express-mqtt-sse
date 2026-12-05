import express from 'express';

import { createEventsRoutes } from './modules/events.js';
import { createAuthRoutes } from './modules/auth.js';
import { createChargerRoutes } from './modules/chargers.js';
import { createUserReservationRoutes } from './modules/userReservations.js';
import { createAdminRoutes } from './modules/admin.js';

export function createApiRouter(deps) {
  const router = express.Router();

  router.use(createEventsRoutes({ eventsHandler: deps.eventsHandler }));
  router.use(createAuthRoutes({ get: deps.get, run: deps.run }));
  router.use(createChargerRoutes({
    get: deps.get,
    all: deps.all,
    run: deps.run,
    updateChargerStatus: deps.updateChargerStatus,
    sendEvent: deps.sendEvent
  }));
  router.use(createUserReservationRoutes({
    get: deps.get,
    all: deps.all,
    run: deps.run,
    sendEvent: deps.sendEvent,
    mqttPublish: deps.mqttPublish,
    updateChargerStatus: deps.updateChargerStatus
  }));
  router.use(createAdminRoutes({
    get: deps.get,
    all: deps.all,
    run: deps.run,
    sendEvent: deps.sendEvent,
    mqttPublish: deps.mqttPublish,
    updateChargerStatus: deps.updateChargerStatus
  }));

  return router;
}
