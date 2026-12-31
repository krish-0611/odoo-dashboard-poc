import { Router } from 'express';
import { createHealthController } from '../controllers/health.js';

export function createHealthRouter(adapter) {
  const router = Router();
  router.get('/', createHealthController(adapter));
  return router;
}
