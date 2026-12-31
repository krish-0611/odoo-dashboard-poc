import { apiGetList } from './client.js';

export function fetchOrders(params) {
  return apiGetList('/orders', { params });
}
