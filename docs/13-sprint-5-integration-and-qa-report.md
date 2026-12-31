# Sprint 5 Report: Integration and Quality Assurance

**Status:** Complete
**Date:** 2026-12-29
**Readiness:** Ready for limited live Odoo demonstration

This report contains no credentials, instance addresses, database names, or customer data. Screenshots show fixture or simulated data only. Results were observed during this sprint unless marked as previously reported.

**Matrix totals:** 79 checks: 66 Passed, 3 Blocked, 3 Not verified, 5 Fixed and retested, 2 Not applicable.

## 1. Sprint objective

Verify the existing dashboard and its Odoo integration, fix defects, and decide whether the POC is suitable for a client demonstration. No new features were added and no Odoo records were changed.

## 2. Application areas reviewed

- Backend endpoints `/api/health`, `/api/customers`, `/api/orders`, and `/api/invoices`, with their adapters, allowlist, and normalization.
- Overview, Quotations & Orders, Customers, and Finance, including search, filters, pagination, sorting, drawers, and the status breakdown.
- Live and fixture modes, failure states, responsive layout, security, tests, and build.

Sprint 4 delivered every expected feature. Known differences from the planning documents:

- `/api/overview` does not exist. Counts are computed in the client.
- `/api/orders/:id` does not exist. Drawers use the loaded record, which the contract allows.
- Unavailable Finance is hidden, whereas `docs/05` suggests explaining why.
- Contacts are listed alphabetically because they have no date.

## 3. Test environment

- Windows, Node.js 24.22.1, npm 11.19.1.
- Express on `127.0.0.1:3001` and Vite on port 5173.
- Headless Chrome driven by temporary scripts, plus a spot check in the editor's browser. The scripts were not kept in the project.
- Modes were switched with `dev:live` and `dev:fixture`. `server/.env` was not opened or edited.
- **Simulated** means the real Express app and live adapter ran with fake credentials and a mocked Odoo transport.
- An unrelated application on this machine was also listening on port 5173, so browser checks used the IPv6 loopback address.
- The app was left running in live mode, as found.

## 4. Backend verification results

A script ran 21 checks against the running API in each mode, and all 42 passed. They covered response shapes, metadata, source labels, paging, search, filters, empty results, 37 invalid parameter combinations, and 16 write requests. Upstream failures were covered by unit tests and simulation.

## 5. Odoo connectivity verification

| Model | HTTP | Records returned | Outcome |
|---|---|---|---|
| `res.partner` | 200 | 2 | Normalized correctly. Both had an email, one had a country, none had a phone. |
| `sale.order` | 200 | 0 | Access works. Treated as a successful empty result. |
| `account.move` (customer invoices) | 200 | 0 | Access works and `capabilities.finance` became true. |

- `/api/health?check=true` reported `connected`.
- Contact search by name and email, literal `%` matching, and a second page with `limit=1` worked.
- `scope=customers` was accepted and returned 0 records.
- Every order and invoice status filter and combined search was accepted and returned 0 records.
- An empty result means no records were visible to the integration user. It does not prove the database has none.
- The earlier developer-reported counts were 1 contact and 0 orders. Sprints 2 to 4 reported 2 contacts and 0 orders.

## 6. Odoo-to-dashboard data comparisons

| Record | Result |
|---|---|
| Contact | Not verified. No signed-in Odoo session was available. |
| Quotation or order | Not verified. No session and no live records. |
| Invoice | Not verified. No session and no live records. |

The dashboard's contact rows did match a separate API response field by field. That confirms the frontend, but it is not a comparison with the Odoo UI.

## 7. Frontend functional testing

The final runs passed 16 live, 30 fixture, and 22 simulated browser checks.

- **Overview:** fixture counts were 6 contacts, 3 quotations, 2 confirmed orders, and 4 invoices. Live counts were 2, 0, 0, and 0. Each card states its sample size, and cancelled and unknown orders are excluded and disclosed.
- **Quotations & Orders:** search, all status filters, paging, page-local sorting, and the drawer worked. Amounts keep their own currency and are never summed. Nothing is presented as a shipment.
- **Customers:** records are called Contacts unless the customer-only filter succeeds. Missing values are marked.
- **Finance:** posting state and payment status are separate. Totals and outstanding amounts use the invoice currency.
- **States (simulated):** loading, empty, authentication, permission, missing model, timeout, server error, malformed response, failed refresh, and backend outage all behaved as expected after the fixes below.
- No nonfunctional controls were found.

