# Testing, Evidence and Client Demo

## Test matrix
| ID | Scenario | Expected |
|---|---|---|
| T01 | Valid demo Odoo config, read contact/order | /health confirms authenticated access; values match Odoo |
| T02 | Invalid/missing key or restricted plan | Safe error, no secret, no automatic fixture switch |
| T03 | Upstream timeout/5xx | Limited read retry; clear status/retry; UI remains usable |
| T04 | Unauthorized model or missing Accounting | Other views still work; Finance unavailable with reason |
| T05 | False many2one, missing values, unknown state | Null/fallback label; no crash or false data |
| T06 | Multi-currency rows | Native currency per row; no combined total |
| T07 | List params/filter/pagination | Validated, stable results; reject invalid bounded params |
| T08 | Search/filter, row drawer, refresh | Browser responds, values and timestamp reflect actual successful fetch |
| T09 | Empty result/loading/failure | Distinct accessible states, retry button where useful |
| T10 | Desktop/mobile + keyboard | No clipped content/page overflow; accessible controls, Esc/focus restore |
| T11 | Fixture mode | Persistent fixture label on all views; distinct metadata |
| T12 | Secrets inspection | Browser source/network, git diff, screenshots and logs contain no key |
| T13 | npm build/tests | Successful command exits; actual failure documented if any |
| T14 | Optional sandbox write (only separately authorized) | Dedicated synthetic contact field updated/read back/restored; no posted invoice or production writes |

## Browser test procedure (Cursor)
- Start local dev server as described in README. Use browser capability/Playwright when installed and allowed; if absent, manually ask user to open local dashboard and document actual test coverage.
- Use the authorized Odoo trial session (or explicitly provided test login); user handles login/credential prompts, enter secrets through secure local configuration, never paste credential into source or recording.
- In Odoo native UI select a synthetic contact and quotation ID/reference. Record sanitized reference and values (no PII); open localhost app, navigate to matching records, compare. Refresh and verify latest fetch status. Do not take screenshots containing API tokens or real customer data.
- Run browser viewport checks and verify filters/detail drawer/error/fixture. For live failure simulate safely via adapter mocks or temporarily remove test config; restore config securely. 
- Capture sanitized screenshots if useful: overview, quotation detail, mobile, explicit fixture/unavailable mode. Store only local evidence. State precisely which checks passed/failed/not attempted. Do not claim browser tests without actually running them.

## 3-minute client demonstration
1. Explain: Odoo is the customer-controlled operational/accounting backbone; external React/AI dashboard is the user-facing layer.
2. Open authorized Odoo test database and show one sample customer and quotation.
3. Open dashboard. Show Live Odoo status and matching records/values; refresh and search. Demonstrate details. If Finance works, show invoice status from Odoo.
4. If fixture only, state it upfront and explain the pending live API entitlement/key setup. Do not present it as actual synced data.
5. Show future flow: enquiry -> AI extraction -> pricing -> approval -> controlled Odoo record; the production M7 additionally sets up new Odoo, migrates agreed historical records, validates balances and links, and provides reconciliation/handover.
6. State limitations: no production integration, migration, accounting certification, AI, or complete ERP in this POC. Ask customer to approve sandbox access and provide exports/data mapping for the larger M7.

## Handover checklist
README exact commands, Node version, env examples, sample/fixture labeling, sanitized test results, actual instance/API mode, verified model list, limitations, no credentials in repo, git diff reviewed. Optional key rotation/revocation after demo. Retain no unauthorized client data.
