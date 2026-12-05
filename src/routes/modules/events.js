import express from 'express';

export function createEventsRoutes({ eventsHandler }) {
  const router = express.Router();
  router.get('/events', eventsHandler);
  return router;
}
