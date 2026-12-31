import { createApp } from './app.js';
import { dataModeFromArgs, loadEnv } from './config/env.js';
import { createAdapter } from './odoo/adapter.js';

let env;
try {
  env = loadEnv({ dataMode: dataModeFromArgs(process.argv.slice(2)) });
} catch (err) {
  console.error(err.message);
  process.exit(1);
}

// The data source is fixed at startup and never switches while running.
const adapter = createAdapter({ mode: env.DATA_MODE, odoo: env.odoo });

// In Express 5, startup errors such as a port in use arrive in this callback.
const server = createApp({ adapter }).listen(env.PORT, env.HOST, (err) => {
  if (err) {
    console.error(`Could not start server on ${env.HOST}:${env.PORT} (${err.code ?? err.name}).`);
    process.exit(1);
  }
  const host = env.HOST.includes(':') ? `[${env.HOST}]` : env.HOST;
  console.log(`Server listening on http://${host}:${env.PORT} (data mode: ${env.DATA_MODE})`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
