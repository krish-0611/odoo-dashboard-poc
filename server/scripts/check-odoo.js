// Run manually with `npm run odoo:check`. Tests never import this file.
import { readFile } from 'node:fs/promises';
import dotenv from 'dotenv';
import { formatReport, runConnectivityCheck } from '../src/odoo/connectivityCheck.js';

async function main() {
  let contents;
  try {
    contents = await readFile(new URL('../.env', import.meta.url));
  } catch {
    console.error('CONFIG_MISSING: Could not read server/.env. Copy server/.env.example first.');
    return 1;
  }

  // Only server/.env is used, so stale shell variables cannot mix with it.
  const report = await runConnectivityCheck(dotenv.parse(contents));
  (report.ok ? console.log : console.error)(formatReport(report));
  return report.ok ? 0 : 1;
}

try {
  process.exitCode = await main();
} catch {
  console.error('CHECK_FAILED: The connectivity check could not be completed.');
  process.exitCode = 1;
}
