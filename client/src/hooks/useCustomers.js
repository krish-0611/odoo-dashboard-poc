import { fetchCustomers } from '../api/customers.js';
import { useListQuery } from './useListQuery.js';

export function useCustomers(options) {
  return useListQuery('customers', fetchCustomers, options);
}
