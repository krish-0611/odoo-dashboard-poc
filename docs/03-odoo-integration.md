# Odoo Integration Playbook

## Step 0: confirm access (timebox 30 minutes)
1. Open https://www.odoo.com/trial and use the user's authorized existing session/database if available. Do not assume the public trial URL is the instance. If user action is needed, ask for it; never invent credentials or open production data.
2. Record only sanitized facts: instance base URL, confirmed version/edition, DB name, installed Sales/Contacts/Invoicing, company/currency, API entitlement and writable/read-only status. Confirm this is a demo/sandbox with no production data.
3. In Odoo UI verify contacts, quotations and invoices exist. If empty, ask permission to add a few clearly synthetic demo records through native Odoo UI; if that is not possible, show genuine empty states. Use only data the user is authorized to access.
4. External API for Odoo Online is plan-dependent (Custom in official docs; Standard and One App Free do not provide it). A logged-in trial is not proof of API access. Check actual entitlement with a small authenticated read. Do not upgrade or bypass restrictions. In hosted Odoo Online, custom Python addons are not generally the same hosting option as Odoo.sh/on-premise: choose target deployment separately for production.
5. Set up an expiring dedicated API key via authorized Odoo user's preferences/account security, with minimal read permissions. Ask the user to enter key directly into gitignored server/.env (do not request it in chat). Do not expose cookies/passwords or persist API key in screenshots/browser. Browser login alone does not authenticate the Node backend.
6. Execute a read probe and cross-check the retrieved reference manually inside Odoo. Record sanitized success/error. If blocked, switch explicitly to fixture mode and ask for an API-enabled sandbox; do not switch silently.
7. If available, inspect the instance's documented model API and field metadata. Use the live instance version's official docs, not guessed fields.

## Configuration
```dotenv
PORT=3001
DATA_MODE=live
ODOO_BASE_URL=https://your-authorized-demo.odoo.com
ODOO_DB=your-demo-database
ODOO_API_MODE=json2
ODOO_API_KEY=
# Legacy RPC only, if selected after version verification:
ODOO_USERNAME=
# Optional verified single-company filtering:
ODOO_COMPANY_ID=
```
.env.example must remain placeholder-only. Never use credentials or endpoints supplied by browser input. Restrict host to configured authorized HTTPS instance; no redirects to untrusted destinations, no arbitrary model/method/domain from frontend. Require explicit mode, fail clearly for missing configuration. Verify no key in logs and revoke demo key after use.

## Transport
For Odoo 19+ where JSON-2 is available, use POST `/json/2/<model>/<method>`. Headers: Authorization: bearer <server key>, Content-Type: application/json, X-Odoo-Database if needed. Example:
```json
{ "domain": [["state", "in", ["draft", "sent", "sale", "cancel"]]], "fields": ["id", "name", "partner_id", "date_order", "state", "amount_total", "currency_id"], "limit": 20, "offset": 0, "order": "date_order desc, id desc" }
```
Call fixed model `sale.order` with `search_read`. Confirm actual method signatures/field names on instance docs/metadata. For older compatible instance, use official /xmlrpc/2/common authenticate with DB + username + API key, then /xmlrpc/2/object execute_kw with allowlisted search_read and options; follow the version docs. Do not use legacy RPC for a current JSON-2-capable instance just because a browser session is present. Do not claim success when plan, permission or network fails. Timeout 10s, use bounded limit/offset (max 100), stable ordering; only retry transient timeouts/5xx on reads, once. Do not retry auth/permission errors. Keep raw upstream errors out of browser/logs (sanitize status and operation; never secrets).

## Model / field mapping (verify before coding)
| View | Model | Minimum fields | Mapping rules |
|---|---|---|---|
| Customers | res.partner | id,name,email,phone,customer_rank (if accessible),country_id | Prefer customer_rank > 0 when verified; otherwise label accessible Contacts, not customer-only. Use display text for many2one. Respect optional fields and permission. |
| Quotes/orders | sale.order | id,name,partner_id,date_order,state,amount_total,currency_id | Map draft/sent → Quotation; sale → Sales order; cancel → Cancelled; unknown state → as returned. These are NOT shipment jobs. |
| Finance (optional) | account.move | id,name,partner_id,invoice_date,invoice_date_due,state,payment_state,amount_total,amount_residual,currency_id,move_type | Filter move_type = out_invoice. State and payment_state are distinct. Draft entries aren't booked revenue; no posting button. |

Many2one can be [id, displayName], false, or version-specific representation: normalize based on observed shape. Missing fields are null, not zero. Use server-provided monetary amounts and currency labels; never sum across currencies. Use UTC ISO timestamps when known; preserve date-only values. Do not manufacture mode, origin, destination, BL/AWB, shipment status or tracking number from Sales orders. Future freight-specific fields require business mapping and potentially approved custom Odoo model/fields.

## Public references (checked for this plan)
- https://www.odoo.com/documentation/19.0/developer/reference/external_api.html
- https://www.odoo.com/documentation/19.0/developer/reference/external_rpc_api.html
- https://www.odoo.com/pricing (confirm plan & hosting)
- https://www.odoo.com/documentation/19.0/applications/essentials/export_import_data.html
- https://worldfreighterp.com/operations/ and https://worldfreighterp.com/accounting/ (public functional reference only)
No actual Odoo demo credentials or live account/model verification was performed in preparing this document.
