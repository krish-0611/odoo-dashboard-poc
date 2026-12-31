import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';
import { parseOdooEnv } from './odoo.js';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  // This POC has no authentication, so it may only listen on the local machine.
  HOST: z.enum(['127.0.0.1', '::1', 'localhost']).default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  // No default: the data source must always be chosen deliberately.
  DATA_MODE: z.enum(['live', 'fixture'], {
    error: 'must be set to live or fixture (or use npm run dev:live / dev:fixture)',
  }),
});

export function parseEnv(source) {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid server configuration. ${details}`);
  }

  // Fixture mode ignores Odoo settings entirely.
  if (result.data.DATA_MODE === 'fixture') return result.data;

  const odoo = parseOdooEnv(source);
  if (!odoo.ok) {
    throw new Error(`Invalid Odoo configuration for live mode. ${odoo.issues.join('; ')}`);
  }
  return { ...result.data, odoo: odoo.config };
}

/** Reads an optional `--data-mode=<mode>` argument, which overrides DATA_MODE for one run. */
export function dataModeFromArgs(args) {
  const arg = args.find((value) => value.startsWith('--data-mode='));
  return arg?.slice('--data-mode='.length);
}

export function loadEnv({ dataMode } = {}) {
  // A missing .env file is fine in fixture mode when the mode comes from elsewhere.
  dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)), quiet: true });
  return parseEnv(dataMode === undefined ? process.env : { ...process.env, DATA_MODE: dataMode });
}
