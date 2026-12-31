import { pluralize } from './format.js';

const QUOTE_STATES = ['draft', 'sent'];

// The backend labels both draft and sent as "Quotation", so they are told apart here.
const ORDER_STATUSES = {
  draft: { tone: 'neutral', label: 'Draft' },
  sent: { tone: 'info', label: 'Quotation sent' },
  sale: { tone: 'success', label: 'Sales order' },
  cancel: { tone: 'error', label: 'Cancelled' },
};

export const ORDER_STATUS_OPTIONS = [
  { value: '', label: 'All records' },
  ...Object.entries(ORDER_STATUSES).map(([value, { label }]) => ({ value, label })),
];

/** Counts each known state, plus any unknown states grouped together. */
export function orderStatusBreakdown(orders) {
  const rows = Object.entries(ORDER_STATUSES).map(([state, status]) => ({
    ...status,
    count: orders.filter((order) => order.state === state).length,
  }));
  const other = orders.filter((order) => !Object.hasOwn(ORDER_STATUSES, order.state)).length;
  if (other) rows.push({ tone: 'neutral', label: 'Other', count: other });
  return rows;
}

const INVOICE_STATES = {
  draft: { tone: 'neutral', label: 'Draft' },
  posted: { tone: 'success', label: 'Posted' },
  cancel: { tone: 'error', label: 'Cancelled' },
};

const PAYMENT_STATES = {
  not_paid: { tone: 'warning', label: 'Not paid' },
  in_payment: { tone: 'neutral', label: 'In payment' },
  paid: { tone: 'success', label: 'Paid' },
  partial: { tone: 'warning', label: 'Partially paid' },
  reversed: { tone: 'neutral', label: 'Reversed' },
  blocked: { tone: 'error', label: 'Blocked' },
  invoicing_legacy: { tone: 'neutral', label: 'Invoicing app legacy' },
};

const lookup = (map, value) =>
  Object.hasOwn(map, value) ? map[value] : { tone: 'neutral', label: value || 'Unknown' };

export const getInvoiceState = (state) => lookup(INVOICE_STATES, state);
export const getPaymentState = (state) => lookup(PAYMENT_STATES, state);

export const INVOICE_STATE_OPTIONS = [
  { value: '', label: 'All invoices' },
  ...Object.entries(INVOICE_STATES).map(([value, { label }]) => ({ value, label })),
];

/** Returns a sorted copy. Missing values always go last. */
export function sortRecords(records, sort) {
  if (!sort) return records;
  const { key, direction } = sort;
  const sign = direction === 'asc' ? 1 : -1;
  return [...records].sort((a, b) => {
    const left = a[key];
    const right = b[key];
    if (left == null || right == null) return (left == null) - (right == null);
    return sign * String(left).localeCompare(String(right), undefined, { numeric: true });
  });
}

export function getOrderStatus({ state, statusLabel }) {
  if (Object.hasOwn(ORDER_STATUSES, state)) return ORDER_STATUSES[state];
  return { tone: 'neutral', label: statusLabel || state || 'Unknown' };
}

/** Counts orders by state within the given records. */
export function countOrders(orders) {
  const counts = { quotes: 0, confirmed: 0, cancelled: 0, other: 0 };
  for (const { state } of orders) {
    if (QUOTE_STATES.includes(state)) counts.quotes += 1;
    else if (state === 'sale') counts.confirmed += 1;
    else if (state === 'cancel') counts.cancelled += 1;
    else counts.other += 1;
  }
  return counts;
}

export function describeExcluded({ cancelled, other }) {
  const parts = [];
  if (cancelled) parts.push(`${cancelled} cancelled`);
  if (other) parts.push(`${other} in another state`);
  return parts.length
    ? `Excluded from the quotation and order counts: ${parts.join(' and ')}.`
    : null;
}

export function contactLabels(meta) {
  if (meta?.recordType === 'customers') {
    return {
      title: 'Customers',
      noun: 'customer',
      description: 'Only contacts marked as customers.',
    };
  }
  return {
    title: 'Contacts',
    noun: 'contact',
    description:
      'All accessible contacts. This list is not limited to customers and may include other contacts.',
  };
}

/** Describes how much of a list is on the current page. */
export function describeLoaded({ records }, noun = 'record') {
  return `${pluralize(records.length, noun)} on this page.`;
}

export function describeSample({ records, meta }, noun = 'record') {
  const sample = `Within ${records.length} loaded ${records.length === 1 ? noun : `${noun}s`}`;
  return meta?.hasMore ? `${sample}. More exist.` : sample;
}
