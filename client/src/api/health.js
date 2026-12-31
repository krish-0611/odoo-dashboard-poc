import { ApiError, apiGet } from './client.js';

export async function fetchHealth({ signal } = {}) {
  const health = await apiGet('/health', { signal });

  if (health.status !== 'ok' || typeof health.source !== 'string') {
    throw new ApiError('The backend returned an unexpected health status.', {
      code: 'INVALID_RESPONSE',
    });
  }

  return health;
}
