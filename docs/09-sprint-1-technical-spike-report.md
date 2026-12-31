# Sprint 1 Technical Spike Report: Access and Technical Spike

**Status:** Conditionally complete
**Review date:** 2026-12-29
**Method:** Static review of non-sensitive project files, plus developer-reported Odoo results.

This review did not contact Odoo, read `server/.env` or any credentials, start the application, run tests, or install packages. Where the planning documents call for live Odoo checks, these restrictions took precedence. The report contains no credentials, instance addresses, database names, raw responses, or customer data.

## 1. Sprint objective

Confirm that the project has a sound local foundation and enough evidence of Odoo access to move on to the gateway work in Sprint 2. [06-phases-and-sprints.md](06-phases-and-sprints.md) defines Sprint 1 as reading the specs, inspecting the repository, verifying the Odoo instance, version, apps, and API entitlement, configuring a local key, probing one contact and one order, and documenting the access findings.

The wider POC goal is a local React dashboard that reads contacts and quotations or sales orders from an Odoo sandbox through an Express gateway. Invoices are optional.

## 2. Existing project status

| Activity | State | Basis |
|---|---|---|
| Documentation kit extracted | Complete | Local inspection |
| React and Express foundation initialized | Complete | Local inspection |
| Local Odoo API key configured | Complete | Developer-reported |
| Manual read-only JSON-2 connectivity check | Successful | Developer-reported |
| Live Odoo adapter and dashboard integration | Not implemented | Local inspection and developer report |

The scaffolding, dev proxy, basic environment validation, and `/api/health` endpoint that the roadmap assigns to Sprint 2 already exist. Sprint 2 has not started.

## 3. Documentation reviewed

All ten requested documents were available.

| Document | Main points taken |
|---|---|
| `README.md` | Setup, current status, manual connectivity check |
| `CURSOR_MASTER_PROMPT.md` | Approval gates, security limits, honest live and fixture labeling |
| `docs/01-requirements.md` | Two required models, optional finance, POC acceptance criteria |
| `docs/02-architecture-and-stack.md` | Browser to Express to Odoo, separate live and fixture adapters |
| `docs/03-odoo-integration.md` | Access preflight, JSON-2 transport, proposed field mappings |
| `docs/04-api-contract.md` | Endpoints, normalized types, failure contract |
| `docs/05-ui-ux-guidelines.md` | Source badge and distinct empty, loading, and error states |
| `docs/06-phases-and-sprints.md` | Sprint sequence and acceptance criteria |
| `docs/07-testing-and-demo.md` | Test matrix and demo expectations |
| `docs/08-production-m7-context.md` | Production and migration work that stays outside the POC |

## 4. Local project inspection findings

These findings come from reading files. Runtime behavior was not exercised.

- **Structure and scripts:** npm workspaces for `client` and `server`, with a root `package-lock.json`. Root scripts cover `dev`, `build`, `test`, `lint`, formatting, and the manual `odoo:check`. Local Node is v24.22.1, which meets the `engines` range.
- **Frontend:** React 19, Vite 8, TanStack Query, Lucide, and CSS Modules. The only page is a system status view inside an application shell.
- **Proxy:** `client/vite.config.js` serves on `localhost:5173` and proxies `/api` to `127.0.0.1:3001`. The client uses relative `/api` URLs.
- **Backend:** Express 5, organized into config, routes, controllers, services, and middleware. `createApp()` accepts an injected adapter. The server binds to loopback only.
- **Health endpoint:** `GET /api/health` is the only registered route. It returns `status`, `source`, `checkedAt`, `capabilities`, and `message`.
- **Adapter placeholder:** `server/src/odoo/adapter.js` makes no network calls. It reports `source: "unconfigured"` with all capabilities `false`.
- **Error handling:** `server/src/middleware/error.js` and `AppError` return the contract shape `{ error: { code, message } }`. Unexpected errors become a generic 500, and logs hold only the error type and operation.
- **Manual probe:** `server/scripts/check-odoo.js` and `server/src/odoo/connectivityCheck.js` implement a standalone check. The code sends a JSON-2 `search_read` for `res.partner` and `sale.order` with an empty domain, only the `id` field, and a limit of 1. It uses a 10-second timeout, retries once on timeouts and 5xx responses, refuses redirects, and prints only outcomes and counts. This describes the local code. The developer did not state which tool or parameters produced the results in section 5.
- **Environment configuration:** `server/.env.example` defines `NODE_ENV`, `HOST`, `PORT`, `ODOO_BASE_URL`, `ODOO_DB`, `ODOO_API_MODE`, and `ODOO_API_KEY`. Values are local defaults or placeholders, and the key is empty. The web server validates only the first three. `server/src/config/odoo.js` validates the Odoo settings for the manual probe.
- **Ignore rules:** `.gitignore` excludes `.env` and `.env.*` and keeps `.env.example`.
- **Tests:** `server/tests/` has three Vitest files covering health and server configuration, error handling, and the connectivity check with mocked transport. There are no client tests.
- **Documentation drift:** `README.md` still says Odoo is not configured and that the manual check has been tested offline only. It was left unchanged.

