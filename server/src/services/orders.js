import { MODELS } from '../odoo/allowlist.js';
import { normalizeOrder } from '../odoo/normalize.js';
import { listPage, searchDomain } from './listing.js';

const MODEL = 'sale.order';

export function listOrders(adapter, { page, limit, q, status }) {
  return listPage(adapter, {
    model: MODEL,
    fields: MODELS[MODEL].fields,
    domain: [
      ...(status ? [['state', '=', status]] : []),
      ...searchDomain(['name', 'partner_id'], q),
    ],
    order: 'date_order desc, id desc',
    page,
    limit,
    normalize: normalizeOrder,
  });
}
