# Freight Operations Dashboard — POC Requirements
**Scope:** 4–5 hours; a working integration demonstration, not a finished ERP.

## Business context
The customer currently subscribes to World Freight ERP. Their target is a customer-controlled Odoo environment with selected applications, historical operational/accounting data migrated from the incumbent, and a separate custom React/AI operational interface (M1–M6). Odoo should remain the canonical source of agreed business and accounting records; the future application database handles intake, extraction, approvals, workflow state, audit and mappings. The vendor's public site is a functional reference only, not a design to copy. Its internal schema, custom modules and migration/export rights have not been verified.

## POC objective
Show a client that a standalone, professional logistics dashboard can securely retrieve actual customer and quotation/sales records from their Odoo demo instance. Demonstrate an invoice view if Accounting/Invoicing and permissions are available. Show the same reference in Odoo and the custom dashboard, with an explicit live connection indicator.

## Must have
- One responsive application shell: Overview, Quotations & Orders, Customers; Finance (Invoices) enabled if available. A single dashboard with real data, tab navigation and one row-detail drawer is sufficient.
- Live Odoo connectivity using an officially supported external API and a server-side credential. Verify the instance edition/version, database, installed apps and access before choosing protocol.
- At least two readable business models: `res.partner` and `sale.order`; if Sales is unavailable, agree another verified model rather than fabricate quotations. Finance is optional, using `account.move` customer invoices only.
- Search and status filters, a small paginated table, refresh button, source badge, last successful fetch and clear loading/error/empty states.
- KPI values computed from the actual returned records, explicitly labeled as within the loaded sample (not company-wide amounts). Do not aggregate unlike currencies.
- Safe detail view for selected rows. Include reference, customer, date, state, total and currency when returned; omit or label unavailable fields.
- Backend gateway, normalized responses, sample fixture mode as a separate explicitly labeled fallback, local setup instructions, tests and recorded validation evidence (without secrets).
- One client-facing demo script and an honest live/mock status at handover.

## Optional (only after all must-haves pass)
- Display recent customer invoices with amounts due and settlement status.
- Simple quote-status chart derived from loaded rows, or a visual status breakdown.
- With explicit approval, in an isolated disposable sandbox only, demonstrate a reversible update to one dedicated synthetic contact record (e.g. a labeled test reference), then verify through UI + API and restore the old value. A write is not required; do not enable arbitrary write endpoints. Never alter real or posted finance records.
- No AI integration is necessary to prove the data bridge. Future AI workflow is a diagram/talking point, not a fake working feature.

## Out of scope
Historical migration, production deployment, full freight/custom shipment models, customs documents, carrier tracking, invoice creation/posting, payment processing, accounting compliance configuration, VAT/e-invoicing certification, authentication/roles implementation, OCR, Graph/n8n integration, pricing, actual approval workflows, AI agents, multi-company operation, real client data, subscriptions/billing, Odoo module development, pixel-identical reproduction of another ERP.

## Acceptance
1. A verified live Odoo request returns records for the agreed models; IDs/reference and visible values match Odoo UI.
2. Browser renders those returned records, filters, details and refresh correctly. Errors are visible and never silently replaced with mock records.
3. API key is not in browser code, network requests from browser, logs, screenshots or git.
4. Empty or inaccessible modules are represented accurately; no fabricated operational statuses or monetary metrics.
5. Desktop and mobile breakpoints work, keyboard interactions and no horizontal page overflow.
6. Build passes, core tests pass, README and evidence describe actual result and unresolved issues.
7. If live access fails, deliver a demonstrable fixture mode and document the blocker. Mark live integration NOT VERIFIED; do not present fixture mode as successful integration.

## Assumptions / decisions to validate
Single company, single sandbox database, demo/synthetic records only, an authorized demo user, Sales and Contacts installed, sufficient external API plan/permissions. Invoicing is optional. No external API key has been supplied in this pack. The user will log in to their authorized Odoo trial and safely configure a server-side key. Do not purchase or change plans without authorization.
