import { once } from 'node:events';
import { z } from 'zod';
import { createApp } from '../app.js';

const LIMIT = 3;
const nullable = z.string().nullable();

const meta = {
  source: z.literal('live'),
  fetchedAt: z.iso.datetime(),
  page: z.literal(1),
  limit: z.literal(LIMIT),
  offset: z.literal(0),
  hasMore: z.boolean(),
};

const CHECKS = [
  {
    path: '/api/customers',
    schema: z.strictObject({
      data: z
        .array(
          z.strictObject({
            id: z.number().int(),
            name: z.string(),
            email: nullable,
            phone: nullable,
            country: nullable,
          }),
        )
        .max(LIMIT),
      meta: z.strictObject({ ...meta, recordType: z.literal('contacts') }),
    }),
  },
  {
    path: '/api/orders',
    schema: z.strictObject({
      data: z
        .array(
          z.strictObject({
            id: z.number().int(),
            reference: z.string(),
            customerId: z.number().int().nullable(),
            customerName: nullable,
            date: z.iso.datetime().nullable(),
            state: z.string(),
            statusLabel: z.string(),
            total: z.number().nullable(),
            currency: nullable,
          }),
        )
        .max(LIMIT),
      meta: z.strictObject(meta),
    }),
  },
];

const CONTINUE_AFTER = new Set(['ODOO_FORBIDDEN', 'ODOO_NOT_FOUND', 'ODOO_INVALID_RESPONSE']);

/** Counts populated fields per name, without revealing any value. */
function populated(records) {
  const counts = {};
  for (const record of records) {
    for (const [field, value] of Object.entries(record)) {
      counts[field] = (counts[field] ?? 0) + (value === null ? 0 : 1);
    }
  }
  return Object.entries(counts)
    .map(([field, count]) => `${field}=${count}`)
    .join(' ');
}

/** Calls each list endpoint once through a temporary local server. Returns sanitized lines. */
export async function verifyLive(adapter, { apiKey, baseUrl, db }) {
  const server = createApp({ adapter }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}`;
  const lines = [];
  let ok = true;
  let leaked = false;

  try {
    for (const { path, schema } of CHECKS) {
      const res = await fetch(`${origin}${path}?limit=${LIMIT}`);
      const text = await res.text();
      const headers = [...res.headers.values()].join('\n');
      const whole = `${headers}\n${text}`;
      // The database name is checked outside record data, where it could occur by chance.
      if ([apiKey, new URL(baseUrl).host].some((v) => whole.includes(v))) leaked = true;

      const body = JSON.parse(text);
      const outside = JSON.stringify(body.error ?? body.meta ?? {});
      if (db && outside.includes(`"${db}"`)) leaked = true;

      if (!res.ok) {
        ok = false;
        const code = /^[A-Z_]+$/.test(body.error?.code) ? body.error.code : 'UNKNOWN';
        lines.push(`${path}: FAILED HTTP ${res.status} ${code}`);
        if (CONTINUE_AFTER.has(code)) continue;
        break;
      }

      const parsed = schema.safeParse(body);
      if (!parsed.success) {
        ok = false;
        lines.push(`${path}: FAILED HTTP ${res.status}, unexpected response shape`);
        continue;
      }
      const { data, meta: info } = parsed.data;
      lines.push(
        `${path}: OK HTTP ${res.status}, count=${data.length}, source=${info.source}, hasMore=${info.hasMore}, shape=valid`,
      );
      if (data.length > 0) lines.push(`  populated fields: ${populated(data)}`);
    }
  } finally {
    server.closeAllConnections();
    server.close();
  }

  lines.push(`Credential exposure check: ${leaked ? 'FAILED' : 'passed'}`);
  ok &&= !leaked;
  return { ok, report: [`Live verification: ${ok ? 'SUCCESS' : 'FAILED'}`, ...lines].join('\n') };
}