## 5. Developer-reported Odoo connectivity results

| Model | Operation | Result |
|---|---|---|
| `res.partner` | Read-only JSON-2 check | 1 record returned |
| `sale.order` | Read-only JSON-2 check | 0 records returned |

The developer performed this check manually. It was not repeated or independently verified. Request parameters, timing, and response contents were not supplied.

- The developer reports successful JSON-2 authentication and read access.
- The `res.partner` result means the manual request returned one record. It says nothing about the total number of contacts or which fields are available.
- The `sale.order` result is a successful empty result. An empty result is not necessarily an API failure.
- It does not prove that the database contains no sales orders. Record rules, permissions, company scope, filters, and request parameters can all affect what is returned.
- A live application-level adapter has not been implemented or verified.

## 6. Sprint 1 acceptance criteria

The roadmap criterion is "Live read verified or explicit blocker + fixture path selected."

| Roadmap activity | Assessment |
|---|---|
| Read specs and inspect repository | Done |
| Verify instance, version, apps, and API entitlement | Partial. API access is developer-reported. Instance, version, and installed apps are unconfirmed. |
| Configure local key | Developer-reported |
| Probe one contact and one order | Partial. One contact was returned. The order probe returned no record. |
| Document access findings | Done in this report |

### Verification matrix

| # | Requirement | Status | Evidence | Remaining action |
|---|---|---|---|---|
| 1 | Project foundation initialization | Verified through local inspection | Manifests, lockfile, client and server entry points, proxy, health route | None for Sprint 1 |
| 2 | Odoo instance details | Not verified | No sanitized instance, hosting, or sandbox confirmation supplied | Developer confirms it is an authorized sandbox with demo data |
| 3 | Odoo version and API compatibility | Not verified | Reported JSON-2 success suggests Odoo 19 or later. No version or edition supplied. | Developer confirms version and edition |
| 4 | JSON-2 API authentication | Developer-reported | Successful manual check | Reconfirm through the adapter in Sprint 2 |
| 5 | Read access to `res.partner` | Developer-reported | 1 record returned | Reconfirm through the adapter |
| 6 | Read access to `sale.order` | Developer-reported | Successful empty result | Developer checks in Odoo why no record was visible |
| 7 | Availability of Accounting/Invoicing | Not verified | No evidence supplied | Optional. Check before any finance work. |
| 8 | Read access to `account.move` | Not verified | No evidence supplied. The local probe does not cover it. | Optional. Keep finance unavailable until checked. |
| 9 | Odoo company and record access scope | Not verified | Company, user groups, and record rules unknown | Developer confirms the scope of the integration user |
| 10 | Environment configuration structure | Verified through local inspection | `server/.env.example` and Zod validation in `server/src/config/` | Add an explicit data mode setting in Sprint 2 |
| 11 | Protection of sensitive environment files | Verified through local inspection | Ignore rules in `.gitignore` and server-only key handling in code. The real file was not inspected. | Check git tracking once a repository exists |
| 12 | Read-only integration boundaries | Verified through local inspection | Existing code has one GET route and a fixed `search_read` probe. Key permissions in Odoo are unknown. | Carry the allowlist into the adapter. Developer confirms least privilege. |
| 13 | Required Odoo-to-application field mappings | Pending | Mappings exist only as proposals in `docs/03` and `docs/04` | Verify against instance metadata and a sample record |
| 14 | Empty-result handling requirements | Verified through local inspection | Defined in `docs/01`, `docs/04`, `docs/05`, and `docs/07` (T09). The local probe treats zero as success. | Implement in the adapter, endpoints, and UI |
| 15 | Readiness for Sprint 2 | Pending | Foundation is ready. Live prerequisites in section 13 are open. | Obtain approval and close the prerequisites |

