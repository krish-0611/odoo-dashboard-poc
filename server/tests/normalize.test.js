import { describe, expect, it } from 'vitest';
import { normalizeCustomer, normalizeOrder } from '../src/odoo/normalize.js';
import { partner, saleOrder } from './helpers.js';

describe('normalizeCustomer', () => {
  it('maps an Odoo partner', () => {
    expect(normalizeCustomer({ ...partner, customer_rank: 2 })).toEqual({
      id: 7,
      name: 'Test Partner',
      email: 'partner@example.com',
      phone: '555 0100',
      country: 'United States',
    });
  });

  it.each([{ id: 8, name: false, email: false, phone: '', country_id: false }, { id: 8 }])(
    'normalizes missing values %#',
    (record) => {
      expect(normalizeCustomer(record)).toEqual({
        id: 8,
        name: '(Unnamed contact)',
        email: null,
        phone: null,
        country: null,
      });
    },
  );
});

describe('normalizeOrder', () => {
  it('maps an Odoo sales order', () => {
    expect(normalizeOrder(saleOrder)).toEqual({
      id: 3,
      reference: 'S00003',
      customerId: 7,
      customerName: 'Test Partner',
      date: '2026-12-01T10:20:30.000Z',
      state: 'sale',
      statusLabel: 'Sales order',
      total: 1500.25,
      currency: 'USD',
    });
  });

  it('normalizes missing relations and values', () => {
    expect(
      normalizeOrder({ id: 4, partner_id: false, currency_id: false, date_order: false }),
    ).toEqual({
      id: 4,
      reference: '(No reference)',
      customerId: null,
      customerName: null,
      date: null,
      state: 'unknown',
      statusLabel: 'unknown',
      total: null,
      currency: null,
    });
  });

  it('keeps a zero total and accepts object relations', () => {
    const order = normalizeOrder({
      ...saleOrder,
      amount_total: 0,
      currency_id: { id: 2, display_name: 'EUR' },
      partner_id: [9, false],
    });
    expect(order).toMatchObject({ total: 0, currency: 'EUR', customerId: 9, customerName: null });
  });

  it.each([
    ['draft', 'Quotation'],
    ['sent', 'Quotation'],
    ['sale', 'Sales order'],
    ['cancel', 'Cancelled'],
    ['done', 'done'],
    ['constructor', 'constructor'],
  ])('labels state %s as %s', (state, statusLabel) => {
    expect(normalizeOrder({ ...saleOrder, state })).toMatchObject({ state, statusLabel });
  });
});
