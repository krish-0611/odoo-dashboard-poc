import { parseQuery } from '../utils/query.js';

export function createListController(adapter, schema, list) {
  return async (req, res) => {
    const body = await list(adapter, parseQuery(schema, req.query));
    res.set('Cache-Control', 'no-store').json(body);
  };
}
