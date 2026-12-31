import { CUSTOMER_INVOICES, MODELS } from '../odoo/allowlist.js';
import { normalizeInvoice } from '../odoo/normalize.js';
import { listPage, searchDomain } from './listing.js';

const MODEL = 'account.move';

export function listInvoices(adapter, { page, limit, q, status }) {
  return listPage(adapter, {
    model: MODEL,
    fields: MODELS[MODEL].fields,
    domain: [
      CUSTOMER_INVOICES,
      ...(status ? [['state', '=', status]] : []),
      ...searchDomain(['name', 'partner_id'], q),
    ],
    // Draft invoices may have no date, so the newest created come first.
    order: 'id desc',
    page,
    limit,
    normalize: normalizeInvoice,
  });
}
