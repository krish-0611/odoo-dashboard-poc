# Backend API Contract

Browser consumes only relative endpoints. GET requests only in core POC. JSON responses, no upstream secrets/raw stack traces.

## Shared response
```json
{
  "data": [],
  "meta": {
    "source": "live",
    "fetchedAt": "2026-12-29T10:00:00Z",
    "limit": 20,
    "offset": 0,
    "hasMore": false
  }
}
```
Use ISO fetch time only upon success. Fixture source must always equal "fixture", with a visible banner. List endpoints fetch limit+1 (within enforced bounds) to determine hasMore and return requested page. Optional query parameters: page (>=1), limit (1–50; default 20), q (trim, <=100 chars), status (fixed enum); validate via zod. Use stable sort and allowlisted domain operators; do not accept a raw model, method, domain, URL or field selection. Search by actual supported fields (name/reference, customer name where verified). Implement query on server if practical; otherwise clearly label filter as current loaded sample. Status filters reflect model values and must never imply shipment status.

| Path | Response data | Purpose |
|---|---|---|
| GET /api/health | {status,source,checkedAt,capabilities:{contacts,sales,finance},message} | Check authenticated read & feature access, no key or raw DB metadata |
| GET /api/overview | {sampleSize,quoteCount,orderCount,customerCountLoaded,invoiceCountLoaded,outstandingByCurrency,recentOrders} | Count within bounded retrieved sample only; null for unavailable metric. No cross-currency aggregate. |
| GET /api/orders?page=1&limit=20&q=&status= | array of Order | Browse quotations and orders |
| GET /api/customers?page=1&limit=20&q= | array of Customer | Browse verified scoped contacts/customers |
| GET /api/invoices?page=1&limit=20&q=&status= | array of Invoice | Optional; 403 or 501 feature unavailable as appropriate |
| GET /api/orders/:id | Order | Optional if drawer needs full details; otherwise use already loaded row |

## Normalized types
Order: {id:number, reference:string, customerId:number|null, customerName:string|null, date:string|null, state:string, statusLabel:string, total:number|null, currency:string|null}
Customer: {id:number,name:string,email:string|null,phone:string|null,country:string|null}
Invoice: {id:number,reference:string,customerName:string|null,invoiceDate:string|null,dueDate:string|null,state:string,paymentState:string|null,total:number|null,residual:number|null,currency:string|null}
Overview: query bounded latest records (e.g. max 50 per model). Define quoteCount as draft/sent, orderCount as sale, exclude canceled from both. recentOrders is latest 5 across states. Invoice outstanding: only posted customer invoices with residual > 0, grouped by currency, within sample. Unavailable invoice data is null not zero. Do not claim accounts-receivable balance totals for entire company.

## Failure contract
```json
{"error":{"code":"ODOO_UNAVAILABLE","message":"Could not reach the configured Odoo demo. Try again."}}
```
400 invalid inputs; 401/403 upstream auth/access failure (do not relay upstream HTML); 404 record missing; 502 invalid/malformed upstream or upstream failure; 503 feature/connection unavailable; 504 timeout. Never silently return fixture data for a failed live call. Local fixture mode is deliberately selected from server configuration; health must make this clear. A partial overview may return null module metrics and per-module warnings, not fabricated values.