## 7. Verified results

- The React and Express foundation is in place and matches the planned architecture.
- The environment template and validation code exist and contain no real key.
- Ignore rules cover local environment files.
- The existing code paths are read-only and limited to fixed models and routes.
- Empty-result behavior is specified: return HTTP success with `data: []` and `meta`, show an empty state distinct from an error, and never substitute fixture data.

## 8. Developer-reported results

- A local Odoo API key is configured.
- JSON-2 authentication succeeded.
- `res.partner` was readable and returned one record.
- `sale.order` was readable and returned zero records.

## 9. Assumptions and unverified information

- The instance is an authorized demo or sandbox holding only synthetic data.
- The instance runs a version that officially supports JSON-2 (Odoo 19 or later, per the playbook).
- The Sales and Contacts apps are installed. The reported `sale.order` access is consistent with Sales being present.
- A single company is in scope.
- The API key belongs to a user with minimal permissions and has an expiry.
- Accounting/Invoicing may or may not be installed.

### Proposed field mappings

All mappings below are proposed, taken from `docs/03-odoo-integration.md` and `docs/04-api-contract.md`. None has been checked on the instance.

**`res.partner` to `Customer`**

| Need | Proposed Odoo field | Application field |
|---|---|---|
| Identifier | `id` | `id` |
| Customer name | `name` | `name` |
| Contact details | `email`, `phone` | `email`, `phone` |
| Country | `country_id` | `country` |
| Customer filter | `customer_rank` | Filter only |

**`sale.order` to `Order`**

| Need | Proposed Odoo field | Application field |
|---|---|---|
| Identifier | `id` | `id` |
| Reference | `name` | `reference` |
| Customer | `partner_id` | `customerId`, `customerName` |
| Order date | `date_order` | `date` |
| Status | `state` | `state`, `statusLabel` |
| Total | `amount_total` | `total` |
| Currency | `currency_id` | `currency` |

**`account.move` to `Invoice` (optional)**

| Need | Proposed Odoo field | Application field |
|---|---|---|
| Customer invoices only | `move_type` = `out_invoice` | Filter only |
| Identifier and reference | `id`, `name` | `id`, `reference` |
| Customer | `partner_id` | `customerName` |
| Invoice and due dates | `invoice_date`, `invoice_date_due` | `invoiceDate`, `dueDate` |
| Posting and payment status | `state`, `payment_state` | `state`, `paymentState` |
| Total | `amount_total` | `total` |
| Outstanding amount | `amount_residual` | `residual` |
| Currency | `currency_id` | `currency` |

### Mapping uncertainties for Sprint 2

- Whether each field exists and is readable by the integration user. The successful `res.partner` request does not confirm any proposed field.
- Whether `customer_rank` is usable. If it is not, the view must be labeled Contacts.
- How to handle a contact with an empty `name`, since `Customer.name` is required.
- The actual shape of many2one values such as `partner_id`, `country_id`, and `currency_id`.
- Converting Odoo's `false` for empty values to `null`.
- The format and timezone of `date_order` before converting it to a UTC ISO timestamp.
- The actual `sale.order` state values. Older Odoo versions also use `done`, which the proposed domain omits. Unknown states should pass through as returned.
- Whether the `currency_id` display value is a suitable currency label.
- Whether `account.move` is available at all, along with its `move_type` and `payment_state` values. `state` and `payment_state` must stay separate.
- No visible order means the `sale.order` response shape cannot currently be observed from a record.

