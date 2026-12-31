import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { assertAllowedQuery } from '../src/odoo/allowlist.js';
import { fixtureApp, json, KEY, liveApp, sentBody, upstreamError } from './helpers.js';

const ONLY_INVOICES = ['move_type', '=', 'out_invoice'];
const invoice = {
  id: 9,
  name: 'INV/0009',
  partner_id: [7, 'Test Partner'],
  invoice_date: '2026-12-01',
  invoice_date_due: false,
  state: 'posted',
  payment_state: 'paid',
  amount_total: 200,
  amount_residual: 0,
  currency_id: [1, 'USD'],
  move_type: 'out_invoice',
};
const get = (app, path) => request(app).get(path);
const health = async (app) => (await get(app, '/api/health')).body.data;

describe('GET /api/invoices', () => {
  it('reads customer invoices only and keeps state and payment state apart', async () => {
    const fetchImpl = vi.fn(async () => json([invoice]));
    const app = liveApp(fetchImpl);
    const res = await get(app, '/api/invoices?status=posted&q=INV');

    expect(res.body.data).toEqual([
      {
        id: 9,
        reference: 'INV/0009',
        customerName: 'Test Partner',
        invoiceDate: '2026-12-01',
        dueDate: null,
        state: 'posted',
        paymentState: 'paid',
        total: 200,
        residual: 0,
        currency: 'USD',
      },
    ]);
    expect(sentBody(fetchImpl).domain.slice(0, 2)).toEqual([
      ONLY_INVOICES,
      ['state', '=', 'posted'],
    ]);
    expect((await health(app)).capabilities.finance).toBe(true);
  });

  it('labels unnumbered drafts', async () => {
    const fetchImpl = vi.fn(async () => json([{ ...invoice, name: '/', state: 'draft' }]));
    const res = await get(liveApp(fetchImpl), '/api/invoices');
    expect(res.body.data[0].reference).toBe('(No reference)');
  });

  it.each([403, 404, 500])('keeps the core connection after HTTP %i', async (status) => {
    const fetchImpl = vi.fn(async (url) =>
      url.includes('account.move') ? upstreamError(status) : json([]),
    );
    const app = liveApp(fetchImpl);
    await get(app, '/api/orders');
    const res = await get(app, '/api/invoices');

    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.text).not.toContain(KEY);
    expect(await health(app)).toMatchObject({
      capabilities: { sales: true, finance: false },
      odoo: { state: 'connected' },
    });
  });

  it('reports rejected credentials as a connection failure until a read succeeds', async () => {
    let rejected = false;
    const app = liveApp(vi.fn(async () => (rejected ? upstreamError(401) : json([]))));
    await get(app, '/api/orders');

    rejected = true;
    expect((await get(app, '/api/invoices')).status).toBe(401);
    expect(await health(app)).toMatchObject({
      capabilities: { sales: false, finance: false },
      odoo: { state: 'unavailable' },
    });

    rejected = false;
    await get(app, '/api/invoices');
    expect((await health(app)).odoo.state).toBe('connected');
  });

  it('confirms an unchecked connection but does not clear a core outage', async () => {
    let coreDown = false;
    const fetchImpl = vi.fn(async (url) =>
      coreDown && url.includes('sale.order') ? upstreamError(500) : json([]),
    );
    const app = liveApp(fetchImpl);

    await get(app, '/api/invoices');
    expect((await health(app)).odoo).toEqual({
      state: 'connected',
      lastSuccessAt: expect.any(String),
    });

    coreDown = true;
    await get(app, '/api/orders');
    await get(app, '/api/invoices');
    expect((await health(app)).odoo.state).toBe('unavailable');
  });

  it('keeps missing invoice values null', async () => {
    const fetchImpl = vi.fn(async () =>
      json([{ id: 4, partner_id: null, amount_total: null, currency_id: false }]),
    );
    const [record] = (await get(liveApp(fetchImpl), '/api/invoices')).body.data;
    expect(record).toMatchObject({
      reference: '(No reference)',
      customerName: null,
      invoiceDate: null,
      state: 'unknown',
      paymentState: null,
      total: null,
      residual: null,
      currency: null,
    });
  });

  it('rejects other move types in a response', async () => {
    const fetchImpl = vi.fn(async () => json([{ ...invoice, move_type: 'in_invoice' }]));
    expect((await get(liveApp(fetchImpl), '/api/invoices')).status).toBe(502);
  });

  it('rejects invalid filters', async () => {
    const res = await get(fixtureApp(), '/api/invoices?status=paid');
    expect(res.status).toBe(400);
    expect(res.body.error.message).toContain('posted');
  });

  it('serves fixture invoices', async () => {
    const app = fixtureApp();
    const res = await get(app, '/api/invoices?status=posted&limit=50');
    expect(res.body.meta.source).toBe('fixture');
    expect(res.body.data).toHaveLength(23);
    expect((await health(app)).capabilities.finance).toBe(true);
  });
});

describe('account.move allowlist', () => {
  const query = { domain: [ONLY_INVOICES], fields: ['id'], limit: 1, offset: 0, order: 'id desc' };

  it.each([
    ['search_read', { ...query, domain: [] }],
    ['search_read', { ...query, domain: [['move_type', '=', 'in_invoice']] }],
    ['search_read', { ...query, domain: ['|', ONLY_INVOICES, ['state', '=', 'draft']] }],
    ['write', query],
    ['action_post', query],
  ])('blocks %s outside customer invoice reads (%#)', (method, q) => {
    expect(() => assertAllowedQuery('account.move', method, q)).toThrow(/allowlist/);
  });
});
