# Client Demonstration Script

**Length:** about 5 minutes. To shorten it toward 3 minutes, skip the items marked *(optional)* and summarize Steps 5 and 6 in one sentence each.
**Basis:** results checked on 2026-12-29. Live Odoo returned 2 contacts, 0 quotations or orders, and 0 customer invoices.

The demo has two separate parts. Live mode proves the Odoo connection. Fixture mode then shows screens that have no live records, using synthetic data.

| Step | Topic | Time |
|---|---|---|
| 1 | Business objective | 0:00 to 0:25 |
| 2 | Architecture | 0:25 to 0:45 |
| 3 | Odoo connectivity (live) | 0:45 to 1:45 |
| 4 | Dashboard functionality (live, then fixture) | 1:45 to 3:45 |
| 5 | Future M1 to M6 functionality | 3:45 to 4:15 |
| 6 | Revised milestone M7 | 4:15 to 4:50 |

## Before the meeting

- [ ] Close `server/.env` and anything else that shows credentials. Stop other applications using port 5174.
- [ ] Run `npm run verify:live` and note the counts. If it fails, use the fixture-only fallback below.
- [ ] Rehearse the restart once with `npm run dev:fixture`, then stop it with Ctrl+C.
- [ ] Start live mode with `npm run dev:live` and open http://localhost:5174. Confirm the header says **Live Odoo**.
- [ ] Sign in to the authorized Odoo sandbox in another tab.
- [ ] Choose one contact that is safe to show. Compare its name, email, phone, and country in Odoo with the dashboard. **This comparison had not been done at handover.**
- [ ] Check that the other visible contact is also suitable for screen sharing.

## Step 1: Business objective

> "The goal is a modern operational interface for your team, with Odoo kept as your controlled ERP and accounting backend. This reduces your dependence on a third-party freight ERP provider while keeping the established functions Odoo already provides. What you will see today is a small, read-only proof of concept."

## Step 2: Architecture

> "The React dashboard talks only to a secured Express backend. That backend reads from Odoo through Odoo's supported external API. The Odoo credentials stay on the backend, so the browser never has access to them. In this proof of concept, the backend can only read."

## Step 3: Odoo connectivity

### If you confirmed a match in Odoo

1. In Odoo, open the contact you chose.
2. Switch to the dashboard, open **Customers**, and open the same contact.

> "This is a contact in the Odoo sandbox. Here is the same contact in our dashboard, with the same details. The Live Odoo indicator means the backend has just read successfully from Odoo. The dashboard keeps no separate copy of your business data."

### If you have not compared the record

Open **Customers** and open one contact.

> "The Live Odoo indicator shows that the backend has read successfully from Odoo. This contact came back through Odoo's API. We have not yet compared it side by side with the Odoo screen."

Do not say the values match until you have checked them.

## Step 4: Dashboard functionality

### Part A: Live mode

1. **Customers:** search for part of the contact's name, then clear the search. The list is titled "Contacts" because it includes every accessible contact.
2. **Overview:** point out the counts and the note that they cover only loaded records.
3. **Refresh:** click it and show that "Last updated" changes.
4. **Quotations & Orders:** show the empty state.

> "The request to Odoo succeeded, but the current query returned no quotation records. The dashboard shows that honestly and does not fill the gap with sample data."

5. *(Optional)* **Finance:** show the empty invoice list. Say the same applies to customer invoices.

If live records exist on the day, show them here instead and adjust the wording.

### Switch modes

Press Ctrl+C in the terminal, run `npm run dev:fixture`, and reload the page. Wait for the **Fixture Mode** banner.

> "I am now switching to a separate demonstration mode. Everything from here on is synthetic data. None of it comes from Odoo. It only shows how these screens behave when records exist."

### Part B: Fixture mode

1. **Overview:** show the counts and the status breakdown.
2. **Quotations & Orders:** search `Alpha`, clear filters, then set **Status** to **Sales order**. Mention that each amount keeps its own currency.
3. Open any order to show the detail drawer and its synthetic data source. Close it with Escape.
4. *(Optional)* Clear filters and click **Next** to show the second page.
5. **Finance:** point out that invoice state and payment status are separate, and that this view is read-only.

### Fixture-only fallback

If live access is unavailable, start with `npm run dev:fixture`, skip Step 3, and say:

> "The live connection is not available right now, so this demonstration uses synthetic data only. These records do not come from Odoo."

## Step 5: Future M1 to M6 functionality

> "None of the following is built in this proof of concept. In the planned system, enquiries will arrive from Outlook. AI will extract details from documents, and each enquiry will be validated. The team will then work through freight costing and prepare a quotation. A manager will approve it, and only approved business records will be transferred into Odoo in a controlled way."

## Step 6: Revised milestone M7

> "Production work under milestone M7 covers setting up an Odoo environment you control and configuring the agreed applications. We will assess and export historical data from World Freight ERP, migrate the agreed records, and validate the data and accounting balances with you. We will then connect Odoo to the custom dashboard with secure, controlled read and write operations. Today's proof of concept validates the integration approach only. It does not cover the historical migration, and the migration scope depends on inspecting your exports."

Close by asking for agreement on next steps, such as sample exports and confirmation of the target Odoo setup.

## After the meeting

Stop the servers with Ctrl+C. When the sandbox is no longer needed, revoke the demo API key in Odoo.

## Reference screenshots

[Overview](screenshots/01-dashboard-overview.png), [Quotations & Orders](screenshots/02-quotations-and-orders.png), [Customers](screenshots/03-customers.png), [Record details](screenshots/04-record-details.png), [Finance](screenshots/05-finance.png), and [Mobile](screenshots/06-mobile-dashboard.png) show fixture data. [Live empty quotations](screenshots/07-live-empty-quotations.png) shows live mode.