## 10. Remaining integration gaps

- No live adapter, normalization layer, fixture adapter, or data mode selection.
- No `/api/orders`, `/api/customers`, or `/api/overview` endpoints.
- `server/.env.example` has no `DATA_MODE` or optional `ODOO_COMPANY_ID`, and the web server does not load Odoo configuration.
- `/api/health` does not yet check authenticated Odoo access.
- No adapter or data endpoint tests, and no dashboard views.

## 11. Technical risks and limitations

- **No order data:** the demo and the Odoo UI comparison need at least one visible quotation or order. Without one, the live view can only show an empty state.
- **Unconfirmed evidence:** live access rests on a single manual report.
- **Access changes:** an expiring key, a trial ending, or a plan change could remove access.
- **Static review:** build, tests, and browser behavior were not run in this review.

Points in the existing code to handle later:

- `apiGet` in `client/src/api/client.js` returns only `data`, so `meta` (source, fetch time, paging) would be lost.
- The client's 15-second timeout is shorter than two 10-second upstream attempts.
- TanStack Query retries once by default, which could repeat authorization failures.
- `getSourceStatus` has no label for `live`, and `StatePanel` has no empty variant.
- The current health test expects `unconfigured` and will need updating when modes are added.

## 12. Security review

- `.gitignore` excludes `.env` and `.env.*`. There is no git repository at the project root, so tracking and history could not be checked.
- `server/.env.example` holds no key. Client code uses no `VITE_*` or other environment variables and calls only `/api`.
- The probe requires a bare HTTPS origin, rejects embedded login details and placeholders, uses fixed models and one read method, and does not follow redirects.
- Configuration errors use fixed messages, upstream error bodies are discarded, and health output copies only documented fields.
- Both servers are limited to the local machine. The API has no authentication, which is acceptable only for this local setup.
- `server/src/index.js` loads `server/.env` into the server process environment, although the web app does not use the Odoo settings yet.
- Not assessed: the contents of `server/.env`, the key's permissions and expiry, and secrets in build output. The developer should revoke the demo key after use.

## 13. Sprint 2 prerequisites

1. Explicit approval to start Sprint 2.
2. Before live calls from the application: developer confirmation that the instance is an authorized sandbox, plus its version and edition.
3. Before coding live mappings: confirmed company and record scope, and verified field metadata for `res.partner` and `sale.order`.
4. A decision on the empty `sale.order` result: investigate visibility, have the developer add approved synthetic records in Odoo, or accept a genuine empty state.

Finance is optional and does not block Sprint 2.

### Sprint 2 handover

The following are future tasks. None has been completed.

- Implement the server-side Odoo JSON-2 adapter, reusing the probe's safeguards where suitable.
- Implement approved, allowlisted read-only calls with bounded paging and stable sorting.
- Normalize Odoo responses into the `Customer` and `Order` types.
- Handle successful empty responses.
- Map authorization, connectivity, and timeout errors to the failure contract.
- Implement `/api/customers` and `/api/orders`, and extend `/api/health` to report the active source.
- Implement explicit live and fixture modes with no silent fallback.
- Add adapter and endpoint tests using mocked transport.

## 14. Sprint 1 conclusion

**Sprint 1 is conditionally complete.** The foundation and documentation are in place, and the developer reports working JSON-2 access to both required models. Full completion is withheld because the live read is developer-reported, the instance, version, and access scope are unconfirmed, and no order record was returned.

Sprint 2 can begin after approval. Fixture mode and the transport layer can go first while the live prerequisites in section 13 are closed. Live mappings should wait until those prerequisites are met.
