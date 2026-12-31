import { apiGetList } from './client.js';

export function fetchInvoices(params) {
  return apiGetList('/invoices', { params });
}
