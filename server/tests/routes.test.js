import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import {
  fixtureApp,
  hang,
  json,
  KEY,
  liveApp,
  partner,
  saleOrder,
  sentBody,
  upstreamError,
} from './helpers.js';

afterEach(() => vi.restoreAllMocks());

const get = (app, path) => request(app).get(path);

describe('live routes', () => {
  it('returns normalized contacts with metadata', async () => {
    const fetchImpl = vi.fn(async () => json([partner, { ...partner, id: 8 }]));
    const res = await get(liveApp(fetchImpl), '/api/customers?page=2&limit=1&q=%20a_b%20');

    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.body).toEqual({
      data: [
        {
          id: 7,
          name: 'Test Partner',
          email: 'partner@example.com',
          phone: '555 0100',
          country: 'United States',
        },
      ],
      meta: {
        source: 'live',
        fetchedAt: expect.any(String),
        page: 2,
        limit: 1,
        offset: 1,
        hasMore: true,
        recordType: 'contacts',
      },
    });
    expect(sentBody(fetchImpl)).toEqual({
      domain: ['|', ['name', 'ilike', 'a\\_b'], ['email', 'ilike', 'a\\_b']],
      fields: ['id', 'name', 'email', 'phone', 'country_id'],
      limit: 2,
      offset: 1,
      order: 'name asc, id asc',
    });
  });

  it('filters customers by customer_rank on request', async () => {
    const fetchImpl = vi.fn(async () => json([{ ...partner, customer_rank: 1 }]));
    const res = await get(liveApp(fetchImpl), '/api/customers?scope=customers');

    expect(res.body.meta.recordType).toBe('customers');
    expect(sentBody(fetchImpl).domain).toEqual([['customer_rank', '>', 0]]);
    expect(sentBody(fetchImpl).fields).toContain('customer_rank');
  });

  it('explains an unsupported customer filter and keeps contacts working', async () => {
    const fetchImpl = vi.fn(async (_url, { body }) =>
      body.includes('customer_rank')
        ? upstreamError(500, 'Invalid field customer_rank')
        : json([partner]),
    );
    const app = liveApp(fetchImpl);

    const filtered = await get(app, '/api/customers?scope=customers');
    expect(filtered.status).toBe(503);
    expect(filtered.body.error.code).toBe('CUSTOMER_FILTER_UNAVAILABLE');
    expect(filtered.text).not.toContain(KEY);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect((await get(app, '/api/customers')).status).toBe(200);
  });

  it('returns normalized orders with status and search filters', async () => {
    const fetchImpl = vi.fn(async () => json([saleOrder]));
    const res = await get(liveApp(fetchImpl), '/api/orders?status=sale&q=S000');

    expect(res.status).toBe(200);
    expect(res.body.data[0]).toMatchObject({ reference: 'S00003', statusLabel: 'Sales order' });
    expect(res.body.meta).toEqual({
      source: 'live',
      fetchedAt: expect.any(String),
      page: 1,
      limit: 20,
      offset: 0,
      hasMore: false,
    });
    expect(sentBody(fetchImpl)).toMatchObject({
      domain: [
        ['state', '=', 'sale'],
        '|',
        ['name', 'ilike', 'S000'],
        ['partner_id', 'ilike', 'S000'],
      ],
      order: 'date_order desc, id desc',
    });
  });

  it('treats an empty order list as success', async () => {
    const res = await get(liveApp(vi.fn(async () => json([]))), '/api/orders?q=&status=');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      data: [],
      meta: {
        source: 'live',
        fetchedAt: expect.any(String),
        page: 1,
        limit: 20,
        offset: 0,
        hasMore: false,
      },
    });
  });

  it('treats an empty customer list as success', async () => {
    const app = liveApp(vi.fn(async () => json([])));
    const res = await get(app, '/api/customers');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      data: [],
      meta: { source: 'live', hasMore: false, recordType: 'contacts' },
    });
    expect((await get(app, '/api/health')).body.data.odoo.state).toBe('connected');
  });

  it('accepts explicit nulls from Odoo', async () => {
    const nulls = {
      id: 5,
      name: null,
      partner_id: null,
      date_order: null,
      state: null,
      amount_total: null,
      currency_id: null,
    };
    const res = await get(liveApp(vi.fn(async () => json([nulls]))), '/api/orders');
    expect(res.body.data).toEqual([
      {
        id: 5,
        reference: '(No reference)',
        customerId: null,
        customerName: null,
        date: null,
        state: 'unknown',
        statusLabel: 'unknown',
        total: null,
        currency: null,
      },
    ]);
  });

  it('keeps contacts available when the sales model is missing', async () => {
    const fetchImpl = vi.fn(async (url) =>
      url.includes('sale.order') ? upstreamError(404) : json([partner]),
    );
    const app = liveApp(fetchImpl);
    await get(app, '/api/customers');

    const res = await get(app, '/api/orders');
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('ODOO_NOT_FOUND');
    expect((await get(app, '/api/customers')).status).toBe(200);
    expect((await get(app, '/api/health')).body.data).toMatchObject({
      capabilities: { contacts: true, sales: false },
      odoo: { state: 'connected' },
    });
  });

  it.each([
    [async () => upstreamError(401), 401, 'ODOO_AUTH_FAILED'],
    [async () => upstreamError(403), 403, 'ODOO_FORBIDDEN'],
    [async () => upstreamError(500), 503, 'ODOO_UNAVAILABLE'],
    [hang, 504, 'ODOO_TIMEOUT'],
    [async () => new Response(KEY), 502, 'ODOO_INVALID_RESPONSE'],
  ])('returns a safe error without fixture fallback (%#)', async (impl, status, code) => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const app = liveApp(vi.fn(impl), { timeoutMs: 20 });

    for (const path of ['/api/customers', '/api/orders']) {
      const res = await get(app, path);
      expect(res.status).toBe(status);
      expect(res.body).toEqual({ error: { code, message: expect.any(String) } });
      expect(res.text).not.toMatch(/test-secret|sandbox|Traceback|leak/);
    }
    const health = await get(app, '/api/health');
    expect(health.body.data).toMatchObject({ source: 'live', odoo: { state: 'unavailable' } });
    expect(log).not.toHaveBeenCalled();
  });
});

