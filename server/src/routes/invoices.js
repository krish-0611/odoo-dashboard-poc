import { Router } from 'express';
import { createListController } from '../controllers/listing.js';
import { listInvoices } from '../services/invoices.js';
import { invoiceQuery } from '../utils/query.js';

export function createInvoicesRouter(adapter) {
  const router = Router();
  router.get('/', createListController(adapter, invoiceQuery, listInvoices));
  return router;
}
