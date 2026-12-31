const STATUS_LABELS = {
  draft: 'Quotation',
  sent: 'Quotation',
  sale: 'Sales order',
  cancel: 'Cancelled',
};

const text = (value) => (typeof value === 'string' && value.trim() !== '' ? value : null);

/** Many2one values arrive as [id, displayName], false, or occasionally an object. */
export function relation(value) {
  if (Array.isArray(value)) return { id: value[0] ?? null, name: text(value[1]) };
  if (value && typeof value === 'object') {
    return { id: value.id ?? null, name: text(value.display_name) };
  }
  return { id: null, name: null };
}

/** Odoo stores datetimes in UTC without a zone marker. */
function utcDateTime(value) {
  if (!text(value)) return null;
  const date = new Date(`${value.replace(' ', 'T')}Z`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function normalizeCustomer(record) {
  return {
    id: record.id,
    name: text(record.name) ?? '(Unnamed contact)',
    email: text(record.email),
    phone: text(record.phone),
    country: relation(record.country_id).name,
  };
}

const amount = (value) => (typeof value === 'number' ? value : null);

export function normalizeInvoice(record) {
  const name = text(record.name);
  return {
    id: record.id,
    // Odoo uses "/" for entries that have no number yet.
    reference: name && name !== '/' ? name : '(No reference)',
    customerName: relation(record.partner_id).name,
    invoiceDate: text(record.invoice_date),
    dueDate: text(record.invoice_date_due),
    state: text(record.state) ?? 'unknown',
    paymentState: text(record.payment_state),
    total: amount(record.amount_total),
    residual: amount(record.amount_residual),
    currency: relation(record.currency_id).name,
  };
}

export function normalizeOrder(record) {
  const customer = relation(record.partner_id);
  const state = text(record.state) ?? 'unknown';
  return {
    id: record.id,
    reference: text(record.name) ?? '(No reference)',
    customerId: customer.id,
    customerName: customer.name,
    date: utcDateTime(record.date_order),
    state,
    statusLabel: Object.hasOwn(STATUS_LABELS, state) ? STATUS_LABELS[state] : state,
    total: typeof record.amount_total === 'number' ? record.amount_total : null,
    currency: relation(record.currency_id).name,
  };
}
