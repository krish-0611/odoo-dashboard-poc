import { parseOdooEnv } from '../config/odoo.js';

// Fixed, read-only probes. Only `id` is requested, and only the count is kept.
const MODELS = ['res.partner', 'sale.order'];
const PROBE_BODY = JSON.stringify({ domain: [], fields: ['id'], limit: 1 });
const TIMEOUT_MS = 10000;
const MAX_ATTEMPTS = 2;

const ERRORS = {
  ODOO_AUTH_FAILED: 'Odoo rejected the API key, or the plan does not allow API access.',
  ODOO_FORBIDDEN: 'Access denied. Check the user permissions and API plan.',
  ODOO_NOT_FOUND: 'Endpoint or model not found. Check the Odoo version and installed apps.',
  ODOO_REDIRECT: 'Odoo redirected the request. Check ODOO_BASE_URL.',
  ODOO_REJECTED: 'Odoo rejected the request. Check ODOO_DB and the instance settings.',
  ODOO_UNAVAILABLE: 'Odoo returned a server error. Try again later.',
  ODOO_TIMEOUT: 'Odoo did not respond in time.',
  ODOO_NETWORK: 'Could not connect to Odoo. Check ODOO_BASE_URL and the network.',
  ODOO_INVALID_RESPONSE: 'Odoo returned an unexpected response.',
};

// These failures are specific to one model, so the next model is still checked.
const MODEL_SPECIFIC = new Set(['ODOO_FORBIDDEN', 'ODOO_NOT_FOUND']);
const RETRYABLE = new Set(['ODOO_TIMEOUT', 'ODOO_UNAVAILABLE']);

function failure(model, code, httpStatus) {
  return {
    model,
    ok: false,
    error: { code, message: ERRORS[code], ...(httpStatus ? { httpStatus } : {}) },
  };
}

function codeForStatus(status) {
  if (status >= 300 && status < 400) return 'ODOO_REDIRECT';
  if (status === 401) return 'ODOO_AUTH_FAILED';
  if (status === 403) return 'ODOO_FORBIDDEN';
  if (status === 404) return 'ODOO_NOT_FOUND';
  if (status >= 500) return 'ODOO_UNAVAILABLE';
  return 'ODOO_REJECTED';
}

async function probeOnce(model, config, fetchImpl, timeoutMs) {
  const headers = {
    Authorization: `bearer ${config.apiKey}`,
    'Content-Type': 'application/json; charset=utf-8',
    Accept: 'application/json',
    'User-Agent': 'freight-odoo-poc-connectivity-check',
  };
  if (config.db) headers['X-Odoo-Database'] = config.db;

  const signal = AbortSignal.timeout(timeoutMs);
  let response;
  try {
    response = await fetchImpl(`${config.baseUrl}/json/2/${model}/search_read`, {
      method: 'POST',
      headers,
      body: PROBE_BODY,
      redirect: 'manual', // Never forward the key to another address.
      signal,
    });
  } catch {
    return failure(model, signal.aborted ? 'ODOO_TIMEOUT' : 'ODOO_NETWORK');
  }

  if (!response.ok) {
    // Upstream error bodies are discarded unread.
    await response.body?.cancel().catch(() => {});
    const code =
      response.type === 'opaqueredirect' ? 'ODOO_REDIRECT' : codeForStatus(response.status);
    return failure(model, code, response.status);
  }

  let records;
  try {
    records = await response.json();
  } catch {
    return failure(model, signal.aborted ? 'ODOO_TIMEOUT' : 'ODOO_INVALID_RESPONSE');
  }

  const valid =
    Array.isArray(records) && records.length <= 1 && records.every((r) => Number.isInteger(r?.id));
  return valid
    ? { model, ok: true, count: records.length }
    : failure(model, 'ODOO_INVALID_RESPONSE');
}

async function probe(model, config, fetchImpl, timeoutMs) {
  let result;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    result = await probeOnce(model, config, fetchImpl, timeoutMs);
    if (result.ok || !RETRYABLE.has(result.error.code)) break;
  }
  return result;
}

/** Returns a sanitized report. Never throws and never includes secrets or record data. */
export async function runConnectivityCheck(
  env,
  { fetchImpl = fetch, timeoutMs = TIMEOUT_MS } = {},
) {
  const parsed = parseOdooEnv(env);
  if (!parsed.ok) {
    return {
      ok: false,
      error: {
        code: 'CONFIG_INVALID',
        message: 'Invalid Odoo configuration.',
        issues: parsed.issues,
      },
      results: [],
    };
  }

  const results = [];
  for (const model of MODELS) {
    const result = await probe(model, parsed.config, fetchImpl, timeoutMs);
    results.push(result);
    if (!result.ok && !MODEL_SPECIFIC.has(result.error.code)) break;
  }

  return { ok: results.every((result) => result.ok), results };
}

export function formatReport(report) {
  const lines = [`Odoo connectivity check: ${report.ok ? 'SUCCESS' : 'FAILED'}`];

  if (report.error) {
    lines.push(`${report.error.code}: ${report.error.message}`, ...report.error.issues);
  }

  for (const result of report.results) {
    if (result.ok) {
      lines.push(`${result.model}: success, count=${result.count}`);
    } else {
      const { code, message, httpStatus } = result.error;
      lines.push(
        `${result.model}: ${code}${httpStatus ? ` (HTTP ${httpStatus})` : ''}: ${message}`,
      );
    }
  }

  return lines.join('\n');
}
