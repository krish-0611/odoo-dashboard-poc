import { createApp } from '../src/app.js';
import { createAdapter } from '../src/odoo/adapter.js';

export const KEY = 'test-secret-key-123';
export const ODOO = { baseUrl: 'https://sandbox.example.test', db: 'sandbox-db', apiKey: KEY };

export const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export const upstreamError = (status, message = '') =>
  json({ message: `leak ${KEY} ${message}`, debug: `Traceback ${KEY}` }, status);

export const hang = (_url, { signal }) =>
  new Promise((_resolve, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason));
  });

export const liveApp = (fetchImpl, options) =>
  createApp({ adapter: createAdapter({ mode: 'live', odoo: ODOO, fetchImpl, ...options }) });

export const fixtureApp = (options) =>
  createApp({ adapter: createAdapter({ mode: 'fixture', ...options }) });

export const sentBody = (fetchImpl, index = 0) => JSON.parse(fetchImpl.mock.calls[index][1].body);

export const partner = {
  id: 7,
  name: 'Test Partner',
  email: 'partner@example.com',
  phone: '555 0100',
  country_id: [233, 'United States'],
};

export const saleOrder = {
  id: 3,
  name: 'S00003',
  partner_id: [7, 'Test Partner'],
  date_order: '2026-12-01 10:20:30',
  state: 'sale',
  amount_total: 1500.25,
  currency_id: [1, 'USD'],
};
