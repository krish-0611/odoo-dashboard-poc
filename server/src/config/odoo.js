import { z } from 'zod';

// Validated separately so fixture mode can start without Odoo settings.

const PLACEHOLDER_HOST = 'your-authorized-demo.odoo.com';
const PLACEHOLDER_DB = 'your-demo-database';
// Printable ASCII only, so values are always valid in HTTP headers.
const HEADER_SAFE = /^[\x21-\x7e]+$/;

const trimmed = (schema) => z.preprocess((value) => (value ?? '').trim(), schema);

function toOrigin(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  const isBareOrigin =
    url.protocol === 'https:' &&
    !url.username &&
    !url.password &&
    url.pathname === '/' &&
    !url.search &&
    !url.hash &&
    url.hostname !== PLACEHOLDER_HOST;
  return isBareOrigin ? url.origin : null;
}

// Messages are fixed text and never repeat the supplied values.
const odooSchema = z.object({
  ODOO_BASE_URL: trimmed(
    z
      .string()
      .refine((value) => toOrigin(value) !== null, {
        message: 'must be your HTTPS Odoo address without a path, query, or login details',
      })
      .transform(toOrigin),
  ),
  ODOO_DB: trimmed(
    z
      .string()
      .refine((value) => value === '' || (HEADER_SAFE.test(value) && value !== PLACEHOLDER_DB), {
        message: 'must be your database name, or empty if not needed',
      }),
  ),
  ODOO_API_MODE: trimmed(
    z.string().refine((value) => value === 'json2', {
      message: 'must be set to json2 (the only supported API mode)',
    }),
  ),
  ODOO_API_KEY: trimmed(
    z.string().refine((value) => HEADER_SAFE.test(value), {
      message: 'is required and must not contain spaces',
    }),
  ),
});

export function parseOdooEnv(source) {
  const result = odooSchema.safeParse(source);
  if (!result.success) {
    return {
      ok: false,
      issues: result.error.issues.map((issue) => `${issue.path.join('.')} ${issue.message}`),
    };
  }
  const env = result.data;
  return {
    ok: true,
    config: { baseUrl: env.ODOO_BASE_URL, db: env.ODOO_DB, apiKey: env.ODOO_API_KEY },
  };
}
