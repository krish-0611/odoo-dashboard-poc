// Run manually with `npm run verify:live`. Tests never import this file.
import { loadEnv } from '../src/config/env.js';
import { createAdapter } from '../src/odoo/adapter.js';
import { verifyLive } from '../src/odoo/liveVerification.js';

let env;
try {
  env = loadEnv({ dataMode: 'live' });
} catch (err) {
  console.error(`CONFIG_INVALID: ${err.message}`);
  process.exit(1);
}

try {
  const adapter = createAdapter({ mode: 'live', odoo: env.odoo });
  const { ok, report } = await verifyLive(adapter, env.odoo);
  (ok ? console.log : console.error)(report);
  process.exitCode = ok ? 0 : 1;
} catch {
  console.error('CHECK_FAILED: Live verification could not be completed.');
  process.exitCode = 1;
}
