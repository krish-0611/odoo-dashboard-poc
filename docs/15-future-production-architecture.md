# Future Production Architecture

**This document describes an intended design. None of the workflow, write operations, or migration below is implemented.** The POC implements only a local, read-only path from a React dashboard through an Express backend to Odoo.

## Conceptual flow

```text
Outlook Email
      |
      v
Intake and AI Processing
      |
      v
Enquiry and Pricing Application
      |
      v
Quotation Preparation
      |
      v
Manager Approval
      |
      v
Secure Odoo Integration Gateway
      |
      v
Client-Controlled Odoo ERP
```

| Stage | Intended responsibility |
|---|---|
| Outlook Email | Receives customer enquiries and attachments. |
| Intake and AI Processing | Ingests messages and extracts structured details from emails and documents. |
| Enquiry and Pricing Application | Validates enquiries and supports freight costing and pricing. |
| Quotation Preparation | Builds a quotation from the validated enquiry and pricing. |
| Manager Approval | Records a decision on a specific quotation version. |
| Secure Odoo Integration Gateway | Transfers approved records to Odoo and reads agreed records back for the dashboard. |
| Client-Controlled Odoo ERP | Holds the authoritative business and accounting records. |

The custom dashboard would also read operational and financial information from Odoo through the same gateway. The project documents do not assign these capabilities to individual milestones within M1 to M6, so no assignment is made here.

## Data ownership

### Custom application

- Email ingestion
- Document extraction
- AI workflow orchestration
- Enquiry management
- Freight costing and pricing workflows
- Approval records
- Custom workflow state
- Application audit information
- Integration mappings

### Odoo

Odoo would hold the agreed authoritative records, such as:

- Customer and contact records
- Sales quotations and orders
- Operational records
- Invoices
- Accounting transactions
- Payments
- Financial reporting

**The exact production ownership boundaries and operational models must be agreed during discovery and migration planning.** Freight-specific data needs business mapping and may require configuration or an approved custom model. Standard Odoo sales orders should not be treated as shipments.

## Integration principles

These extend the POC gateway and follow [02-architecture-and-stack.md](02-architecture-and-stack.md) and [08-production-m7-context.md](08-production-m7-context.md).

- Credentials stay on the server, with least-privilege access and separate read and write permissions.
- Users authenticate to the application, and the server authorizes every operation.
- Only allowlisted models, fields, and operations are exposed.
- A write carries the exact approved version and a stable external reference.
- Idempotency prevents duplicates. The gateway reads back the Odoo result, and failures go to an error queue with controlled retry.
- Access uses supported Odoo APIs and workflows only.

## Data migration

Migration from World Freight ERP will require:

1. **Authorized exports**, with confirmed permissions, formats, and record counts.
2. **Data mapping** from source records to agreed Odoo models, keeping stable source identifiers.
3. **Deduplication** and cleanup before import.
4. **Validation** through a sample migration and dry runs, importing master data before dependent records.
5. **Reconciliation** of counts, relationships, and financial balances by currency, with exceptions recorded.
6. **Customer and accountant approval** before cutover.

The client and their accountant choose the accounting approach, which may be historical transactions where feasible or agreed opening balances with archived history.

**It cannot be guaranteed that all legacy records can be migrated before the source exports are inspected.** Historical ledgers, payments, attachments, custom shipment data, missing relationships, and tax localization may need further work. The 40-hour M7 estimate in [08-production-m7-context.md](08-production-m7-context.md) is conditional on the assumptions listed there.
