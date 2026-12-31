import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { AppError } from '../src/utils/AppError.js';

const appWithFailingAdapter = (error) =>
  createApp({
    adapter: {
      checkHealth: async () => {
        throw error;
      },
    },
  });

afterEach(() => {
  vi.restoreAllMocks();
});

describe('error handling', () => {
  it('returns a JSON 404 for unknown routes', async () => {
    const res = await request(createApp()).get('/api/unknown');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: { code: 'NOT_FOUND', message: 'The requested endpoint does not exist.' },
    });
  });

  it('returns a JSON 400 for malformed JSON', async () => {
    const res = await request(createApp())
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{"broken":');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });

  it('returns a JSON 413 for oversized bodies', async () => {
    const res = await request(createApp())
      .post('/api/health')
      .send({ text: 'a'.repeat(110 * 1024) });

    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it('passes through known application errors', async () => {
    const app = appWithFailingAdapter(new AppError(503, 'UNAVAILABLE', 'Try again later.'));
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(503);
    expect(res.body).toEqual({ error: { code: 'UNAVAILABLE', message: 'Try again later.' } });
  });

  it('hides unexpected error details from the response and logs', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const app = appWithFailingAdapter(new Error('private upstream detail'));
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      error: { code: 'INTERNAL_ERROR', message: 'Something went wrong on the server. Try again.' },
    });
    expect(log).toHaveBeenCalledOnce();
    expect(log.mock.calls.flat().join(' ')).not.toContain('private upstream detail');
  });
});
