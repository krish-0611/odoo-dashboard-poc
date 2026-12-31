import { fetchInvoices } from '../api/invoices.js';
import { useListQuery } from './useListQuery.js';

export function useInvoices(options) {
  return useListQuery('invoices', fetchInvoices, options);
}
