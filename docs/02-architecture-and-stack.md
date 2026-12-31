# Architecture and Technology Decisions

## Recommended stack (JavaScript)
| Layer | Choice | Reason |
|---|---|---|
| Client | React + Vite (JavaScript) | Fast scaffolding, meets request |
| Styling | Plain CSS/CSS modules, CSS variables, lucide-react | Quick polished accessible design; no bulky design framework |
| Server state | @tanstack/react-query | Loading, retries, caching and explicit refresh |
| Backend | Node.js active LTS + Express | Small API gateway, familiar JS, secrets stay server-side |
| Odoo transport | Node native fetch for Odoo 19+ JSON-2; verified legacy XML-RPC only for compatible earlier versions | No unnecessary Odoo SDK or Python service |
| Validation | zod | Validate modeled/normalized records and URL parameters |
| Environment | dotenv on server, .env.example, .gitignore | Local configuration without secrets in browser |
| Tests | Vitest + supertest; browser manual/Playwright if available | Verify adapters and browser behavior |
| Persistence | None for POC; fixture JSON only | Odoo remains source; no unnecessary database |
| Deployment | Local Vite/Express demo only | Speed and security; production hosting later |

Use a current Node LTS compatible with Vite; check version requirements before install; lock dependencies and use npm unless existing project uses another manager. No Redux, NestJS, Next.js, MongoDB, Docker or microservices for the POC. Future M1–M6 can use application DB, queues and AI separately.

## Architecture
```text
Browser (React)
  | GET /api/* (same-origin Vite dev proxy)
  v
Express API (localhost; allowlisted endpoints; pagination/status/errors)
  | OdooAdapter --> live HTTPS calls (key stored on server)
  | FixtureAdapter --> synthetic demo JSON (explicit fixture mode only)
  v
Client-controlled Odoo instance
  Contacts   Sales / Quotations   Invoicing (optional)
```

Future, not implemented:
```text
Outlook -> ingestion/AI validation -> application DB -> quote & manager approval
                                                    |
                                              controlled adapter
                                                    v
                      React dashboard <------ customer Odoo
                                   operations / finance records
```
M1–M6 own transient intake, evidence, draft workflow, approvals, custom metadata and audit. Odoo owns agreed official customer, operational and accounting records. Approved quote version -> mapped Odoo record once, track immutable external reference; read back Odoo result. Future writes require server-side authorization, idempotency, reconciliation, typed model allowlist and business approval. No DB access to Odoo SaaS, no session-cookie scraping, no pretending standard Sales orders are actual shipments.

## Suggested repository
```
freight-odoo-poc/
  AGENTS.md
  README.md
  .gitignore
  package.json
  docs/                         # this pack
  client/
    package.json
    vite.config.js              # proxy /api to localhost:3001
    src/
      main.jsx
      App.jsx
      styles.css
      api/client.js
      components/{Shell,KpiCard,DataTable,StatusBadge,DetailDrawer,StatePanel}.jsx
      pages/{Overview,Orders,Customers,Finance}.jsx
  server/
    package.json
    .env.example
    src/
      index.js
      app.js
      config.js
      routes/{health,overview,orders,customers,invoices}.js
      odoo/{adapter,json2,legacy,normalize}.js
      fixtures/demo.json
      middleware/error.js
    tests/{normalize,adapter,routes}.test.js
  evidence/                     # sanitized only
```
Do not create empty layers just to match a tree: merge files pragmatically and omit legacy transport if not used. Root scripts should provide dev, build, test. If existing workspace has code, inspect and preserve it first.

## Quick install plan (adapt to existing project)
Scaffold Vite React JS and npm-init server; root concurrently for dev. Client: @tanstack/react-query lucide-react. Server: express dotenv zod. Test dev dependencies: vitest supertest; optionally playwright for browser smoke. Install xmlrpc only if older external RPC version actually requires it and official docs support it. Use native fetch + AbortSignal timeout for JSON-2. No secrets in any VITE_* variable. Keep browser-to-server URLs relative. For local demo bind the server to loopback and use Vite proxy; no unauthenticated public exposure.
