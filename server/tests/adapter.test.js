import { describe, expect, it, vi } from 'vitest';
import { createAdapter } from '../src/odoo/adapter.js';
import { createJson2Client } from '../src/odoo/json2.js';
import { hang, json, KEY, ODOO, partner, upstreamError } from './helpers.js';

const query = { domain: [], fields: ['id', 'name'], limit: 5, offset: 10, order: 'id asc' };
const client = (fetchImpl, config = ODOO) =>
  createJson2Client(config, { fetchImpl, timeoutMs: 20 });
const read = (fetchImpl, q = query) => client(fetchImpl).call('res.partner', 'search_read', q);

describe('JSON-2 client', () => {
  it('sends an authenticated read request and strips extra fields', async () => {
    const fetchImpl = vi.fn(async () => json([{ id: 7, name: partner.name, extra: 'x' }]));

    expect(await read(fetchImpl)).toEqual([{ id: 7, name: 'Test Partner' }]);
    const [url, options] = fetchImpl.mock.calls[0];
    expect(url).toBe('https://sandbox.example.test/json/2/res.partner/search_read');
    expect(options.method).toBe('POST');
    expect(options.redirect).toBe('manual');
    expect(options.headers.Authorization).toBe(`bearer ${KEY}`);
    expect(options.headers['X-Odoo-Database']).toBe('sandbox-db');
    expect(JSON.parse(options.body)).toEqual(query);
  });

  it('omits the database header when unset', async () => {
    const fetchImpl = vi.fn(async () => json([]));
    await client(fetchImpl, { ...ODOO, db: '' }).call('res.partner', 'search_read', query);
    expect(fetchImpl.mock.calls[0][1].headers).not.toHaveProperty('X-Odoo-Database');
  });

  it.each([
    ['res.users', 'search_read', query],
    ['account.move', 'search_read', query],
    ['constructor', 'search_read', query],
    ['res.partner', 'create', query],
    ['res.partner', 'write', query],
    ['res.partner', 'unlink', query],
    ['res.partner', 'search_read', { ...query, fields: ['id', 'vat'] }],
    ['res.partner', 'search_read', { ...query, fields: [] }],
    ['res.partner', 'search_read', { ...query, domain: [['user_id', '=', 1]] }],
    ['res.partner', 'search_read', { ...query, domain: [['name', '=', 'x']] }],
    ['res.partner', 'search_read', { ...query, limit: 500 }],
    ['res.partner', 'search_read', { ...query, offset: -1 }],
    ['res.partner', 'search_read', { ...query, order: 'vat' }],
  ])('blocks %s.%s outside the allowlist (%#)', async (model, method, q) => {
    const fetchImpl = vi.fn();
    await expect(client(fetchImpl).call(model, method, q)).rejects.toThrow(/allowlist/);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it.each([
    [401, 401, 'ODOO_AUTH_FAILED'],
    [403, 403, 'ODOO_FORBIDDEN'],
    [404, 503, 'ODOO_NOT_FOUND'],
    [302, 502, 'ODOO_REDIRECT'],
    [422, 502, 'ODOO_REJECTED'],
  ])('maps HTTP %i without retrying', async (upstream, status, code) => {
    const fetchImpl = vi.fn(async () => upstreamError(upstream));
    const err = await read(fetchImpl).catch((e) => e);
    expect(err).toMatchObject({ status, code });
    expect(err.message).not.toContain(KEY);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('retries a server error once', async () => {
    const fetchImpl = vi.fn(async () => upstreamError(500));
    await expect(read(fetchImpl)).rejects.toMatchObject({ status: 503, code: 'ODOO_UNAVAILABLE' });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('reports timeouts and network errors', async () => {
    await expect(read(vi.fn(hang))).rejects.toMatchObject({ status: 504, code: 'ODOO_TIMEOUT' });
    const broken = vi.fn(async () => {
      throw new TypeError(KEY);
    });
    await expect(read(broken)).rejects.toMatchObject({ status: 503, code: 'ODOO_NETWORK' });
  });

  it.each([
    ['non-JSON', () => new Response('<html></html>')],
    ['an object', () => json({ result: [] })],
    ['a missing id', () => json([{ name: 'x' }])],
    ['a bad relation', () => json([{ id: 1, country_id: 'nowhere' }])],
    ['too many records', () => json(Array.from({ length: 6 }, (_, i) => ({ id: i + 1 })))],
  ])('rejects %s', async (_label, make) => {
    await expect(read(vi.fn(async () => make()))).rejects.toMatchObject({
      status: 502,
      code: 'ODOO_INVALID_RESPONSE',
    });
  });
});

describe('createAdapter', () => {
  it('refuses live mode without configuration and unknown modes', () => {
    expect(() => createAdapter({ mode: 'live' })).toThrow();
    expect(() => createAdapter({ mode: 'other' })).toThrow();
  });

  it('does not expose the key on the adapter object', () => {
    const adapter = createAdapter({ mode: 'live', odoo: ODOO, fetchImpl: vi.fn() });
    expect(JSON.stringify(adapter)).not.toContain(KEY);
  });
});
