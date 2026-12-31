# Freight Operations Dashboard (Odoo POC)

## Project overview

The Freight Operations Dashboard is a proof of concept (POC) for an independent React interface that reads business records from Odoo.

- **Business need:** the client wants to move away from a subscription-based third-party freight ERP, World Freight ERP, to an Odoo environment they control. They also want to keep roughly 2 to 2.5 years of history.
- **Why an independent frontend:** a separate React application gives staff a modern operational interface and room for custom workflows, such as enquiry intake, pricing, and approvals, without rebuilding standard ERP functions.
- **Odoo's role:** Odoo remains the system of record for agreed operational and accounting data. This POC only reads from it.
- **POC scope:** a local, read-only dashboard for contacts, quotations and sales orders, and optionally customer invoices. It tests the integration approach. Email intake, AI, pricing, approvals, writes to Odoo, data migration, and production hosting are outside its scope.

## Current status

**Ready for a limited live Odoo demonstration** (checked 2026-12-29).

Live mode reads real contacts from Odoo. The order and customer invoice queries succeed but return no records, so populated orders and invoices have been shown only with fixture and mocked data. See the [final handover report](docs/16-final-poc-handover-report.md) and the [client demo script](docs/14-client-demo-script.md).

### Feature summary

| Feature                             | Status                             | Notes                                                                                                             |
| ----------------------------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Overview dashboard                  | Implemented and verified           | Counts match loaded records in both modes. The status breakdown appears only when orders exist.                   |
| Odoo connection and API adapter     | Implemented and verified           | JSON-2 reads succeed. Odoo version, edition, and key permissions are unconfirmed.                                 |
| Customer retrieval                  | Implemented but not fully verified | Live contacts load. They have not been compared with the Odoo UI, and the customer-only filter returns none live. |
| Quotation and sales order retrieval | Implemented but not fully verified | Live access works with an empty result. Populated records are verified with fixture and mocked data.              |
| Finance integration                 | Implemented but not fully verified | Live access works with an empty result. Populated invoices are verified with fixture and mocked data.             |
| Search                              | Implemented but not fully verified | Contact search works live. Order and invoice matches are verified in fixture mode.                                |
| Filtering                           | Implemented but not fully verified | Odoo accepts every filter. Matching results are verified in fixture mode.                                         |
| Pagination                          | Implemented but not fully verified | Live paging works through the API. UI paging is verified in fixture mode.                                         |
| Record detail drawers               | Implemented and verified           | Contacts in both modes, orders in fixture mode. Invoices have no drawer.                                          |
| Responsive layouts                  | Implemented and verified           | Checked in Chromium from 390px to 1440px.                                                                         |
| Loading and error states            | Implemented and verified           | Checked in Sprint 5 with simulated failures and a backend outage.                                                 |
| Fixture mode                        | Implemented and verified           | Separate, labeled synthetic data with no silent fallback.                                                         |
| Automated tests                     | Implemented and verified           | Backend only. There are no automated frontend tests.                                                              |

## Technology stack

| Area        | Tools                                                                                    |
| ----------- | ---------------------------------------------------------------------------------------- |
| Frontend    | React 19, Vite 8, JavaScript, TanStack Query 5, Lucide React, CSS Modules, CSS variables |
| Backend     | Node.js, Express 5, JavaScript, dotenv, Zod 4, native `fetch`                            |
| Integration | Odoo JSON-2 external API (read-only `search_read`)                                       |
| Tooling     | npm workspaces, concurrently, ESLint, Prettier, Vitest 5, Supertest                      |

## System architecture

```text
React Dashboard        (localhost:5174)
        |
        v  GET /api/* through the Vite dev proxy
Express Backend        (127.0.0.1:3001)  --> fixture data, in fixture mode only
        |
        v  HTTPS, in live mode only
Odoo JSON-2 API
        |
        v
Odoo Business Records  (res.partner, sale.order, account.move)
```

