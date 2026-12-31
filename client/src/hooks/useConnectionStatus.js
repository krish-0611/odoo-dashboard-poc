import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { fetchHealth } from '../api/health.js';
import { HEALTH_KEY, LIST_KEY } from '../api/queryClient.js';

function deriveState({ health, isError, isFetching, isLoadingData }) {
  if (isError) return isFetching ? 'checking' : 'backendDown';
  if (!health) return 'checking';
  if (health.source === 'fixture') return 'fixture';
  if (health.source !== 'live') return 'unverified';

  switch (health.odoo?.state) {
    case 'connected':
      return 'live';
    case 'unavailable':
      return 'odooDown';
    case 'not_checked':
      return isLoadingData || isFetching ? 'checking' : 'unverified';
    default:
      return 'unverified';
  }
}

/** Observes the shared health query. The last known result survives a failed check. */
export function useHealth() {
  return useQuery({ queryKey: HEALTH_KEY, queryFn: fetchHealth }).data ?? null;
}

/**
 * Combines backend health with the metadata of the lists shown on the current page.
 * `background` lists are retried on refresh without affecting the header.
 */
export function useConnectionStatus(lists, routeId, background = []) {
  const client = useQueryClient();
  const [remembered, setRemembered] = useState(null);
  const { data, error, isError, isFetching, refetch } = useQuery({
    queryKey: HEALTH_KEY,
    queryFn: fetchHealth,
  });

  const isLoadingData = lists.some((list) => list.isFetching);
  const state = deriveState({ health: data, isError, isFetching, isLoadingData });
  const health = isError ? null : (data ?? null);

  const metas = lists.map((list) => list.meta).filter(Boolean);
  const latest = metas.reduce(
    (newest, { fetchedAt }) =>
      !newest || Date.parse(fetchedAt) > Date.parse(newest) ? fetchedAt : newest,
    null,
  );
  const healthSource = ['live', 'fixture'].includes(health?.source) ? health.source : null;
  const source = metas[0]?.source ?? healthSource;

  // Keep the last success on this page while another filter loads or fails.
  if (latest && (remembered?.routeId !== routeId || remembered.fetchedAt !== latest)) {
    setRemembered({ routeId, fetchedAt: latest, source });
  }
  const fallback =
    remembered?.routeId === routeId && (!source || remembered.source === source)
      ? remembered
      : null;

  return {
    state,
    // Records on screen decide the source; health is used only when there are none.
    source: source ?? fallback?.source ?? null,
    lastFetchedAt: latest ?? fallback?.fetchedAt ?? null,
    detail: isError ? (error?.message ?? null) : (health?.message ?? null),
    isRefreshing: isLoadingData || isFetching,
    refresh: () => {
      if (isLoadingData || isFetching) return;
      // Other cached pages reload the next time they are opened.
      client.invalidateQueries({ queryKey: [LIST_KEY], type: 'inactive', refetchType: 'none' });
      background.forEach((list) => list.refetch());
      // Health is re-read automatically once these settle.
      if (lists.length > 0) lists.forEach((list) => list.refetch());
      else refetch();
    },
  };
}
