import { apiGetList } from './client.js';

export function fetchCustomers(params) {
  return apiGetList('/customers', { params });
}
