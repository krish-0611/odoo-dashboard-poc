import Card from '../components/Card.jsx';
import DataTable from '../components/DataTable.jsx';
import FilterToolbar from '../components/FilterToolbar.jsx';
import Pagination from '../components/Pagination.jsx';
import QuerySection from '../components/QuerySection.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { formatAmount, formatDateOnly } from '../utils/format.js';
import {
  describeLoaded,
  getInvoiceState,
  getPaymentState,
  INVOICE_STATE_OPTIONS,
} from '../utils/records.js';

const TITLE = 'Customer invoices';
const FILTER_KEYS = ['q', 'status'];
const FILTERS = [{ key: 'status', label: 'Invoice state', options: INVOICE_STATE_OPTIONS }];

const badge = ({ tone, label }) => <StatusBadge tone={tone}>{label}</StatusBadge>;

const columns = [
  { key: 'reference', header: 'Reference', strong: true },
  { key: 'customerName', header: 'Customer' },
  { key: 'invoiceDate', header: 'Invoice date', render: (i) => formatDateOnly(i.invoiceDate) },
  { key: 'dueDate', header: 'Due date', render: (i) => formatDateOnly(i.dueDate) },
  { key: 'state', header: 'Invoice state', render: (i) => badge(getInvoiceState(i.state)) },
  {
    key: 'paymentState',
    header: 'Payment status',
    render: (i) => (i.paymentState ? badge(getPaymentState(i.paymentState)) : null),
  },
  {
    key: 'total',
    header: 'Total amount',
    numeric: true,
    render: (i) => formatAmount(i.total, i.currency),
  },
  {
    key: 'residual',
    header: 'Outstanding',
    numeric: true,
    render: (i) => formatAmount(i.residual, i.currency),
  },
  { key: 'currency', header: 'Currency' },
];

export default function FinancePage({ query, controls }) {
  const showCount = query.hasData && !query.isEmpty;
  const isFiltered = FILTER_KEYS.some((key) => controls.values[key]);

  return (
    <Card
      title={TITLE}
      description={showCount ? describeLoaded(query, 'invoice') : 'Search and filter invoices.'}
    >
      <FilterToolbar
        controls={controls}
        searchLabel="Search by reference or customer"
        filters={FILTERS}
        clearable={FILTER_KEYS}
      />
      <QuerySection
        query={query}
        noun="invoices"
        emptyTitle={isFiltered ? 'No matching invoices' : 'No customer invoices'}
        emptyMessage={
          isFiltered
            ? 'No invoices match the current search and state filter.'
            : 'The request succeeded, but no customer invoice records were returned.'
        }
        emptyAction={
          isFiltered
            ? { label: 'Clear filters', onClick: () => controls.reset(FILTER_KEYS) }
            : undefined
        }
      >
        <DataTable label={TITLE} columns={columns} rows={query.records} compact />
      </QuerySection>
      <Pagination query={query} controls={controls} />
    </Card>
  );
}
