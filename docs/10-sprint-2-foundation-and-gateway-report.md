# Sprint 2 Report: Foundation and Gateway

**Status:** Complete
**Date:** 2026-12-29
**Live integration:** Verified for contacts and for an empty order list. Mapping of a populated live order is unobserved.

This report contains no credentials, instance addresses, database names, or customer data.

## 1. Sprint objective

Establish a secure, read-only backend gateway between the application and Odoo, with normalized contact and order endpoints and a separate, explicit fixture mode.

## 2. Existing foundation reused

- npm workspaces, ESLint, Prettier, and concurrently.
- The React and Vite client, the `/api` proxy, and the system status page.
- The Express `createApp()` factory with adapter injection and its route, controller, and service layers.
- `AppError` and the error middleware, unchanged.
- The Odoo configuration validation in `server/src/config/odoo.js`.
- The safeguards and error codes of the manual connectivity check, which is unchanged.
- Vitest and Supertest. No dependencies were installed.

Differences found before starting:

- The scaffolding planned for Sprint 2 already existed.
- The adapter was a placeholder, and neither the server nor `.env.example` knew `DATA_MODE`.
- The README still described Odoo as unconfigured.
- The Sprint 1 report asked for field metadata before mapping. The Sprint 2 instructions named the fields and limited calls to `search_read`, so standard Odoo fields were used and then checked live.

## 3. Architecture implemented

```text
React client -> /api (Vite proxy) -> routes -> query validation -> services
  services -> normalizers -> live adapter    -> JSON-2 client -> Odoo
                          -> fixture adapter -> local demo JSON
```

The adapter is selected once at startup. Both adapters accept the same query and return Odoo-shaped records, so filtering, paging, and normalization behave the same in both modes.

## 4. Files created or modified

Created:

- `server/src/odoo/allowlist.js`, `json2.js`, `schemas.js`, `errors.js`, `normalize.js`, `fixture.js`, `liveVerification.js`
- `server/src/fixtures/demo.json`
- `server/src/services/customers.js`, `orders.js`, `listing.js`
- `server/src/controllers/listing.js`
- `server/src/routes/customers.js`, `orders.js`
- `server/src/utils/query.js`
- `server/scripts/verify-live.js`
- `server/tests/helpers.js`, `normalize.test.js`, `adapter.test.js`, `routes.test.js`, `liveVerification.test.js`
- `docs/10-sprint-2-foundation-and-gateway-report.md`

Modified:

- `package.json`, `server/package.json`, `README.md`, `server/.env.example`
- `server/src/index.js`
- `server/src/config/env.js`, `odoo.js`
- `server/src/odoo/adapter.js`
- `server/src/routes/index.js`
- `server/src/controllers/health.js`
- `server/src/services/health.js`
- `server/tests/health.test.js`
- `client/src/utils/format.js`, `client/src/pages/StatusPage.jsx` (status labels only)

## 5. Configuration

- `DATA_MODE` is required and must be `live` or `fixture`. `npm run dev:live` and `npm run dev:fixture` choose it for one run.
- Odoo settings are validated only in live mode. `ODOO_DB` remains optional.
- Invalid configuration stops startup with a fixed message that names the variable and omits its value.
- Only `ODOO_API_MODE=json2` is supported. Any other value is reported as unsupported.

## 6. Odoo adapter functionality

- Sends `POST /json/2/<model>/search_read` with native `fetch`, a JSON body, bearer authentication, and `X-Odoo-Database` when a database is set.
- Allows only `res.partner` and `sale.order` with `search_read`. Fields, filter fields, operators, values, sort orders, limit, and offset are all checked against an allowlist.
- Accepts `domain`, `fields`, `limit`, `offset`, and `order` from server code only.
- Requires HTTPS, refuses redirects, and keeps the API key inside a closure.
- Validates each response with Zod and strips unapproved fields.
- Times out after 10 seconds. An upstream 5xx is retried once within a 12-second total budget, which is shorter than the client's 15-second timeout. This narrows the retry guidance in `docs/03`, which also retried timeouts.
- Discards upstream error bodies. The one exception is the customer-only filter, where the error message is inspected in memory for the name `customer_rank` and then discarded.

## 7. REST endpoints

| Endpoint | Purpose | Parameters |
|---|---|---|
| `GET /api/health` | Backend and Odoo connection state | `check=true` (optional) |
| `GET /api/customers` | Contacts, or customers only | `page`, `limit`, `q`, `scope` |
| `GET /api/orders` | Quotations and sales orders | `page`, `limit`, `q`, `status` |

- `page`: 1 to 100, default 1. `limit`: 1 to 50, default 20.
- `q`: up to 100 characters. Matches name or email for contacts, and reference or customer name for orders.
- `scope`: `contacts` (default) or `customers`. The latter adds `customer_rank > 0`.
- `status`: `draft`, `sent`, `sale`, or `cancel`.
- Unknown or invalid parameters return 400 `INVALID_QUERY`.
- Contacts sort by name, and orders sort newest first. Both use `id` as a tie-breaker.

