import { readFileSync } from 'node:fs';
import dotenv from 'dotenv';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatReport, runConnectivityCheck } from '../src/odoo/connectivityCheck.js';

const KEY = 'fake-test-key-123';
const env = {
  ODOO_BASE_URL: 'https://sandbox.example.test',
  ODOO_DB: 'sandbox-db',
  ODOO_API_MODE: 'json2',
  ODOO_API_KEY: KEY,
};

const json = (body, status = 200) => new Response(JSON.stringify(body), { status });
const record = () => json([{ id: 987654, name: 'Private Record' }]);
const upstreamError = (status) => json({ message: `leak ${KEY}`, debug: 'trace' }, status);
const hang = (_url, { signal }) =>
  new Promise((_resolve, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason));
  });

const run = (fetchImpl, overrides = {}, options = {}) =>
  runConnectivityCheck({ ...env, ...overrides }, { fetchImpl, ...options });

function expectSanitized(report) {
  const output = JSON.stringify(report) + formatReport(report);
  for (const secret of [KEY, '987654', 'Private Record', 'leak', 'trace']) {
    expect(output).not.toContain(secret);
  }
}

beforeEach(() => {
  // Guard against any accidental real network call.
  vi.stubGlobal(
    'fetch',
    vi.fn(() => {
      throw new Error('Real network access is disabled in tests');
    }),
  );
});

afterEach(() => {
  expect(globalThis.fetch).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
});

describe('Odoo connectivity check', () => {
  it('sends one read-only JSON-2 request per model and reports counts only', async () => {
    const fetchImpl = vi.fn(async () => record());
    const report = await run(fetchImpl);

    expect(report).toEqual({
      ok: true,
      results: [
        { model: 'res.partner', ok: true, count: 1 },
        { model: 'sale.order', ok: true, count: 1 },
      ],
    });
    expect(fetchImpl.mock.calls.map(([url]) => url)).toEqual([
      'https://sandbox.example.test/json/2/res.partner/search_read',
      'https://sandbox.example.test/json/2/sale.order/search_read',
    ]);
    const options = fetchImpl.mock.calls[0][1];
    expect(options.method).toBe('POST');
    expect(options.redirect).toBe('manual');
    expect(options.headers.Authorization).toBe(`bearer ${KEY}`);
    expect(options.headers['X-Odoo-Database']).toBe('sandbox-db');
    expect(JSON.parse(options.body)).toEqual({ domain: [], fields: ['id'], limit: 1 });
    expect(formatReport(report)).toContain('res.partner: success, count=1');
    expectSanitized(report);
  });

  it('reports a zero count and omits the database header when unset', async () => {
    const fetchImpl = vi.fn(async () => json([]));
    const report = await run(fetchImpl, { ODOO_DB: '' });

    expect(report.ok).toBe(true);
    expect(report.results[0].count).toBe(0);
    expect(fetchImpl.mock.calls[0][1].headers).not.toHaveProperty('X-Odoo-Database');
  });

  it.each([
    [302, 'ODOO_REDIRECT'],
    [400, 'ODOO_REJECTED'],
    [401, 'ODOO_AUTH_FAILED'],
    [422, 'ODOO_REJECTED'],
  ])('stops without retrying on HTTP %i', async (status, code) => {
    const fetchImpl = vi.fn(async () => upstreamError(status));
    const report = await run(fetchImpl);

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(report.ok).toBe(false);
    expect(report.results[0].error).toMatchObject({ code, httpStatus: status });
    expectSanitized(report);
  });

  it.each([
    [403, 'ODOO_FORBIDDEN'],
    [404, 'ODOO_NOT_FOUND'],
  ])('keeps checking other models after HTTP %i', async (status, code) => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(upstreamError(status))
      .mockResolvedValueOnce(record());
    const report = await run(fetchImpl);

    expect(report.ok).toBe(false);
    expect(report.results[0].error.code).toBe(code);
    expect(report.results[1]).toEqual({ model: 'sale.order', ok: true, count: 1 });
    expectSanitized(report);
  });

  it('retries a server error once', async () => {
    const fetchImpl = vi.fn(async () => upstreamError(503));
    const report = await run(fetchImpl);

    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(report.results[0].error.code).toBe('ODOO_UNAVAILABLE');
    expectSanitized(report);
  });

  it('recovers when the retry succeeds', async () => {
    const fetchImpl = vi.fn(async () => record()).mockResolvedValueOnce(upstreamError(502));
    expect((await run(fetchImpl)).ok).toBe(true);
  });

  it('retries a timeout once and then reports it', async () => {
    const fetchImpl = vi.fn(hang);
    const report = await run(fetchImpl, {}, { timeoutMs: 10 });

    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(report.results[0].error.code).toBe('ODOO_TIMEOUT');
  });

  it('hides network error details', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError(`leak ${KEY}`);
    });
    const report = await run(fetchImpl);

    expect(report.results[0].error.code).toBe('ODOO_NETWORK');
    expectSanitized(report);
  });

  it.each([
    ['non-JSON', () => new Response(`<html>leak ${KEY}</html>`)],
    ['an object', () => json({ leak: KEY })],
    ['a record without id', () => json([{ name: 'Private Record' }])],
    ['too many records', () => json([{ id: 1 }, { id: 2 }])],
  ])('rejects %s as a response', async (_label, makeResponse) => {
    const report = await run(vi.fn(async () => makeResponse()));

    expect(report.results[0].error.code).toBe('ODOO_INVALID_RESPONSE');
    expectSanitized(report);
  });
});

describe('Odoo configuration', () => {
  it.each([
    ['ODOO_API_KEY', ''],
    ['ODOO_API_KEY', `${KEY} leak`],
    ['ODOO_API_MODE', 'xmlrpc'],
    ['ODOO_API_MODE', undefined],
    ['ODOO_DB', 'your-demo-database'],
    ['ODOO_BASE_URL', ''],
    ['ODOO_BASE_URL', 'http://sandbox.example.test'],
    ['ODOO_BASE_URL', 'https://sandbox.example.test/odoo'],
    ['ODOO_BASE_URL', 'https://sandbox.example.test/?a=1'],
    ['ODOO_BASE_URL', `https://user:${KEY}@sandbox.example.test`],
  ])('rejects invalid %s before any request', async (name, value) => {
    const fetchImpl = vi.fn();
    const report = await run(fetchImpl, { [name]: value });

    expect(fetchImpl).not.toHaveBeenCalled();
    expect(report.error.code).toBe('CONFIG_INVALID');
    expect(report.error.issues).toHaveLength(1);
    expect(report.error.issues[0]).toContain(name);
    expectSanitized(report);
  });

  it('rejects the placeholders in .env.example', async () => {
    const example = dotenv.parse(readFileSync(new URL('../.env.example', import.meta.url)));
    const fetchImpl = vi.fn();
    const report = await runConnectivityCheck(example, { fetchImpl });

    expect(Object.keys(example)).toEqual(expect.arrayContaining(Object.keys(env)));
    expect(example.ODOO_API_KEY).toBe('');
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(report.error.issues).toHaveLength(3);
  });
});