- **React Dashboard:** presents records, handles search, filters, and paging, and computes overview counts from the loaded sample. It calls only the local API.
- **Express Backend:** holds the Odoo API key, validates requests, enforces an allowlist of read-only queries, normalizes records, and returns safe error messages.
- **Odoo JSON-2 API:** Odoo's supported external API. It authenticates the backend and applies the permissions of the Odoo user who owns the key.
- **Odoo Business Records:** the authoritative contacts, quotations and sales orders, and customer invoices.

## Folder structure

```text
package.json            Root scripts and shared tooling
eslint.config.js        Shared lint rules
docs/                   Planning documentation, sprint reports, and handover
  screenshots/          Final presentation screenshots
evidence/               Sanitized screenshots from earlier sprints
client/
  vite.config.js        Dev server on 5174 and /api proxy
  src/
    main.jsx            Entry point and React Query provider
    App.jsx             Connects routing and connection status to the layout
    api/                Fetch wrapper, endpoint calls, and query client
    hooks/              React Query and routing hooks
    layouts/            Application shell, sidebar, and header
    pages/              Page-level views
    components/         Reusable UI components
    utils/              Formatting, record counts, and routes
    styles/             Design tokens and global styles
    assets/             Favicon
server/
  .env.example          Local settings template
  src/
    index.js            Starts the HTTP server
    app.js              Builds the Express app
    config/             Environment loading and validation
    routes/             URL mapping
    controllers/        HTTP request and response handling
    services/           Application logic
    middleware/         404 and error handling
    odoo/               Live and fixture adapters, allowlist, normalization
    fixtures/           Synthetic demo data
    utils/              Shared helpers and query validation
  scripts/              Manually run Odoo checks
  tests/                Vitest and Supertest tests
```

## Prerequisites

- **Node.js:** `^22.13.0`, `^24.0.0`, or `>=26.0.0`. Developed with Node.js 24.22.1.
- **Package manager:** npm, using workspaces and the root `package-lock.json`. Developed with npm 11.19.1.
- **Ports:** 5174 and 3001 free.

Fixture mode needs nothing else. Live mode also needs:

- An authorized Odoo 19 or later instance reachable over HTTPS. Only the JSON-2 API is supported.
- External API access on that instance. On Odoo Online this depends on the plan; see [docs/03-odoo-integration.md](docs/03-odoo-integration.md).
- An API key for a dedicated Odoo user with minimal permissions.
- Read access to `res.partner` (Contacts) and `sale.order` (Sales app).
- Optionally, read access to `account.move` (Invoicing or Accounting app) for Finance.

## Installation

Run all commands from the project root.

```sh
npm install
```

This installs dependencies for the root, `client`, and `server` together. Use `npm ci` for a clean install that follows the lockfile exactly.

## Environment configuration

`npm run dev:fixture` works without any configuration. For live mode, or to use `npm run dev`, copy `server/.env.example` to `server/.env` if you do not already have one. Keep secrets only in `server/.env`, which `.gitignore` excludes. The frontend uses no environment variables.

```dotenv
NODE_ENV=development
HOST=127.0.0.1
PORT=3001
DATA_MODE=fixture
ODOO_BASE_URL=https://your-authorized-demo.odoo.com
ODOO_DB=your-demo-database
ODOO_API_MODE=json2
ODOO_API_KEY=
```

