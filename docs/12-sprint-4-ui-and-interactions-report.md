# Sprint 4 Report: Professional UI and Interactions

**Status:** Complete, including the optional Finance page and status breakdown.
**Date:** 2026-12-29
**Live integration:** Verified in the browser for contacts and for empty order and invoice lists. Populated live orders and invoices have not been observed.

This report contains no credentials, instance addresses, database names, or customer data. Screenshots show fixture data only.

## 1. Sprint objective

Turn the Sprint 3 dashboard into a polished, interactive application for a client demonstration, while keeping the existing read-only Odoo integration.

## 2. Existing functionality reused

- The Express gateway, its adapters, and the existing `q`, `status`, `scope`, `page`, and `limit` parameters. The contact and order endpoints are unchanged.
- The client API layer, React Query setup, hash routing, and the rule that discards cached data from another source.
- The design tokens, which already matched the requested palette, and the existing layout and components.
- The KPI calculations and sample labels.
- No dependencies were installed.

## 3. UI/UX improvements

The review before changes found a repeated page title, two badges saying the same thing, a header that wrapped awkwardly near 900px, a tall mobile header, a warning style on "Sent", and spinners in tables.

- **Design system:** shared styles for inputs, selects, compact and disabled buttons, skeletons, and drawers, plus an info tone for "Quotation sent".
- **Sidebar:** a clearer brand, a stronger active state, and a drawer on screens up to 960px.
- **Header:** one page title with its description. One indicator shows source and connection together. A separate source badge appears only when they differ, such as "Source: Live" with "Odoo unavailable".
- **Overview:** restyled KPI cards, clearer links, and an optional status breakdown of the loaded orders. The breakdown is hidden when no orders are loaded. Contacts remain alphabetical because they have no date.
- **Tables and states:** row hover, skeleton rows, and consistent empty and error panels.
- **Accessibility:** a skip-to-content control, labeled fields, descriptive button names, visible focus, `aria-sort`, and text with every status color.

### Refresh and connection

- Refresh reloads the exact page and filters on screen and ignores repeated clicks. Other cached pages reload when next opened.
- "Disconnected" is now "Backend unavailable" or "Odoo unavailable".
- The timestamp changes only after a success. If a new filter fails, the last success on that page stays visible.
- Earlier results stay on screen under an out-of-date warning. Live failures never switch to fixture data.

## 4. Updated pages and components

Pages: `OverviewPage`, `OrdersPage`, and `CustomersPage` were updated, and `FinancePage` was added.

Created under `client/src/`:

| File | Purpose |
|---|---|
| `components/FilterToolbar` | Debounced search and select filters |
| `components/Pagination` | Previous, next, and page size |
| `components/DetailDrawer` | Read-only record details |
| `components/StatusBreakdown` | Order counts by status |
| `hooks/useListControls` | Search, filter, and page state |
| `hooks/useModal` | Native dialog behavior and focus restoration |
| `hooks/useInvoices`, `api/invoices` | Invoice data |

Updated under `client/src/`: `App`, `main` (stylesheet order), `AppShell`, `Sidebar`, `Header`, `Card` styles, `KpiCard`, `DataTable`, `OrdersSection`, `ContactsSection`, `QuerySection`, `StatePanel`, `StatusBadge`, `useListQuery`, `useConnectionStatus`, `queryClient` (comment), `format`, `records`, `routes`, `tokens.css`, and `global.css`.

## 5. Search and filtering

- Search uses the backend `q` parameter, waits 400ms after typing stops, and accepts up to 100 characters. Enter applies it immediately.
- Orders and invoices match reference or customer. Contacts match name or email, as the backend does.
- Order status: All records, Draft (`draft`), Quotation sent (`sent`), Sales order (`sale`), Cancelled (`cancel`).
- The Customers page shows all accessible contacts by default and calls them "Contacts". "Customers only" uses `scope=customers`, and labels change only after the response confirms it. If that request fails, "Show all contacts" is offered.
- An empty filtered result offers a way to clear the filters.
- Filters persist while moving between pages and reset on reload.
- **Sorting:** Reference and Order date reorder only the current page, and a note above the table says so. The backend has no sort parameter.

## 6. Pagination

- Previous, "Page N", Next, and a range such as "Records 1 to 5", all from backend metadata. No total is shown because the backend gives none.
- Page sizes are 5, 10, 20 (default), and 50. The size of 5 makes paging demonstrable with the six fixture records.
- Next is disabled when `hasMore` is false or at page 100. Changing a filter or size returns to page 1.
- The controls are hidden when the first page is empty.

## 7. Record details

- Opened from the reference or name, or from the "View" button.
- Shows the loaded record in groups, with its data source and retrieval time. Missing values read "Not available". The order ID is labeled "Odoo record ID" in live mode and "Record ID" in fixture mode.
- Built on the native `<dialog>`. It closes with the button, Escape, or a click outside, and returns focus to the control that opened it.
- There are no edit actions and no new detail endpoint. Invoices have no drawer.

