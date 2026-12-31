import { describe, expect, it, vi } from 'vitest';
import { createAdapter } from '../src/odoo/adapter.js';
import { verifyLive } from '../src/odoo/liveVerification.js';
import { json, KEY, ODOO, partner, upstreamError } from './helpers.js';

const run = (fetchImpl) => verifyLive(createAdapter({ mode: 'live', odoo: ODOO, fetchImpl }), ODOO);

describe('verifyLive', () => {
  it('calls each endpoint once and reports counts only', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(json([partner]))
      .mockResolvedValueOnce(json([]));
    const { ok, report } = await run(fetchImpl);

    expect(ok).toBe(true);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(report).toContain('/api/orders: OK HTTP 200, count=0, source=live');
    expect(report).not.toMatch(/Test Partner|example\.com|test-secret/);
  });

  it('stops after an authentication failure', async () => {
    const fetchImpl = vi.fn(async () => upstreamError(401));
    const { ok, report } = await run(fetchImpl);
    expect(ok).toBe(false);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(report).toContain('ODOO_AUTH_FAILED');
  });

  it('detects an exposed key without printing it', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(json([{ ...partner, name: KEY }]))
      .mockResolvedValueOnce(json([]));
    const { ok, report } = await run(fetchImpl);
    expect(ok).toBe(false);
    expect(report).toContain('Credential exposure check: FAILED');
    expect(report).not.toContain(KEY);
  });
});
