# M7 production milestone context (not POC implementation)

The client wants to leave their existing subscription-based World Freight ERP and configure their own Odoo environment. They want to retain roughly 2–2.5 years of history, use Odoo for operations and accounting records, and have a separate modern React/AI interface. Access via external APIs should read and update agreed records after validation and approval. This is not a single sandbox record transfer.

## Proposed M7: Odoo setup, historical data migration and integration — 40H (5 days)
| Feature | Details | Hours |
|---|---|---:|
| Odoo environment and app setup | Configure customer-controlled Odoo, company, agreed Sales/Contacts/Accounting apps, users and integration access with client/accountant. | 6 |
| Existing ERP data assessment and mapping | Review authorized World Freight ERP exports covering historical records; map customers, operational records, quotations, finance and dependencies to agreed Odoo models. | 8 |
| Data migration and reconciliation | Prepare clean imports, run sample migration, then migrate agreed validated export batches using stable source references; check counts, relationships, balances and exceptions. | 12 |
| Application-to-Odoo integration | Connect M1–M6 dashboard to Odoo: read agreed business records and transfer approved quotations/confirmed operations using secured API with reference mapping, replay protection and sync errors. | 8 |
| End-to-end validation and handover | Verify imported data and financial reconciliation with client/accountant, test reads/writes on agreed records, document export, backup, exception and cutover process. | 6 |
| Milestone total | | 40 |

**Deliverable:** Configured client-controlled Odoo instance; agreed export datasets migrated and reconciled; React/AI application connected to approved operational and finance records, with a migration report, integration validation and handover.

## Estimate boundary
Conditional phase estimate, not an unconditional guarantee of full historical ERP migration. Requires API-enabled subscription/hosting selected by client, complete permitted clean exports in agreed formats with stable identifiers, single company and agreed fields, standard Odoo modules or small configuration changes, available customer/accounting SME, manageable data volume and tested import paths. Agree exact historical datasets and cutover criteria after assessment. Historical ledger entries/payments, opening balances, reconciliations, attachments, custom shipments, complex legacy history, missing exports/relationships, data cleanup, tax/localization and custom Odoo addon changes may require further work; scope and re-estimate rather than compromise data integrity. No unsupported direct database migration or blind transfer of accounting transactions.

## Planning approach
- Confirm export permissions/format and sample data plus record counts per model before committing migration scope. Identify dependencies, missing IDs, currencies, company, legal/financial record retention and access. Ask incumbent for documented export process; customer approval before any transfer.
- Client/accountant chooses accounting migration strategy: historical transaction import where feasible or agreed cutover/opening-balance plus archived history. Do not post, reconcile or duplicate financial entries without signoff. Confirm local country localization and taxes with qualified finance professionals.
- Back up source exports and target sandbox; map stable source IDs (import external IDs or agreed reference mapping). Import master data then dependencies; dry-run validation and duplicate replay checks; reconcile counts and financial balances by currency; record exclusions and discrepancies, obtain signoff before cutover.
- Separate read/write adapter with least privilege. Approved quote transfer uses exact approved version, idempotency and Odoo read-back, error queue + controlled retry. Use standard Odoo business workflows, no hardcoded assumptions about custom shipment schema. Maintain per-field ownership (workflow vs authoritative business/accounting).
- Target architecture, migration strategy and access capability must be confirmed with sample exports. Odoo subscription, hosting, specialist fees, incumbent export costs and additional modules excluded from labor estimate.

POC proves external access only. It is not validation of complete historical migration, custom freight schema, accounting correctness or regulatory compliance.
