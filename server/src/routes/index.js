import { Router } from 'express';
import { createCustomersRouter } from './customers.js';
import { createHealthRouter } from './health.js';
import { createInvoicesRouter } from './invoices.js';
import { createOrdersRouter } from './orders.js';

// Only endpoints registered here are reachable.
export function createApiRouter(adapter) {
  const router = Router();
  router.use('/health', createHealthRouter(adapter));
  router.use('/customers', createCustomersRouter(adapter));
  router.use('/orders', createOrdersRouter(adapter));
  router.use('/invoices', createInvoicesRouter(adapter));
  return router;
}