describe('query validation', () => {
  it.each([
    '/api/customers?page=0',
    '/api/customers?page=-1',
    '/api/customers?page=1.5',
    '/api/customers?page=101',
    '/api/customers?limit=0',
    '/api/customers?limit=51',
    '/api/customers?limit=abc',
    '/api/customers?limit=1&limit=2',
    '/api/customers?scope=everyone',
    `/api/customers?q=${'a'.repeat(101)}`,
    '/api/orders?status=shipped',
    '/api/orders?domain=[]',
    '/api/orders?model=res.users',
    '/api/health?check=maybe',
  ])('rejects %s', async (path) => {
    const fetchImpl = vi.fn();
    const res = await get(liveApp(fetchImpl), path);
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: { code: 'INVALID_QUERY', message: expect.any(String) } });
    expect(res.text).not.toMatch(/res\.users|shipped/);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('accepts the maximum page and limit', async () => {
    const res = await get(liveApp(vi.fn(async () => json([]))), '/api/orders?page=100&limit=50');
    expect(res.body.meta.offset).toBe(4950);
  });

  it('exposes no write routes', async () => {
    const app = fixtureApp();
    expect((await request(app).post('/api/orders')).status).toBe(404);
    expect((await request(app).delete('/api/customers')).status).toBe(404);
    expect((await request(app).post('/api/invoices')).status).toBe(404);
  });

  it('reports missing configuration for an app without a data source', async () => {
    const res = await get(createApp(), '/api/orders');
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('CONFIG_MISSING');
  });
});

describe('fixture routes', () => {
  it('serves labeled synthetic data without contacting Odoo', async () => {
    const globalFetch = vi.spyOn(globalThis, 'fetch');
    const fetchImpl = vi.fn();
    const app = fixtureApp({ fetchImpl });

    const customers = await get(app, '/api/customers?limit=4');
    const orders = await get(app, '/api/orders');
    const health = await get(app, '/api/health?check=true');

    expect(customers.body.data).toHaveLength(4);
    expect(customers.body.meta).toMatchObject({ source: 'fixture', hasMore: true });
    expect(orders.body.meta.source).toBe('fixture');
    expect(orders.body.data[0].reference).toBe('DEMO-0045');
    expect(new Set(orders.body.data.map((o) => o.currency)).size).toBeGreaterThan(1);
    expect(health.body.data).toMatchObject({ source: 'fixture', odoo: { state: 'fixture' } });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(globalFetch).not.toHaveBeenCalled();
  });

  it('uses the same response contract as live mode', async () => {
    const keys = (body) => [Object.keys(body.data[0]).sort(), Object.keys(body.meta).sort()];
    for (const [path, record] of [
      ['/api/customers', partner],
      ['/api/orders', saleOrder],
    ]) {
      const live = await get(liveApp(vi.fn(async () => json([record]))), path);
      expect(keys((await get(fixtureApp(), path)).body)).toEqual(keys(live.body));
    }
  });

  it('applies the same filters and paging as live mode', async () => {
    const app = fixtureApp();
    const data = async (path) => (await get(app, path)).body.data;

    expect(await data('/api/customers?scope=customers&limit=50')).toHaveLength(24);
    expect(await data('/api/customers?q=echo@')).toHaveLength(1);
    expect(await data('/api/customers?page=2&limit=20')).toHaveLength(10);
    expect(await data('/api/orders?status=sale&q=alpha')).toHaveLength(1);
    expect(await data('/api/orders?q=nothing-matches')).toEqual([]);
  });
});
