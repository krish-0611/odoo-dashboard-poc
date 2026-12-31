# 4.5-Hour POC Implementation Roadmap
Timebox 270 minutes (4.5 hours active work, excluding time waiting for access). Experienced Cursor-assisted developer. Early scope gate at 30 min; minimal live proof by ~2 hours if credentials/apps available; full polished demo target 4.5 hours. No production build here.

| Phase / Sprint | Time | What to build | Acceptance |
|---|---:|---|---|
| 1 / S1: Access and technical spike | 30m | Read specs, inspect repo, verify Odoo instance/version/app/API entitlement, configure local key, probe one contact + one order, document access findings | Live read verified or explicit blocker + fixture path selected |
| 2 / S2: Foundation and gateway | 50m | Scaffold React/Vite/Express, dev proxy, env validation, adapter transport, normalized models, /health, /orders and /customers, fixture mode | Browser-safe local endpoints return normalized data; no keys exposed |
| 3 / S3: Minimal visible dashboard | 40m | Shell, overview cards, orders/customer list, basic loading/connection indicator, fetch hook | Actual API records displayed in browser (or clearly labeled fixture); first 2-hour proof |
| 4 / S4: Professional UI and interactions | 65m | Polish responsive layout, sidebar, search/status filters/pagination, detail drawer, refresh/error/empty; optional invoices only if accessible with time | Consistent visual style; usable interaction and clear live/fixture status |
| 5 / S5: Integration and QA | 55m | Adapter/routes tests, verify response against Odoo UI, browser check desktop/mobile, test error/loading/empty, fix issues; optional finance read if time | Build/tests pass; sanitized evidence; live verification status recorded |
| 6 / S6: Demo and handover | 30m | README local startup, demo script, screenshots without secrets, limitations, migration narrative and handover checklist | Repeatable local demo, clear limitations and evidence |
| Total | 270m | 4.5 hours | Demo only |

## Sprint 1 status
**Conditionally complete.** Developer-reported JSON-2 read access (`res.partner`: 1 record, `sale.order`: 0 records); instance, version, and access scope remain unconfirmed. Evidence: [09-sprint-1-technical-spike-report.md](09-sprint-1-technical-spike-report.md).

## Sprint commands and packages
S1: confirm Node/npm version, inspect lockfile; browser + official Odoo version docs, no package needed. Probe using server-side temporary script/env, not in frontend or shell history with token.
S2: scaffold Vite React JS; npm install express dotenv zod (server), @tanstack/react-query lucide-react (client), concurrently (root dev). Legacy xmlrpc only if actual version requires it. Root dev script starts both servers; verify localhost endpoints. No backend DB.
S3–S4: use CSS variables and reusable components; keep no extra dependencies unless essential. Use state via React Query and existing components. Build/verify often.
S5: npm install -D vitest supertest as applicable; optional Playwright if browser automation is available and time permits. Test adapters with mocked HTTP transport, not real finance mutations. Manual browser evidence also acceptable.
S6: npm run build, npm test, npm run dev; README includes exact commands and demo script. No deployment, no purchase.

## Cut list when time slips
1. Remove chart, extra screens and optional write.
2. Finance unavailable/time overrun: show explicit unavailable state; retain contacts + sales.
3. Combine views into one tabbed page; limit sample to 20; use local filter with visible sample label.
4. Keep adapter, connection labeling, access/secret protections and error/empty states intact. Do not sacrifice truthfulness or testing.
5. If external API cannot be enabled, deliver fixture demonstrator and next steps; mark live integration not verified. Never code a browser-session bypass.