## 8. Responsive browser testing

| Viewport | Result |
|---|---|
| 1440x900 | Fixed sidebar. No overflow, and no fixture table needed scrolling. |
| 1280x800 | Fixed sidebar. No overflow, and no fixture table needed scrolling. |
| 768x1024 | Navigation drawer. Order and invoice tables scroll inside their cards. |
| 390x844 | Navigation drawer, stacked cards, full-screen detail drawer, and contained table scrolling. |

Loading, error, and stale states were also checked at 390px. Keyboard checks covered the skip link, opening a drawer with Enter, focus containment, Escape, and focus restoration.

![Overview in fixture mode](../evidence/sprint5-overview-fixture.png)

![Orders on a tablet in fixture mode](../evidence/sprint5-orders-tablet-fixture.png)

![Overview on mobile in fixture mode](../evidence/sprint5-overview-mobile-fixture.png)

![Stale data after a simulated failed refresh](../evidence/sprint5-stale-simulated.png)

## 9. Live and fixture mode testing

- Live mode shows "Live Odoo" and no banner. Empty live lists stay empty.
- Fixture mode shows its indicator and banner on every page, and the drawer names the synthetic source. Unit tests confirm it makes no network calls and uses the same contract.
- Simulated live failures showed errors with "Source: Live" and never fixture data.
- Switching the backend from fixture to simulated live while the page was open discarded the fixture records.

## 10. Security review findings

No credential exposure was found.

- Credentials are used only by the backend. The single client `fetch` targets relative `/api` paths.
- A pattern scan of 63 client source and build files found no Odoo settings, direct Odoo paths, or key-like values. This was a pattern check and did not compare against the real key.
- `npm run verify:live` found no key or host in contact and order responses. It does not cover invoices or health, which were pattern-checked in browser traffic and covered by mocked tests.
- Server logs contain only startup status and the type of unexpected errors.
- Models, methods, fields, filters, sorting, and paging are allowlisted. Unknown parameters and write methods are rejected.
- Both servers listen on loopback only, and there is no deployment configuration.
- `.gitignore` excludes `.env` files. There is no git repository, so tracking and history could not be checked.
- The API has no authentication, and the permissions of the Odoo key are unknown.

## 11. Automated test results

| Run | Result |
|---|---|
| Before changes | 132 passed in 8 files |
| After changes | 139 passed in 8 files |

Most requested cases already existed. The seven new tests cover empty customer results, explicit nulls, a missing sales model, contract parity between modes, missing invoice values, and the two connection-state fixes. There are no automated frontend tests, and no coverage percentage was measured.

## 12. Build and lint results

| Command | Result |
|---|---|
| `npm test` | Passed |
| `npm run lint` | Passed |
| `npm run format:check` | Passed |
| `npm run build` | Passed |
| `npm run verify:live` | Passed |
| `npm run dev:live`, `npm run dev:fixture` | Both servers started |
| `npm run dev` | Client started. Backend stopped because `DATA_MODE` is not set. |
| Backend build | Not applicable |

## 13. Bugs identified and resolved

No P1 defects were found.

| ID | Description | Component | Severity | Root cause | Fix | Retest |
|---|---|---|---|---|---|---|
| D-01 | Header stayed "Live Odoo" after Odoo rejected credentials on Finance | `server/src/odoo/adapter.js` | P2 | Every invoice failure was isolated from connection state | An authentication failure now marks Odoo unavailable until a read succeeds | Passed |
| D-02 | "Not verified" after a successful invoice read following a backend restart | `server/src/odoo/adapter.js` | P3 | Invoice reads never confirmed the connection | A successful invoice read confirms an unchecked connection | Passed |
| D-03 | Refresh did not restore Finance after a temporary failure | `App.jsx`, `useConnectionStatus.js` | P3 | The failed probe was excluded from refresh | Manual refresh retries probes that failed temporarily | Passed |
| D-04 | "Not counted above" seemed to apply to the invoice count, which includes all states | `OverviewPage.jsx`, `records.js` | P3 | Note predated the invoice card | Note names the affected counts and the invoice scope | Passed |
| D-05 | "All accessible contacts" shown while customer-only results loaded or failed | `CustomersPage.jsx` | P3 | Default description used without a response | Neutral description until results arrive | Passed |
| D-06 | A drawer opened on stale data does not repeat the stale warning | `DetailDrawer.jsx` | P4 | Warning exists only on the page | Deferred. The drawer shows the retrieval time. | Open |
| D-07 | `capabilities.finance` can remain true after a core outage | `server/src/odoo/adapter.js` | P4 | Finance flag is tracked separately | Deferred. Any later invoice request reports its own error. | Open |

