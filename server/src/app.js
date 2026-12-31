import express from 'express';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import { createAdapter } from './odoo/adapter.js';
import { createApiRouter } from './routes/index.js';

export function createApp({ adapter = createAdapter() } = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  app.use('/api', createApiRouter(adapter));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
