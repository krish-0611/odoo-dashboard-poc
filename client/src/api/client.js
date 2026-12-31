const REQUEST_TIMEOUT_MS = 15000;

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'NETWORK_ERROR' } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

const LIST_SOURCES = ['live', 'fixture'];

function invalidResponse(status) {
  return new ApiError('The backend returned an unexpected response.', {
    status,
    code: 'INVALID_RESPONSE',
  });
}

/** Returns a message that is safe to show for any thrown value. */
export function getErrorMessage(error) {
  return error instanceof ApiError ? error.message : 'Something went wrong while loading data.';
}

async function request(path, signal) {
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  let response;

  try {
    response = await fetch(`/api${path}`, {
      headers: { Accept: 'application/json' },
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
  } catch {
    throw timeout.aborted
      ? new ApiError('The backend took too long to respond.', { code: 'TIMEOUT' })
      : new ApiError('Could not reach the backend. Check that the server is running.');
  }

  const body = await response.json().catch(() => null);

  if (!response.ok) {
    if (typeof body?.error?.message === 'string' && body.error.message) {
      throw new ApiError(body.error.message, {
        status: response.status,
        code: body.error.code ?? 'REQUEST_FAILED',
      });
    }
    // The Vite proxy answers without JSON when Express is down.
    throw new ApiError('Could not reach the backend. Check that the server is running.', {
      status: response.status,
      code: 'BACKEND_UNAVAILABLE',
    });
  }

  if (body?.data == null) {
    if (timeout.aborted) {
      throw new ApiError('The backend took too long to respond.', { code: 'TIMEOUT' });
    }
    throw invalidResponse(response.status);
  }

  return { body, status: response.status };
}

/** Sends a GET request to the local API and returns the `data` field. */
export async function apiGet(path, { signal } = {}) {
  const { body } = await request(path, signal);
  return body.data;
}

/** Fetches a list endpoint and keeps its metadata. An empty list is a success. */
export async function apiGetList(path, { params = {}, signal } = {}) {
  const query = new URLSearchParams(params).toString();
  const { body, status } = await request(query ? `${path}?${query}` : path, signal);
  const { data, meta } = body;

  const valid =
    Array.isArray(data) &&
    data.every((record) => record !== null && typeof record === 'object') &&
    LIST_SOURCES.includes(meta?.source) &&
    typeof meta.fetchedAt === 'string';
  if (!valid) throw invalidResponse(status);

  return { data, meta };
}
