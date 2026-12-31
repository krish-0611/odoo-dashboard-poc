import { QueryCache, QueryClient } from '@tanstack/react-query';

export const HEALTH_KEY = ['health'];
export const LIST_KEY = 'list';
// The largest page the backend allows. The overview uses this unfiltered sample per model.
export const LIST_PARAMS = { limit: 50 };

const isList = (query) => query.queryKey[0] === LIST_KEY;

/** Drops cached records that came from a different data source. */
function discardOtherSources(client, source, except) {
  const filters = {
    predicate: (query) =>
      isList(query) &&
      query !== except &&
      query.state.data &&
      query.state.data.meta.source !== source,
  };
  client.removeQueries({ ...filters, type: 'inactive' });
  client.resetQueries({ ...filters, type: 'active' });
}

/** Re-reads health. An older check still in flight is replaced so it cannot win. */
async function refreshHealth(client) {
  await client.cancelQueries({ queryKey: HEALTH_KEY });
  await client.invalidateQueries({ queryKey: HEALTH_KEY });
}

export function createQueryClient() {
  let healthSource = null;
  let refreshQueued = false;

  const queryCache = new QueryCache({
    onSuccess(result, query) {
      if (isList(query)) {
        discardOtherSources(client, result.meta.source, query);
      } else if (query.queryKey[0] === HEALTH_KEY[0] && result.source !== healthSource) {
        // Only when health changes source, so a persistent mismatch cannot loop.
        healthSource = result.source;
        discardOtherSources(client, healthSource);
      }
    },
    onSettled(_result, _error, query) {
      // Health reports what data requests observed, so read it again afterwards.
      if (!isList(query) || refreshQueued) return;
      refreshQueued = true;
      queueMicrotask(() => {
        refreshQueued = false;
        refreshHealth(client);
      });
    },
  });

  const client = new QueryClient({
    queryCache,
    defaultOptions: {
      queries: {
        // The backend already retries upstream failures; users can retry manually.
        retry: false,
        staleTime: 5 * 60 * 1000,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        refetchInterval: false,
        // The API is local, so keep checking even when the internet is offline.
        networkMode: 'always',
      },
    },
  });

  return client;
}
