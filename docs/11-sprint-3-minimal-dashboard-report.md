# Sprint 3 Report: Minimal Visible Dashboard

**Status:** Complete
**Date:** 2026-12-29
**Live integration:** Verified in the browser for contacts and for an empty order list. A populated live order has not been observed.

This report contains no credentials, instance addresses, database names, or customer data. Screenshots show fixture data only.

## 1. Sprint objective

Show that the independent React application can retrieve operational data from Odoo through the Express backend and display it in a functional dashboard.

## 2. Existing functionality reused

- The Express gateway, its live and fixture adapters, and all three endpoints. No backend code changed.
- The Vite `/api` proxy and the TanStack Query provider.
- `apiGet`, `ApiError`, and `fetchHealth`.
- `AppShell`, `StatePanel`, `StatusBadge`, the design tokens, and the CSS Modules conventions.
- No dependencies were installed.

Differences found before starting:

- `npm run dev` did not start the backend because `DATA_MODE` was not set. Testing used the existing `dev:live` and `dev:fixture` scripts.
- `apiGet` discarded `meta`, and React Query retried every failure.
- `/api/overview` does not exist, so counts are computed in the client.

## 3. Frontend components

All paths are under `client/src/`.

| Component | Purpose |
|---|---|
| `layouts/AppShell` (extended) | Layout, fixture banner, and page heading |
| `layouts/Sidebar` | Brand and the three navigation links |
| `layouts/Header` | Page title, status, source badge, timestamp, and refresh |
| `components/ConnectionIndicator` | Connection state with text and color |
| `components/Card` | Titled content card |
| `components/KpiCard` | Count with sample context, loading, unavailable, and stale states |
| `components/DataTable` | Column-driven table with an em dash for missing values |
| `components/StatePanel` (extended) | Loading, error, and empty states |
| `components/QuerySection` | Chooses the state for a list and shows the stale warning |
| `components/OrdersSection`, `ContactsSection` | Shared columns and empty messages |
| `components/StatusBadge` (unchanged) | Order and connection badges |

Navigation uses URL hashes through `hooks/useRoute.js`, so reload and back/forward work without a router. The old `StatusPage` and `useHealth` were replaced.

## 4. Pages

- **Overview** (`#/overview`): counts of contacts, quotations (`draft`, `sent`), and confirmed sales orders (`sale`). Every card states the size of the loaded sample and notes when more records exist. Cancelled and other states are excluded and mentioned below the cards. The page also lists the five newest orders and the first five contacts.
- **Quotations & Orders** (`#/orders`): Reference, Customer, Order date, Status, Total amount, and Currency. Each amount uses its own currency, and amounts are never summed. `draft` and `sent` appear as Draft and Sent because the backend calls both "Quotation". Unknown states keep the backend label.
- **Customers** (`#/customers`): Name, Email, Phone, and Country. The page uses the default `contacts` scope, labels the records "Contacts", and explains that the list is not limited to customers.

## 5. Backend endpoints consumed

| Endpoint | Use |
|---|---|
| `GET /api/health` | Connection state, without `check=true` |
| `GET /api/customers?limit=50` | Contacts |
| `GET /api/orders?limit=50` | Quotations and sales orders |

`apiGetList` in `api/client.js` keeps `meta` and rejects a non-array `data`, missing `meta`, or an unknown source. All pages share one cached request per endpoint.

## 6. React Query hooks

- `useCustomers` and `useOrders` share `useListQuery`, which exposes records, `meta`, loading, fetching, empty, error, stale, and refetch.
- `useConnectionStatus` combines health with the metadata of the lists on the current page.

`api/queryClient.js` disables automatic retries, polling, and refetching on focus or reconnect. Data stays fresh for five minutes. The backend still retries upstream 5xx errors once.

## 7. Connection status

Health is re-read after each data request settles, so no extra Odoo call is made.

| Indicator | Condition |
|---|---|
| Checking connection | Health is loading, or it is `not_checked` while data loads |
| Live Odoo | `source` is `live` and `odoo.state` is `connected` |
| Fixture mode | `source` is `fixture` |
| Disconnected | The backend is unreachable or `odoo.state` is `unavailable` |
| Not verified | `not_checked` while idle, or an unrecognized state |

- The source badge and fixture banner follow the `meta.source` of the loaded results. Health supplies the source only when there are none.
- Cached results from another source are discarded when the source changes.
- "Last updated" is the newest `meta.fetchedAt` on the page and does not change after a failure.
- Refresh reloads the lists on the current page. A failed live request never switches to fixture data.

## 8. Live and fixture verification

| Check | Live | Fixture |
|---|---|---|
| Indicator | Live Odoo | Fixture mode, with banner |
| Contacts | 2 | 6 |
| Quotations | 0 | 3 |
| Confirmed sales orders | 0 | 2 |
| Orders view | Empty state, still connected | 6 rows in USD, EUR, and INR |

The live contact rows matched a separate API response field by field. `npm run verify:live` also passed, including its credential exposure check. No Odoo records were modified.

## 9. Loading, error, and empty states

- **Loading:** a spinner and message in each section, and placeholders in the KPI cards.
- **Empty:** a successful empty list shows an explanation and a count of 0.
- **Error:** the backend's safe message and a "Try again" button. The affected KPI shows "Unavailable", and other sections keep working.
- **Stale:** after a failed refresh, earlier results remain under a warning with their original timestamp and a retry button.

## 10. Browser testing

Checks ran in the editor's built-in browser and in headless Chrome.

| Check | Method | Result |
|---|---|---|
| App load and sidebar navigation | Fixture and live | Passed |
| KPI values and tables | Fixture and live | Passed |
| Connection indicator and source labeling | Fixture and live | Passed |
| Refresh advances the timestamp | Fixture and live | Passed |
| No console errors or warnings; requests stay on the local origin | Fixture and live | Passed |
| No page overflow at 390px; tables scroll inside their card | Fixture and live | Passed |
| No page overflow at 1440px and 1280px | Fixture | Passed |
| Error, stale data, and recovery after retry | Backend stopped and restarted | Passed |
| Loading state | Observed during retry and simulated | Passed |
| Not verified, Odoo auth failure, partial access, `hasMore`, unknown state, null order fields, malformed responses, source change | Simulated responses in the browser | Passed |

![Overview in fixture mode](../evidence/sprint3-overview-fixture.png)

![Orders on a narrow screen in fixture mode](../evidence/sprint3-orders-mobile-fixture.png)

## 11. Build and test results

- `npm run build`: passed.
- `npm test`: 119 backend tests passed in 7 files.
- `npm run lint` and `npm run format:check`: passed.
- There are no automated frontend tests.
- The client source and bundle contain no Odoo configuration names, `VITE_` variables, or direct Odoo paths.

## 12. Known limitations

- Populated orders have been displayed only with fixture and simulated data.
- Each list shows at most 50 records, and counts cover only those.
- Customer-only filtering is unverified live, so all contacts are shown.
- Contacts have no creation date and are sorted by name, so the overview cannot show the most recent ones.
- Search, filters, pagination, detail views, charts, and invoices are not implemented.
- Narrow screens use wrapping top navigation instead of a drawer.
- Records have not been compared with the Odoo UI.
- `npm run dev` needs `DATA_MODE` in `server/.env`.

## 13. Sprint 4 prerequisites

1. Explicit approval to start Sprint 4.
2. At least one quotation or order visible to the integration user, to verify live order display.
3. Verification of live search, status filtering, paging, and `scope=customers`.
4. Passing `page`, `q`, and `status` through the list hooks. The overview should keep its own unfiltered sample.
5. A decision on whether to add automated frontend tests.
