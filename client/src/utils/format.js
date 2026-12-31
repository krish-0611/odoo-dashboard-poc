const dateTimeFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'medium',
});

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

const numberFormat = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function parseDate(isoString) {
  if (!isoString) return null;
  const date = new Date(isoString);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDateTime(isoString) {
  const date = parseDate(isoString);
  return date ? dateTimeFormat.format(date) : 'Unavailable';
}

/** Returns null when there is no usable date. */
export function formatDate(isoString) {
  const date = parseDate(isoString);
  return date ? dateFormat.format(date) : null;
}

const dateOnlyFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' });

/** Formats a YYYY-MM-DD value without shifting it across time zones. */
export function formatDateOnly(value) {
  const date = parseDate(value);
  return date ? dateOnlyFormat.format(date) : null;
}

/** Formats one amount in its own currency. Returns null when there is no amount. */
export function formatAmount(amount, currency) {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) return null;
  if (currency) {
    try {
      return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(amount);
    } catch {
      // Not an ISO currency code; the Currency column still shows the raw value.
    }
  }
  return numberFormat.format(amount);
}

export function pluralize(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}

export const connectionStatus = {
  checking: { tone: 'neutral', label: 'Checking connection' },
  live: { tone: 'success', label: 'Live Odoo' },
  fixture: { tone: 'warning', label: 'Fixture mode' },
  backendDown: { tone: 'error', label: 'Backend unavailable' },
  odooDown: { tone: 'error', label: 'Odoo unavailable' },
  unverified: { tone: 'neutral', label: 'Not verified' },
};

export const sourceLabels = {
  live: 'Live',
  fixture: 'Fixture',
};

export const sourceDescriptions = {
  live: 'Live Odoo',
  fixture: 'Fixture (synthetic demo data)',
};