| Variable        | Needed            | Meaning                                                                                                           |
| --------------- | ----------------- | ----------------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`      | Optional          | `development` (default), `test`, or `production`.                                                                 |
| `HOST`          | Optional          | Loopback only: `127.0.0.1` (default), `::1`, or `localhost`.                                                      |
| `PORT`          | Optional          | Backend port, default `3001`. If you change `HOST` or `PORT`, update the proxy target in `client/vite.config.js`. |
| `DATA_MODE`     | For `npm run dev` | `live` or `fixture`. There is no default.                                                                         |
| `ODOO_BASE_URL` | Live              | HTTPS address without a path. Replace the placeholder.                                                            |
| `ODOO_DB`       | Optional          | Database name. Replace the placeholder or leave it empty.                                                         |
| `ODOO_API_MODE` | Live              | `json2`.                                                                                                          |
| `ODOO_API_KEY`  | Live              | Your Odoo API key.                                                                                                |

### Live and fixture modes

| Mode      | Behavior                                                                                                                              |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `live`    | Reads real records from Odoo and shows "Live Odoo" after a successful read. Empty results stay empty and failures appear as errors.   |
| `fixture` | Serves synthetic local data (30 contacts, 45 orders, 28 invoices). Shows "Fixture mode" and a banner on every page. Never calls Odoo. |

The mode is fixed when the server starts, and a failed live request never falls back to fixture data. Every response names its source in `meta.source` (lists) or `data.source` (health). To switch, stop the servers with Ctrl+C and start them in the other mode.

## Development commands

```sh
npm run dev:live      # client and server in live mode
npm run dev:fixture   # client and server in fixture mode
npm run dev           # client and server using DATA_MODE from server/.env
npm run dev:client    # client only
npm run dev:server    # server only, using DATA_MODE from server/.env
```

`npm run dev:live --workspace server` and `npm run dev:fixture --workspace server` start only the server in that mode.

- Frontend: http://localhost:5174
- Backend: http://127.0.0.1:3001/api/health

```sh
npm test              # backend tests with mocked Odoo responses
npm run lint          # ESLint
npm run build         # frontend build in client/dist
npm run format:check  # Prettier check
npm run format        # apply formatting
```

The backend has no build step. The app has no authentication and is meant for local use only.

### Verify Odoo access

These manual commands contact Odoo and print only sanitized outcomes.

```sh
npm run verify:live   # calls /api/customers and /api/orders once each, limit 3
npm run odoo:check    # low-level connectivity probe, one record per model
```

A count of 0 means access works but no records were visible. Neither command checks invoices.

## API endpoints

All endpoints are read-only `GET` requests.

| Endpoint         | Returns                              | Optional parameters            |
| ---------------- | ------------------------------------ | ------------------------------ |
| `/api/health`    | Backend status and Odoo connection   | `check`                        |
| `/api/customers` | Contacts, or customers with a filter | `page`, `limit`, `q`, `scope`  |
| `/api/orders`    | Quotations and sales orders          | `page`, `limit`, `q`, `status` |
| `/api/invoices`  | Customer invoices                    | `page`, `limit`, `q`, `status` |

- `page`: 1 to 100 (default 1). `limit`: 1 to 50 (default 20).
- `q`: search text up to 100 characters.
- `scope`: `contacts` (default) or `customers`.
- `status`: `draft`, `sent`, `sale`, or `cancel` for orders; `draft`, `posted`, or `cancel` for invoices.
- `check=true`: actively checks contacts and orders in Odoo. Without it, health reports the outcome of earlier requests.
- In live mode, `capabilities.finance` becomes `true` only after a successful `/api/invoices` request.

```sh
curl "http://127.0.0.1:3001/api/customers?limit=5"
curl "http://127.0.0.1:3001/api/orders?status=draft"
curl "http://127.0.0.1:3001/api/health?check=true"
```

In Windows PowerShell 5, use `curl.exe`.

Example list response:

```json
{
  "data": [],
  "meta": {
    "source": "live",
    "fetchedAt": "2026-12-29T10:00:00.000Z",
    "page": 1,
    "limit": 20,
    "offset": 0,
    "hasMore": false
  }
}
```

## Troubleshooting

Never paste an API key or the contents of `server/.env` into a terminal, chat, or issue.

| Symptom                                                                          | What to do                                                                                                                                                                                                                                                                  |
| -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Backend unavailable**                                                          | Check the terminal for a startup error and open http://127.0.0.1:3001/api/health. If `DATA_MODE` is missing, use `npm run dev:live` or `npm run dev:fixture`. If port 3001 is in use, stop the earlier server. Confirm `PORT` matches the proxy in `client/vite.config.js`. |
| **Wrong app or port 5174 in use**                                                | Stop the other application using port 5174, then restart.                                                                                                                                                                                                                   |
| **Odoo unavailable**, timeout, or network error                                  | Confirm the Odoo site opens in a browser, check your network, and run `npm run verify:live`. Check that `ODOO_BASE_URL` is the final HTTPS address, because redirects are refused. Then use **Try again** or **Refresh**.                                                   |
| **Odoo rejected the server credentials** (`ODOO_AUTH_FAILED`)                    | Check in Odoo that the key is valid and unexpired, that the plan allows external API access, and that `ODOO_DB` is correct. Update `server/.env` privately and restart.                                                                                                     |
| **Permission error** (`ODOO_FORBIDDEN`) or data not available (`ODOO_NOT_FOUND`) | Ask the Odoo administrator to confirm the app is installed and the integration user has read access. Grant only the access needed.                                                                                                                                          |
| **No quotations or orders**                                                      | The request succeeded and returned no records. Clear any filters, then check in Odoo whether quotations exist and whether the integration user's company and record rules allow them to be seen.                                                                            |
| **No customers** with "Customers only"                                           | No accessible contact is marked as a customer in Odoo. Switch back to "All contacts".                                                                                                                                                                                       |
| **Finance missing**                                                              | Finance appears only after a successful invoice read. Open http://127.0.0.1:3001/api/invoices?limit=1 to see the error code. Use **Refresh** after a temporary failure. For access errors, check the Invoicing or Accounting app and permissions, then reload the page.     |
| **Fixture mode selected**                                                        | This is expected after `npm run dev:fixture` or with `DATA_MODE=fixture`. For real data, stop the servers and run `npm run dev:live`.                                                                                                                                       |

## Documentation index

Documents 01 to 08 are the original plan. Where they differ from the implementation, this README and the handover report describe what was built.

| File                                                                                                   | Purpose                                                                           |
| ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| [CURSOR_MASTER_PROMPT.md](CURSOR_MASTER_PROMPT.md)                                                     | Agent role, exact task, gates, implementation and browser acceptance instructions |
| [docs/01-requirements.md](docs/01-requirements.md)                                                     | Business scope, functional requirements, exclusions and acceptance criteria       |
| [docs/02-architecture-and-stack.md](docs/02-architecture-and-stack.md)                                 | JS stack, architecture, folder layout, packages                                   |
| [docs/03-odoo-integration.md](docs/03-odoo-integration.md)                                             | Instance/API preflight, secrets, model mappings and official references           |
| [docs/04-api-contract.md](docs/04-api-contract.md)                                                     | Endpoint contract, data types, errors and source labeling                         |
| [docs/05-ui-ux-guidelines.md](docs/05-ui-ux-guidelines.md)                                             | Original dashboard design, views, components and responsive behavior              |
| [docs/06-phases-and-sprints.md](docs/06-phases-and-sprints.md)                                         | 270-minute phased plan, deliverables, packages and timebox                        |
| [docs/07-testing-and-demo.md](docs/07-testing-and-demo.md)                                             | Test matrix, browser validation, client walkthrough and handover                  |
| [docs/08-production-m7-context.md](docs/08-production-m7-context.md)                                   | Revised 40-hour production estimate, assumptions and migration considerations     |
| [docs/09-sprint-1-technical-spike-report.md](docs/09-sprint-1-technical-spike-report.md)               | Sprint 1 access findings                                                          |
| [docs/10-sprint-2-foundation-and-gateway-report.md](docs/10-sprint-2-foundation-and-gateway-report.md) | Sprint 2 gateway implementation and verification                                  |
| [docs/11-sprint-3-minimal-dashboard-report.md](docs/11-sprint-3-minimal-dashboard-report.md)           | Sprint 3 dashboard implementation and verification                                |
| [docs/12-sprint-4-ui-and-interactions-report.md](docs/12-sprint-4-ui-and-interactions-report.md)       | Sprint 4 UI, interactions, and optional Finance                                   |
| [docs/13-sprint-5-integration-and-qa-report.md](docs/13-sprint-5-integration-and-qa-report.md)         | Sprint 5 QA results and demo readiness                                            |
| [docs/14-client-demo-script.md](docs/14-client-demo-script.md)                                         | Client demonstration script                                                       |
| [docs/15-future-production-architecture.md](docs/15-future-production-architecture.md)                 | Intended production architecture and data ownership                               |
| [docs/16-final-poc-handover-report.md](docs/16-final-poc-handover-report.md)                           | Final handover report                                                             |
