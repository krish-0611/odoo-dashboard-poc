import { fetchOrders } from '../api/orders.js';
import { useListQuery } from './useListQuery.js';

export function useOrders(options) {
  return useListQuery('orders', fetchOrders, options);
}
