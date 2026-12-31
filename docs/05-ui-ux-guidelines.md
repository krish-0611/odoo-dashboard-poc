# Professional Dashboard UI and UX Specification

## Design goal
An original enterprise logistics workspace, visually distinct from Odoo and World Freight ERP. No external vendor logos, screenshots, copied layouts, or decorative fake data. Design for freight pricing/operations managers who need to quickly find quotations, customer records and invoice status. Keep the experience cohesive, restrained and data-led. No generic landing page or authentication screen for a local POC.

## Visual system
- Neutral canvas #F5F7FA, white cards, dark navy #14233B sidebar, primary blue #2563EB, text #17243B, muted #65748A, border #E2E8F0.
- Green for connected/success, amber for attention, slate for draft, red for actual errors/cancelled; always combine text + color. Visible focus ring; AA contrast on text and controls.
- System font or local Inter if available; readable 14px body, 13px table labels, 24–28px page title, 28–34px KPI figures. 8px spacing scale, soft 10–12px radii, subtle borders, minimal shadows.
- Desktop: 220–240px left navigation; top header with current view, source indicator, refresh and connection status. Content max width ~1440px; generous 24–32px margins. Compact navigation drawer at narrow widths; cards flow 4/2/1 columns; table scrolls within its region on phones, not entire page.
- Icons: lucide-react; no need for illustrations or external images on a data dashboard. No animations except subtle loading/transition, respect prefers-reduced-motion.

## Layout wireframe (not a vendor UI)
```text
+-----------------+------------------------------------------------------+
| Freight Desk    | Overview                [Live Odoo / Fixture] [↻]  |
|                 | Last successful fetch: actual timestamp             |
| Overview        | [Quotes] [Sales orders] [Customers] [Invoices*]     |
| Quotations      | Within loaded sample; actual accessible records     |
| Customers       | Recent quotations & orders                          |
| Finance*        | [Search reference/customer] [Status filter]        |
|                 | Ref | Customer | Date | Status | Value | Details   |
|                 | ...                                                  |
|                 | [Previous] [Page N] [Next]                           |
+-----------------+------------------------------------------------------+
```
Finance optional, label unavailable with reason instead of dead-end route. No invented trend percentage, financial KPI, map, shipment count or status. If chart is added, show actual quote/order counts within sample, not dummy trend. Use semantic labels.

## Views / interactions
**Overview**: four KPI cards for bounded loaded sample; unavailable metric displays "Unavailable". Recent records table with clickable ref/row. Optional invoice residual by currency. Refresh fetches actual source; show when it succeeded. All KPI labels include sample context. 
**Quotations & Orders**: reference, customer, date, state chip, currency+amount, details action. Search by reference/customer, status filters All/Draft/Sent/Sales order/Cancelled. Stable pagination. Empty state gives useful explanation; clear filters action. Row detail drawer displays full known normalized record and source. No approve/send/post buttons.
**Customers**: name, contact email/phone (sandbox only), country, details. If customer_rank filter unavailable, title Contacts and explain source. Search + pagination.
**Finance**: invoice reference, customer, date, payment status, total and due in native currency. Distinguish posting state/payment state; no edit/action. If unavailable show the installed-app/permission check as actionable next step.
**Detail drawer**: use dialog semantics, keyboard Esc to close, focus restore, accessible labels and responsive sizing. Prefer native dialog if practical.
**States**: connection badge starts Checking, becomes Live Odoo (only after successful authenticated read), Fixture mode (persistent prominent banner), or Disconnected. Loading skeletons; error with retry; empty results separate from errors; retained data if shown must be clearly marked stale with original timestamp. Clear validation messages.
**Accessibility**: buttons with descriptive names, semantic headings/tables, keyboard navigation, focus visible, readable contrast, status indicators with text; avoid icon-only unlabeled actions.

## Browser verification
Desktop ~1440×900, laptop ~1280×800, mobile ~390×844. Check typography, clipped text, table overflow contained, toolbar wraps, no broken layouts, no layout shift on loading, error state, search, status filters, details, refresh, keyboard focus/escape. Do not add nonfunctional actions just to look complete.
