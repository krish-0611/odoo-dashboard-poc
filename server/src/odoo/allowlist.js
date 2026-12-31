// The only Odoo models, fields, filters, and sort orders this server may use.
export const MAX_PAGE = 100;
export const MAX_PAGE_SIZE = 50;
// One extra record reveals whether another page exists.
const MAX_FETCH = MAX_PAGE_SIZE + 1;
const MAX_OFFSET = (MAX_PAGE - 1) * MAX_PAGE_SIZE;
const MAX_DOMAIN_TERMS = 8;

export const ORDER_STATES = ['draft', 'sent', 'sale', 'cancel'];
export const INVOICE_STATES = ['draft', 'posted', 'cancel'];
// Customer invoices only. Every account.move query must start with this term.
export const CUSTOMER_INVOICES = ['move_type', '=', 'out_invoice'];

const isSearch = (value) => typeof value === 'string' && value.length > 0 && value.length <= 200;
const isZero = (value) => value === 0;
const isState = (value) => ORDER_STATES.includes(value);

export const MODELS = {
  'res.partner': {
    capability: 'contacts',
    fields: ['id', 'name', 'email', 'phone', 'country_id'],
    optionalFields: ['customer_rank'],
    filters: {
      name: { ilike: isSearch },
      email: { ilike: isSearch },
      customer_rank: { '>': isZero },
    },
    orders: ['name asc, id asc', 'id asc'],
  },
  'sale.order': {
    capability: 'sales',
    fields: ['id', 'name', 'partner_id', 'date_order', 'state', 'amount_total', 'currency_id'],
    optionalFields: [],
    filters: {
      name: { ilike: isSearch },
      partner_id: { ilike: isSearch },
      state: { '=': isState },
    },
    orders: ['date_order desc, id desc', 'id asc'],
  },
  'account.move': {
    capability: 'finance',
    optional: true,
    requiredTerm: CUSTOMER_INVOICES,
    fields: [
      'id',
      'name',
      'partner_id',
      'invoice_date',
      'invoice_date_due',
      'state',
      'payment_state',
      'amount_total',
      'amount_residual',
      'currency_id',
      'move_type',
    ],
    optionalFields: [],
    filters: {
      move_type: { '=': (value) => value === 'out_invoice' },
      name: { ilike: isSearch },
      partner_id: { ilike: isSearch },
      state: { '=': (value) => INVOICE_STATES.includes(value) },
    },
    orders: ['id desc'],
  },
};

// A leading complete term is always combined with AND, whatever follows it.
function hasRequiredTerm({ requiredTerm }, domain) {
  if (!requiredTerm) return true;
  const [first] = domain;
  return (
    Array.isArray(first) &&
    first.length === 3 &&
    requiredTerm.every((part, index) => first[index] === part)
  );
}

function lookup(object, key) {
  return typeof key === 'string' && Object.hasOwn(object, key) ? object[key] : undefined;
}

function isAllowedTerm(model, term) {
  if (term === '|' || term === '&') return true;
  if (!Array.isArray(term) || term.length !== 3) return false;
  const [field, operator, value] = term;
  const operators = lookup(model.filters, field);
  const check = operators && lookup(operators, operator);
  return Boolean(check?.(value));
}

/** Throws if a query falls outside the allowlist. Reaching this is a programming error. */
export function assertAllowedQuery(modelName, method, query) {
  const model = lookup(MODELS, modelName);
  const { domain, fields, limit, offset, order } = query ?? {};
  const allowed =
    model &&
    method === 'search_read' &&
    Array.isArray(domain) &&
    domain.length <= MAX_DOMAIN_TERMS &&
    domain.every((term) => isAllowedTerm(model, term)) &&
    hasRequiredTerm(model, domain) &&
    Array.isArray(fields) &&
    fields.includes('id') &&
    fields.every((f) => model.fields.includes(f) || model.optionalFields.includes(f)) &&
    Number.isInteger(limit) &&
    limit >= 1 &&
    limit <= MAX_FETCH &&
    Number.isInteger(offset) &&
    offset >= 0 &&
    offset <= MAX_OFFSET &&
    model.orders.includes(order);

  if (!allowed) throw new Error('Odoo query is outside the allowlist.');
  return model;
}

export function usedOptionalFields(model, { domain, fields }) {
  return model.optionalFields.filter(
    (field) => fields.includes(field) || domain.some((term) => term[0] === field),
  );
}
