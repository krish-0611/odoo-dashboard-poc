import { useQuery } from '@tanstack/react-query';
import { LIST_KEY, LIST_PARAMS } from '../api/queryClient.js';

const NO_RECORDS = [];

/** Shared behaviour for list endpoints. `enabled: false` only observes the cache. */
export function useListQuery(name, fetchList, { enabled = true, params = LIST_PARAMS } = {}) {
  const { data, error, isError, isFetching, refetch } = useQuery({
    queryKey: [LIST_KEY, name, params],
    // The abort signal is deliberately unused: cancelling here would not stop the
    // Odoo call, and the next mount would start another one.
    queryFn: () => fetchList(params),
    enabled,
  });

  const records = data?.data ?? NO_RECORDS;
  const hasData = data !== undefined;

  return {
    records,
    meta: data?.meta ?? null,
    hasData,
    isLoading: !hasData && (!isError || isFetching),
    isFetching,
    isEmpty: hasData && records.length === 0,
    // React Query keeps earlier records after a failed refetch.
    isStale: hasData && isError,
    error: isError ? error : null,
    refetch: () => refetch({ cancelRefetch: false }),
  };
}
