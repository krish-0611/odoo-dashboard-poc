import { z } from 'zod';
import { assertAllowedQuery, usedOptionalFields } from './allowlist.js';
import { odooError } from './errors.js';
import { recordSchemas } from './schemas.js';

const TIMEOUT_MS = 10000;
// Kept below the browser client's 15-second limit.
const BUDGET_MS = 12000;
const MIN_RETRY_MS = 1000;

function codeForStatus(status) {
  if (status >= 300 && status < 400) return 'ODOO_REDIRECT';
  if (status === 401) return 'ODOO_AUTH_FAILED';
  if (status === 403) return 'ODOO_FORBIDDEN';
  if (status === 404) return 'ODOO_NOT_FOUND';
  if (status >= 500) return 'ODOO_UNAVAILABLE';
  return 'ODOO_REJECTED';
}

/**
 * Odoo reports an unknown field as a generic error. The body is inspected only
 * for the name of an optional field used by this query, and is then discarded.
 */
async function mentionsField(response, fields) {
  try {
    const body = await response.json();
    const message = typeof body?.message === 'string' ? body.message : '';
    return fields.some((field) => message.includes(field));
  } catch {
    return false;
  }
}

/** Low-level, read-only JSON-2 transport. The API key stays inside this closure. */
export function createJson2Client(
  { baseUrl, db, apiKey },
  { fetchImpl = (...args) => fetch(...args), timeoutMs = TIMEOUT_MS, budgetMs = BUDGET_MS } = {},
) {
  const headers = {
    Authorization: `bearer ${apiKey}`,
    'Content-Type': 'application/json; charset=utf-8',
    Accept: 'application/json',
    'User-Agent': 'freight-odoo-poc-gateway',
  };
  if (db) headers['X-Odoo-Database'] = db;

  async function send(url, body, model, optionalFields, limit, attemptMs) {
    const signal = AbortSignal.timeout(attemptMs);
    let response;
    try {
      response = await fetchImpl(url, {
        method: 'POST',
        headers,
        body,
        redirect: 'manual', // Never forward the key to another address.
        signal,
      });
    } catch {
      throw odooError(signal.aborted ? 'ODOO_TIMEOUT' : 'ODOO_NETWORK');
    }

    if (!response.ok) {
      const code =
        response.type === 'opaqueredirect' ? 'ODOO_REDIRECT' : codeForStatus(response.status);
      const mayBeField = ['ODOO_UNAVAILABLE', 'ODOO_REJECTED', 'ODOO_FORBIDDEN'].includes(code);
      if (optionalFields.length > 0 && mayBeField) {
        if (await mentionsField(response, optionalFields)) {
          throw odooError('ODOO_FIELD_UNSUPPORTED');
        }
        if (signal.aborted) throw odooError('ODOO_TIMEOUT');
      } else {
        await response.body?.cancel().catch(() => {});
      }
      throw odooError(code);
    }

    let payload;
    try {
      payload = await response.json();
    } catch {
      throw odooError(signal.aborted ? 'ODOO_TIMEOUT' : 'ODOO_INVALID_RESPONSE');
    }

    const parsed = z.array(recordSchemas[model]).max(limit).safeParse(payload);
    if (!parsed.success) throw odooError('ODOO_INVALID_RESPONSE');
    return parsed.data;
  }

  return {
    async call(model, method, query) {
      const spec = assertAllowedQuery(model, method, query);
      const { domain, fields, limit, offset, order } = query;
      const url = `${baseUrl}/json/2/${model}/${method}`;
      const body = JSON.stringify({ domain, fields, limit, offset, order });
      const optionalFields = usedOptionalFields(spec, query);
      const deadline = Date.now() + budgetMs;
      const attempt = (ms) => send(url, body, model, optionalFields, limit, ms);

      try {
        return await attempt(Math.min(timeoutMs, budgetMs));
      } catch (err) {
        // One retry, only for upstream server errors and only if time remains.
        const remaining = deadline - Date.now();
        if (err.code !== 'ODOO_UNAVAILABLE' || remaining < MIN_RETRY_MS) throw err;
        return attempt(Math.min(timeoutMs, remaining));
      }
    },
  };
}
