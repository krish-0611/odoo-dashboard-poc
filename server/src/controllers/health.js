import { getHealth } from '../services/health.js';
import { healthQuery, parseQuery } from '../utils/query.js';

// Express 5 forwards rejected promises to the error middleware.
export function createHealthController(adapter) {
  return async (req, res) => {
    const data = await getHealth(adapter, parseQuery(healthQuery, req.query));
    res.set('Cache-Control', 'no-store').json({ data });
  };
}
