import { Router } from 'express';
import { createListController } from '../controllers/listing.js';
import { listOrders } from '../services/orders.js';
import { orderQuery } from '../utils/query.js';

export function createOrdersRouter(adapter) {
  const router = Router();
  router.get('/', createListController(adapter, orderQuery, listOrders));
  return router;
}