## 8. Responsive design

- Up to 960px, the sidebar becomes a drawer.
- Four KPI cards form two columns up to 1200px, and all cards stack up to 640px.
- Up to 768px, header status moves below the title. Filters stack on phones.
- Wide tables scroll inside their card. The detail drawer fills the screen on phones.

## 9. Optional Finance integration

**Implemented.** A one-off read-only `search_read` on `account.move`, filtered to `move_type = out_invoice` and requesting all eleven candidate fields, returned HTTP 200 with 0 records.

- `GET /api/invoices` accepts `page`, `limit`, `q`, and `status` (`draft`, `posted`, `cancel`) and returns the `Invoice` shape from `docs/04`.
- The allowlist requires the customer-invoice filter on every `account.move` query, and responses of another type are rejected. Only `search_read` is allowed.
- Invoices are ordered newest created first. Drafts without a number show "(No reference)".
- The page shows invoice state and payment status separately. Amounts are never summed.
- After the live connection succeeds, the client makes one invoice request. Finance and its KPI appear only once `capabilities.finance` is true. If a later request fails, the page stays and shows the error.
- Invoice failures do not change the core connection state, and `?check=true` still probes only the two core models.
- Fixture mode has four synthetic invoices.

Backend files created: `services/invoices.js`, `routes/invoices.js`, `tests/invoices.test.js`. Modified: `allowlist.js`, `adapter.js`, `schemas.js`, `normalize.js`, `fixture.js`, `demo.json`, `query.js`, `routes/index.js`, `tests/routes.test.js`.

## 10. Browser verification

Checks ran in the editor's built-in browser and through a temporary script in headless Chrome.

| Check | Method | Result |
|---|---|---|
| Navigation and KPI values | Fixture (6, 3, 2, 4) and live (2, 0, 0, 0) | Passed |
| Live and fixture indicators | Both modes | Passed |
| Order search, debounce, all statuses, sorting, clear filters | Fixture | Passed |
| Page size, next, previous, disabled ends | Fixture | Passed |
| Contact search, clear, and customer scope | Both modes | Passed |
| Order drawer, Escape, focus restoration | Fixture | Passed |
| Contact drawer and missing values | Both modes | Passed |
| Refresh updates the timestamp; one request for the filtered list | Timestamp in both, request count in fixture | Passed |
| Successful empty order and invoice lists | Live | Passed |
| Finance page | Both modes; filter in fixture | Passed |
| No page overflow on any page at 1440, 1280, 768, 390px | Both modes | Passed |
| Navigation drawer and detail drawer fit | Both modes | Passed |
| No console errors; only local requests | Both modes | Passed |
| Backend outage, stale data, unchanged timestamp, recovery | Backend stopped and restarted | Passed |
| Skeleton, busy refresh, failed filter, retry, unavailable customer filter, hidden Finance, "Odoo unavailable" | Simulated in the browser | Passed |

The visual review led to a denser invoice table that fits at 1280px, a two-by-two KPI layout on medium screens, and a tighter mobile toolbar.

![Overview in fixture mode](../evidence/sprint4-overview-fixture.png)

![Quotations and orders in fixture mode](../evidence/sprint4-orders-fixture.png)

![Order details in fixture mode](../evidence/sprint4-order-detail-fixture.png)

![Finance in fixture mode](../evidence/sprint4-finance-fixture.png)

![Orders on mobile in fixture mode](../evidence/sprint4-orders-mobile-fixture.png)

![Contact details on mobile in fixture mode](../evidence/sprint4-detail-mobile-fixture.png)

## 11. Build and test results

- `npm run build`, `npm run lint`, and `npm run format:check`: passed.
- `npm test`: 132 backend tests passed in 8 files, 13 of them new for invoices.
- There are no automated frontend tests.
- `npm run verify:live`: 2 contacts, 0 orders, valid shapes, and the credential exposure check passed.
- The client bundle contains no Odoo configuration names, `VITE_` variables, or direct Odoo paths. `server/.env` was not opened, and no Odoo records were changed.

## 12. Known limitations

- **Unverified live:** populated orders and invoices, matching order searches, and paging through the UI, which needs more than five live records. A direct API call with `limit=1` did return a second page of contacts.
- `scope=customers` works live but returns no records.
- Sorting covers only the current page, and there are no total counts.
- KPIs and the breakdown cover at most 50 loaded records per model.
- `npm run verify:live` does not cover invoices.
- If the first invoice request fails, Finance stays hidden until the app is reloaded.
- Records have not been compared with the Odoo UI. Testing covered Chromium only, without a screen reader.
- `npm run dev` needs `DATA_MODE` in `server/.env`.

## 13. Sprint 5 prerequisites

1. Explicit approval to start Sprint 5.
2. At least one quotation or order, and ideally one customer invoice, visible to the integration user in Odoo.
3. Access to the Odoo UI to compare records.
4. A decision on whether to add automated frontend or browser tests.