## 14. Remaining issues and limitations

- No live quotations, orders, or invoices were visible, so their populated display rests on fixture and mocked data.
- Records have not been compared with the Odoo UI.
- Live customer-only filtering returns nothing, and live paging through the UI needs more than five records.
- Odoo version, edition, company scope, and key permissions remain unconfirmed, as reported in earlier sprints.
- `npm run dev` needs `DATA_MODE` in `server/.env`. Use `npm run dev:live` or `npm run dev:fixture`.
- Counts cover at most 50 records per model, sorting covers the current page, and there are no totals.
- Draft invoices show the payment status and outstanding amount returned by Odoo, although drafts are not booked. Invoices have no detail drawer.
- If the first invoice request is denied, Finance is hidden without explanation and a direct link opens Overview.
- Timeouts and server errors on invoices alone do not change the header status. The page still shows the error.
- Testing used Chromium only, without a screen reader.

## 15. Client demonstration readiness

**Ready for limited live Odoo demonstration.**

Live mode can show a working Odoo connection, two real contacts, contact search and details, and genuine empty states for orders and invoices. It cannot currently show a live quotation, order, or invoice. Populated views require fixture mode, presented clearly as synthetic data.

## 16. Sprint 6 prerequisites

1. Explicit approval to start Sprint 6.
2. A decision on whether to demo the limited live view, fixture mode, or both.
3. For a fuller live demo, synthetic quotations and optionally invoices created in Odoo by the developer, followed by a recheck.
4. A manual comparison of one record between the Odoo UI and the dashboard.
5. Optionally set `DATA_MODE` in `server/.env`, and free port 5173 from other applications.

## Test matrix