### Health

`status: "ok"` means the backend is running. The existing fields remain, and `odoo: { state, lastSuccessAt }` was added.

| `odoo.state` | Meaning |
|---|---|
| `not_checked` | Live mode, and no Odoo request has been made |
| `connected` | A live read succeeded |
| `unavailable` | The latest live request failed |
| `fixture` | Fixture mode |

Plain `/api/health` reports what earlier requests observed and makes no Odoo call. `/api/health?check=true` reads at most one `id` from each model. In live mode a capability is `true` only after a successful read of that model. If one model is denied while the other works, the state stays `connected`. `finance` is always `false`.

### Errors

| HTTP | Codes |
|---|---|
| 400 | `INVALID_QUERY` |
| 401 | `ODOO_AUTH_FAILED` |
| 403 | `ODOO_FORBIDDEN` |
| 502 | `ODOO_INVALID_RESPONSE`, `ODOO_REJECTED`, `ODOO_REDIRECT` |
| 503 | `ODOO_UNAVAILABLE`, `ODOO_NETWORK`, `ODOO_NOT_FOUND`, `CUSTOMER_FILTER_UNAVAILABLE` |
| 504 | `ODOO_TIMEOUT` |

## 8. Normalized data structures

```text
Customer: { id, name, email|null, phone|null, country|null }
Order:    { id, reference, customerId|null, customerName|null, date|null,
            state, statusLabel, total|null, currency|null }
List:     { data: [...], meta: { source, fetchedAt, page, limit, offset, hasMore } }
```

- `/api/customers` also returns `meta.recordType` as `contacts` or `customers`.
- `meta.page`, `meta.recordType`, `scope`, and `odoo` extend the contract in `docs/04`.
- Odoo's `false` and empty strings become `null`. A zero total stays `0`.
- Many2one values supply the related id and display name.
- `date_order` is read as UTC and returned as an ISO timestamp.
- `draft` and `sent` are "Quotation", `sale` is "Sales order", and `cancel` is "Cancelled". Other states pass through unchanged.
- Required strings fall back to "(Unnamed contact)", "(No reference)", or "unknown".
- No shipment fields are produced.

## 9. Live and fixture modes

- **Live:** reads from Odoo. Empty results stay empty, and failures are returned as errors. There is no fallback to fixtures.
- **Fixture:** serves six synthetic contacts (four are customers) and six synthetic orders in three currencies. It needs no Odoo settings and makes no Odoo calls. Every response has `source: "fixture"`.

## 10. Automated test results

- `npm test`: 119 tests passed in 7 files. Odoo traffic is mocked, and tests do not load `server/.env`.
- Coverage includes normalization, missing relations, empty results, timeouts, authentication and permission errors, validation, fixture mode, no fallback, response shapes, the allowlist, health states, and credential exposure.
- `npm run lint`, `npm run format:check`, and `npm run build` passed.
- Browser smoke test in fixture mode: the status page showed "Fixture mode", and the endpoints worked through the Vite proxy. The three live labels were checked with stubbed health responses.

## 11. Sanitized live verification results

`npm run verify:live` called each endpoint once with `limit=3`.

| Endpoint | HTTP | Records | Source | hasMore | Shape |
|---|---|---|---|---|---|
| `/api/customers` | 200 | 2 | live | false | valid |
| `/api/orders` | 200 | 0 | live | false | valid |

- Populated contact fields: id 2, name 2, email 2, phone 0, country 1. This confirms that empty values and a many2one country were handled.
- The credential exposure check passed.
- The Sprint 1 report mentioned one contact. The existing probe requests at most one, so the two results are consistent.

## 12. Known limitations

- No live order was visible, so order mapping rests on mocked tests.
- Live search, status filtering, paging beyond the first page, `scope=customers`, and `?check=true` were tested only with mocks.
- Detection of an unsupported `customer_rank` depends on Odoo naming the field in its error. Otherwise the generic upstream error is returned.
- Health state is held in memory and resets on restart. The existing status page shows "Not checked" in live mode until a data request or `?check=true` runs.
- Lists report `hasMore` and give no total count.
- The API has no authentication and is bound to localhost.
- The read-only boundary is enforced in this code. The permissions of the Odoo key are unknown.

## 13. Remaining integration gaps

- `/api/overview`, `/api/invoices`, and `/api/orders/:id` are not implemented.
- Instance version, edition, company scope, and record rules are unconfirmed. `ODOO_COMPANY_ID` is not supported.
- Records have not been compared with the Odoo UI.
- There is no git repository, so tracking and history could not be checked.

## 14. Sprint 3 prerequisites

1. Explicit approval to start Sprint 3.
2. For a live order demo, at least one quotation or order visible to the integration user in Odoo.
3. A client fetch helper that keeps `meta`. The current `apiGet` returns only `data`.
4. TanStack Query settings that do not retry 4xx errors.
5. A decision on whether the dashboard calls `/api/health?check=true` or refreshes health after loading data.
6. A decision on computing overview counts in the client from loaded records or adding `/api/overview`.
