import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { dataModeFromArgs, parseEnv } from '../src/config/env.js';
import { json, KEY, liveApp, upstreamError } from './helpers.js';

const none = { contacts: false, sales: false, finance: false };
const health = async (app, query = '') => (await request(app).get(`/api/health${query}`)).body.data;

describe('GET /api/health', () => {
  it('reports a running backend with Odoo unconfigured', async () => {
    const res = await request(createApp()).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.body).toEqual({
      data: {
        status: 'ok',
        source: 'unconfigured',
        checkedAt: expect.any(String),
        capabilities: none,
        odoo: { state: 'not_checked', lastSuccessAt: null },
        message: 'Backend is running. Odoo is not configured.',
      },
    });
    expect(new Date(res.body.data.checkedAt).toISOString()).toBe(res.body.data.checkedAt);
  });

  it('only exposes documented fields from the adapter', async () => {
    const adapter = {
      checkHealth: async () => ({
        source: 'fixture',
        capabilities: { contacts: true, sales: true, finance: false, extra: true },
        odoo: { state: 'fixture', lastSuccessAt: null, apiKey: KEY },
        message: 'Fixture mode.',
        internal: 'hidden',
      }),
    };

    const data = await health(createApp({ adapter }));

    expect(data.source).toBe('fixture');
    expect(data).not.toHaveProperty('internal');
    expect(data.odoo).toEqual({ state: 'fixture', lastSuccessAt: null });
    expect(data.capabilities).toEqual({ contacts: true, sales: true, finance: false });
  });

  it('does not claim a connection before any read', async () => {
    const fetchImpl = vi.fn();
    expect(await health(liveApp(fetchImpl))).toMatchObject({
      status: 'ok',
      source: 'live',
      capabilities: none,
      odoo: { state: 'not_checked', lastSuccessAt: null },
    });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('remembers observed reads and keeps the last success after a failure', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(json([]))
      .mockResolvedValueOnce(upstreamError(401));
    const app = liveApp(fetchImpl);

    await request(app).get('/api/orders');
    const ok = await health(app);
    expect(ok.odoo.state).toBe('connected');
    expect(ok.capabilities).toEqual({ ...none, sales: true });

    await request(app).get('/api/orders');
    const failed = await health(app);
    expect(failed.odoo).toEqual({ state: 'unavailable', lastSuccessAt: ok.odoo.lastSuccessAt });
    expect(failed.capabilities).toEqual(none);
  });

  it('probes both models on request and tolerates one denied model', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(upstreamError(403))
      .mockResolvedValueOnce(json([]));
    const data = await health(liveApp(fetchImpl), '?check=true');

    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(data.odoo.state).toBe('connected');
    expect(data.capabilities).toEqual({ ...none, sales: true });
  });

  it('stops probing after an authentication failure', async () => {
    const fetchImpl = vi.fn(async () => upstreamError(401));
    const data = await health(liveApp(fetchImpl), '?check=true');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(data.odoo.state).toBe('unavailable');
  });
});

describe('server configuration', () => {
  const live = {
    DATA_MODE: 'live',
    ODOO_BASE_URL: 'https://sandbox.example.test',
    ODOO_DB: 'sandbox-db',
    ODOO_API_MODE: 'json2',
    ODOO_API_KEY: KEY,
  };

  it('uses local defaults and needs no Odoo settings in fixture mode', () => {
    expect(parseEnv({ DATA_MODE: 'fixture' })).toEqual({
      NODE_ENV: 'development',
      HOST: '127.0.0.1',
      PORT: 3001,
      DATA_MODE: 'fixture',
    });
    expect(parseEnv({ ...live, DATA_MODE: 'fixture', ODOO_API_MODE: 'x' })).not.toHaveProperty(
      'odoo',
    );
  });

  it('requires an explicit data mode', () => {
    expect(() => parseEnv({})).toThrow(/DATA_MODE/);
    expect(() => parseEnv({ DATA_MODE: 'auto' })).toThrow(/DATA_MODE/);
  });

  it('loads Odoo settings in live mode', () => {
    expect(parseEnv(live).odoo).toEqual({
      baseUrl: live.ODOO_BASE_URL,
      db: 'sandbox-db',
      apiKey: KEY,
    });
  });

  it.each([
    [{ ODOO_API_KEY: '' }, /ODOO_API_KEY/],
    [{ ODOO_BASE_URL: 'http://sandbox.example.test' }, /ODOO_BASE_URL/],
    [{ ODOO_API_MODE: 'xmlrpc' }, /only supported API mode/],
  ])('rejects invalid live configuration %#', (override, pattern) => {
    const message = (() => {
      try {
        parseEnv({ ...live, ...override });
      } catch (err) {
        return err.message;
      }
    })();
    expect(message).toMatch(pattern);
    expect(message).not.toMatch(/test-secret|sandbox|xmlrpc/);
  });

  it('rejects an invalid port and a non-local host', () => {
    expect(() => parseEnv({ DATA_MODE: 'fixture', PORT: 'abc' })).toThrow(/PORT/);
    expect(() => parseEnv({ DATA_MODE: 'fixture', HOST: '0.0.0.0' })).toThrow(/HOST/);
  });

  it('reads a per-run mode argument', () => {
    expect(dataModeFromArgs(['--data-mode=live'])).toBe('live');
    expect(dataModeFromArgs([])).toBeUndefined();
  });
});
