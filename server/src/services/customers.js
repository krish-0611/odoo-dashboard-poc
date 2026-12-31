import { MODELS } from '../odoo/allowlist.js';
import { normalizeCustomer } from '../odoo/normalize.js';
import { AppError } from '../utils/AppError.js';
import { listPage, searchDomain } from './listing.js';

const MODEL = 'res.partner';

export async function listCustomers(adapter, { page, limit, q, scope }) {
  const customersOnly = scope === 'customers';
  const { fields, optionalFields } = MODELS[MODEL];
  const domain = [
    ...(customersOnly ? [['customer_rank', '>', 0]] : []),
    ...searchDomain(['name', 'email'], q),
  ];

  try {
    const result = await listPage(adapter, {
      model: MODEL,
      fields: customersOnly ? [...fields, ...optionalFields] : fields,
      domain,
      order: 'name asc, id asc',
      page,
      limit,
      normalize: normalizeCustomer,
    });
    return { ...result, meta: { ...result.meta, recordType: scope } };
  } catch (err) {
    if (err.code === 'ODOO_FIELD_UNSUPPORTED') {
      throw new AppError(
        503,
        'CUSTOMER_FILTER_UNAVAILABLE',
        'Customer-only filtering is not available in Odoo. Request all contacts instead.',
      );
    }
    throw err;
  }
}
