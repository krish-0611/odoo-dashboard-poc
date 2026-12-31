import { AppError } from '../utils/AppError.js';
import { MODELS } from './allowlist.js';
import { createFixtureAdapter } from './fixture.js';
import { createJson2Client } from './json2.js';

/**
 * An adapter hides where business data comes from. Services call
 * `searchRead(model, query)` and receive Odoo-shaped records in either mode.
 */

const MODEL_SPECIFIC = new Set(['ODOO_FORBIDDEN', 'ODOO_NOT_FOUND']);
const PROBE = { domain: [], fields: ['id'], limit: 1, offset: 0, order: 'id asc' };
const noCapabilities = () => ({ contacts: false, sales: false, finance: false });

const LIVE_MESSAGES = {
  not_checked: 'Backend is running in live mode. The Odoo connection has not been checked yet.',
  connected: 'Backend is running. The Odoo connection was verified by a successful read.',
  partial: 'Backend is running. Odoo is connected, but some data is unavailable.',
  unavailable: 'Backend is running, but Odoo is unavailable.',
};

function createLiveAdapter(config, options) {
  const client = createJson2Client(config, options);
  let state = 'not_checked';
  let lastSuccessAt = null;
  let capabilities = noCapabilities();
  const denied = new Set();
  let pendingCheck = null;
  let finance = false;
  let optionalOutage = false;

  function markUnavailable() {
    state = 'unavailable';
    capabilities = noCapabilities();
    denied.clear();
  }

  // Failures of optional models leave the core connection state alone, except for
  // rejected credentials, which affect every model.
  async function searchReadOptional(model, query) {
    try {
      const records = await client.call(model, 'search_read', query);
      finance = true;
      // Any successful read proves the connection, for example after a restart.
      if (state === 'not_checked' || optionalOutage) {
        state = 'connected';
        lastSuccessAt = new Date().toISOString();
        optionalOutage = false;
      }
      return records;
    } catch (err) {
      finance = false;
      if (err instanceof AppError && err.code === 'ODOO_AUTH_FAILED') {
        optionalOutage ||= state !== 'unavailable';
        markUnavailable();
      }
      throw err;
    }
  }

  async function searchRead(model, query) {
    if (Object.hasOwn(MODELS, model) && MODELS[model].optional) {
      return searchReadOptional(model, query);
    }
    try {
      const records = await client.call(model, 'search_read', query);
      const { capability } = MODELS[model];
      state = 'connected';
      optionalOutage = false;
      lastSuccessAt = new Date().toISOString();
      capabilities[capability] = true;
      denied.delete(capability);
      return records;
    } catch (err) {
      if (err instanceof AppError && err.code !== 'ODOO_FIELD_UNSUPPORTED') {
        optionalOutage = false;
        if (MODEL_SPECIFIC.has(err.code)) {
          const { capability } = MODELS[model];
          capabilities[capability] = false;
          denied.add(capability);
          if (!capabilities.contacts && !capabilities.sales) state = 'unavailable';
        } else {
          markUnavailable();
        }
      }
      throw err;
    }
  }

  async function probeModels() {
    for (const model of Object.keys(MODELS)) {
      if (MODELS[model].optional) continue;
      try {
        await searchRead(model, PROBE);
      } catch (err) {
        if (!MODEL_SPECIFIC.has(err.code)) break;
      }
    }
  }

  return {
    source: 'live',
    searchRead,
    async checkHealth({ check = false } = {}) {
      if (check) {
        // Concurrent checks share one probe.
        pendingCheck ??= probeModels().finally(() => {
          pendingCheck = null;
        });
        await pendingCheck;
      }
      const partial = state === 'connected' && denied.size > 0;
      return {
        source: 'live',
        capabilities: { ...capabilities, finance },
        odoo: { state, lastSuccessAt },
        message: LIVE_MESSAGES[partial ? 'partial' : state],
      };
    },
  };
}

// Used only when an app is built without a mode. The server entry point always passes one.
function createUnconfiguredAdapter() {
  return {
    source: 'unconfigured',
    async searchRead() {
      throw new AppError(503, 'CONFIG_MISSING', 'No data source is configured on the server.');
    },
    async checkHealth() {
      return {
        source: 'unconfigured',
        capabilities: noCapabilities(),
        odoo: { state: 'not_checked', lastSuccessAt: null },
        message: 'Backend is running. Odoo is not configured.',
      };
    },
  };
}

export function createAdapter({ mode, odoo, ...options } = {}) {
  if (mode === 'fixture') return createFixtureAdapter();
  if (mode === 'live') {
    if (!odoo) throw new Error('Live mode requires Odoo configuration.');
    return createLiveAdapter(odoo, options);
  }
  if (mode === undefined) return createUnconfiguredAdapter();
  throw new Error('Unknown data mode.');
}
