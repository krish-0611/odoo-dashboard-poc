import { Router } from 'express';
import { createListController } from '../controllers/listing.js';
import { listCustomers } from '../services/customers.js';
import { customerQuery } from '../utils/query.js';

export function createCustomersRouter(adapter) {
  const router = Router();
  router.get('/', createListController(adapter, customerQuery, listCustomers));
  return router;
}
