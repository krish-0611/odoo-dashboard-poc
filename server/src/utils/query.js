import { z } from 'zod';
import { INVOICE_STATES, MAX_PAGE, MAX_PAGE_SIZE, ORDER_STATES } from '../odoo/allowlist.js';
import { AppError } from './AppError.js';

const positiveInt = (max, fallback) =>
  z
    .string()
    .regex(/^[1-9]\d{0,5}$/)
    .transform(Number)
    .pipe(z.number().max(max))
    .default(fallback);

// The contract allows an empty value, such as `status=`, to mean "not set".
const choice = (values, fallback) =>
  z.preprocess((value) => (value === '' ? undefined : value), z.enum(values).default(fallback));

const listing = {
  page: positiveInt(MAX_PAGE, 1),
  limit: positiveInt(MAX_PAGE_SIZE, 20),
  q: z
    .string()
    .trim()
    .max(100)
    .refine((value) => !value.includes('\0'))
    .default(''),
};

const rules = {
  page: `page must be a whole number from 1 to ${MAX_PAGE}`,
  limit: `limit must be a whole number from 1 to ${MAX_PAGE_SIZE}`,
  q: 'q must be a single text value of at most 100 characters',
  status: `status must be one of ${ORDER_STATES.join(', ')}`,
  scope: 'scope must be contacts or customers',
  check: 'check must be true or false',
};

export const customerQuery = z.strictObject({
  ...listing,
  scope: choice(['contacts', 'customers'], 'contacts'),
});

export const orderQuery = z.strictObject({
  ...listing,
  status: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.enum(ORDER_STATES).optional(),
  ),
});

export const invoiceQuery = z.strictObject({
  ...listing,
  status: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.enum(INVOICE_STATES).optional(),
  ),
});

const invoiceRules = { ...rules, status: `status must be one of ${INVOICE_STATES.join(', ')}` };

export const healthQuery = z.strictObject({
  check: choice(['true', 'false'], 'false').transform((v) => v === 'true'),
});

/** Validates query parameters. Messages are fixed and never echo the input. */
export function parseQuery(schema, query) {
  const result = schema.safeParse(query);
  if (result.success) return result.data;

  const allowed = Object.keys(schema.shape).join(', ');
  const messages = schema === invoiceQuery ? invoiceRules : rules;
  const problems = new Set(
    result.error.issues.map(
      ({ path }) => messages[path[0]] ?? `Unsupported parameter. Allowed parameters: ${allowed}`,
    ),
  );
  throw new AppError(400, 'INVALID_QUERY', `${[...problems].join('. ')}.`);
}