| Test ID | Test scenario | Expected result | Actual result | Status |
|---|---|---|---|---|
| BE-01 | GET /api/health | 200 with status, source, checkedAt, capabilities, odoo, message | As expected in both modes | Passed |
| BE-02 | GET /api/customers | 200 with normalized contacts and complete metadata | 2 live and 6 fixture records, exact shape | Passed |
| BE-03 | GET /api/orders | 200 with normalized orders and complete metadata | 0 live and 6 fixture records, exact shape | Passed |
| BE-04 | GET /api/invoices | 200 with normalized customer invoices and complete metadata | 0 live and 4 fixture records, exact shape | Passed |
| BE-05 | Pagination parameters | Stable, non-overlapping pages; correct offset and hasMore | limit=1 pages matched the full list; page=100&limit=50 accepted | Passed |
| BE-06 | Search and filter parameters | Only matching records returned | Fixture results matched; live queries accepted | Passed |
| BE-07 | Empty list responses | 200 with an empty array and valid metadata | No-match searches returned 200 and an empty list in both modes | Passed |
| BE-08 | Invalid or unknown parameters | 400 INVALID_QUERY with a fixed message | 37 invalid requests rejected in each mode | Passed |
| BE-09 | Unknown routes and write methods | 404 NOT_FOUND in the error format | Unknown routes and 16 write requests returned 404 | Passed |
| BE-10 | Upstream failures at route level | Structured safe errors; other models keep working | Mocked 401, 403, 404, 500, timeout, and malformed responses handled | Passed |
| NM-01 | Missing and null fields | null values or explicit placeholders, never zero | false, null, and absent values covered by unit tests | Passed |
| NM-02 | Relational fields | Many2one id and display name extracted | Tuple and object forms covered; live country resolved | Passed |
| NM-03 | Order states and currencies | Known states labeled, unknown passed through, currency preserved | Unit tests and fixture currencies USD, EUR, INR | Passed |
| NM-04 | Invoice normalization | Customer invoices only; state and payment state separate | Other move types rejected; fields kept separate | Passed |
| LV-01 | npm run verify:live | Successful live reads with valid shapes | 2 contacts, 0 orders, valid shapes | Passed |
| LV-02 | Live health check | check=true reports a connected Odoo | state=connected | Passed |
| LV-03 | Live res.partner retrieval | Normalized contacts with source live | 2 contacts; empty phone and country handled | Passed |
| LV-04 | Live sale.order access | 200 with source live, even when empty | 200 with 0 records | Passed |
| LV-05 | Live account.move access | 200 with source live and finance capability | 200 with 0 records; finance=true | Passed |
| LV-06 | Live search, filters, scope, and paging | Odoo accepts the queries and results are consistent | Contact search and second page worked; scope=customers and all order and invoice filters returned 0 | Passed |
| LV-07 | Populated live order mapping | A real order shows reference, customer, date, state, amount, currency | No live orders visible | Blocked |
| LV-08 | Populated live invoice mapping | A real invoice shows state, payment status, amounts, currency | No live customer invoices visible | Blocked |
| XC-01 | Compare a contact with the Odoo UI | Name and other visible fields match | No signed-in Odoo session available | Not verified |
| XC-02 | Compare an order with the Odoo UI | Reference, customer, date, status, amount, currency match | No Odoo session and no live orders | Not verified |
| XC-03 | Compare an invoice with the Odoo UI | Reference, state, payment status, total, outstanding match | No Odoo session and no live invoices | Not verified |
| MD-01 | Live mode labeling | Live Odoo indicator, no fixture banner, source in drawer | As expected | Passed |
| MD-02 | Fixture mode labeling | Fixture indicator and banner on every page, source in drawer | Banner present on all four pages | Passed |
| MD-03 | Fixture independence | Fixture mode makes no Odoo calls and uses the same contract | Unit tests confirm no fetch calls and identical keys | Passed |
| MD-04 | No silent fallback | Failed live requests show errors and keep the live source | Simulated failures kept the live source | Passed |
| MD-05 | Source change while open | Cached records from the other source are discarded | Simulated switch from fixture to live discarded fixture data | Passed |
| OV-01 | KPI values and sample labels | Counts match loaded records and are labeled as a sample | Counts 6, 3, 2, 4 (fixture) and 2, 0, 0, 0 (live); invoice scope now stated (D-04) | Fixed and retested |
| OV-02 | Cancelled and unknown orders | Excluded from KPIs and disclosed | Excluded and disclosed in fixture and simulation | Passed |
| OV-03 | Status breakdown | Counts per state match; hidden when empty | 1, 2, 2, 1 in fixture; hidden when live list was empty | Passed |
| OV-04 | Recent records and links | At most five rows in the stated order; links navigate | Five rows each; links and browser back worked | Passed |
| OV-05 | Refresh and timestamp | Timestamp advances; one request per visible list | Three requests on Overview even with a double click; filtered list refreshed exactly | Passed |
| OR-01 | Order table and currencies | All columns render; each amount in its own currency | USD, EUR, INR formatted separately; no combined total | Passed |
| OR-02 | Order search | Matches reference or customer after debounce | One request after typing; both fields matched | Passed |
| OR-03 | Order status filter | Each status shows only matching rows | All four statuses correct | Passed |
| OR-04 | Order pagination | Next, previous, size, disabled ends, reset on filter | As expected; empty later page handled in simulation | Passed |
| OR-05 | Order sorting | Page-local sorting with a note and reset | Ascending, descending, aria-sort, and reset worked | Passed |
| OR-06 | Filtered empty state and clearing | Distinct message and working clear actions | Toolbar and empty-state actions worked | Passed |
| CU-01 | Contact table and labels | Labeled Contacts by default; missing values marked | As expected in both modes | Passed |
| CU-02 | Contact search and scope | Search by name or email; scope changes labels after response | 4 fixture customers; pending scope no longer described as all contacts (D-05) | Fixed and retested |
| CU-03 | Contact pagination | Paging works | Second fixture page showed the sixth contact | Passed |
| FN-01 | Invoice table | Separate state and payment status; total and outstanding in native currency | Fixture and simulated invoices rendered correctly | Passed |
| FN-02 | Invoice search, filter, pagination | Controls work | Filters in fixture; paging in simulation | Passed |
| FN-03 | Finance unavailable | No broken Finance view; core views unaffected | Hidden when denied; refresh retries temporary failures (D-03) | Fixed and retested |
| DR-01 | Order detail drawer | All loaded fields and source shown | All fields matched the row | Passed |
| DR-02 | Contact detail drawer | All loaded fields shown; missing read Not available | As expected in both modes | Passed |
| DR-03 | Drawer closing and focus | Button, Escape, and backdrop close it; focus returns | All three methods worked | Passed |
| ST-01 | Loading state | Skeletons and no temporary values | Simulated delay showed skeletons and no numbers | Passed |
| ST-02 | Empty live results | Empty message while still connected | Live Odoo remained connected | Passed |
| ST-03 | Authentication and permission errors | Safe messages without upstream detail | Safe messages; invoice 401 now updates the header (D-01) | Fixed and retested |
| ST-04 | Timeout and missing model | Safe message and retry | Simulated timeout, 404, 500, network, and malformed cases | Passed |
| ST-05 | Backend unreachable | Backend unavailable shown; recovery works | Outage and recovery observed | Passed |
| ST-06 | Retry behavior | Manual retry works; no automatic loop | No extra calls while idle; one backend retry for 5xx only | Passed |
| ST-07 | Failed refresh | Data marked stale; timestamp unchanged | Stale warning and unchanged timestamp; header correct after backend restart (D-02) | Fixed and retested |
| RS-01 | 1440x900 layout | No overflow, clipping, or overlap | All pages and drawers; no table scrolling needed in fixture | Passed |
| RS-02 | 1280x800 layout | No overflow, clipping, or overlap | All pages and drawers; no table scrolling needed in fixture | Passed |
| RS-03 | 768x1024 layout | Navigation drawer works; no page overflow | Drawer navigation worked; wide tables scroll inside cards | Passed |
| RS-04 | 390x844 layout | Tables scroll inside cards; drawers and controls usable | No page overflow; drawer fills the screen | Passed |
| RS-05 | Loading and error states on mobile | Readable and contained | Loading, error, and stale states contained at 390px | Passed |
| RS-06 | Keyboard and accessible names | Controls reachable and named; skip link works | Skip link, Enter, focus containment, and names verified | Passed |
| RS-07 | Console health | No unexpected console errors | No errors in live or fixture; no exceptions in simulation | Passed |
| SC-01 | Credentials stay on the server | No Odoo config or key patterns in client source or bundle | No pattern matches in 63 client files | Passed |
| SC-02 | Browser traffic | Only same-origin /api requests; no credentials | Same-origin only; no auth headers or credential patterns | Passed |
| SC-03 | Live response exposure | verify:live exposure check passes | Passed for contacts and orders | Passed |
| SC-04 | Logs and error output | No secrets or raw upstream errors | Code review, mocked leak tests, and dev logs clean | Passed |
| SC-05 | Allowlist and proxy prevention | Unapproved models, methods, fields, filters blocked | Unit tests and rejected query parameters | Passed |
| SC-06 | Read-only and local only | No write operations; loopback binding; no deployment config | Backend on 127.0.0.1, client on loopback, no deployment files | Passed |
| SC-07 | Environment file exclusion | server/.env is ignored by git rules | git check-ignore confirmed the rule in a scratch repository | Passed |
| SC-08 | Git tracking and history | No committed secrets | Project is not a git repository | Not applicable |
| BD-01 | npm test | All tests pass | 139 passed in 8 files | Passed |
| BD-02 | npm run lint | Exit code 0 | Exit 0 | Passed |
| BD-03 | npm run format:check | Exit code 0 | Exit 0 | Passed |
| BD-04 | npm run build | Exit code 0 | Exit 0 | Passed |
| BD-05 | Backend build | Exit code 0 | No backend build step | Not applicable |
| BD-06 | Startup with dev:live and dev:fixture | Both servers start in the chosen mode | Both started | Passed |
| BD-07 | Startup with npm run dev | Both servers start | Client starts; backend requires DATA_MODE in server/.env | Blocked |
