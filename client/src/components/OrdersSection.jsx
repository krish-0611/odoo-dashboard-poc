import { useState } from 'react';
import { formatAmount, formatDate, formatDateTime } from '../utils/format.js';
import { getOrderStatus, sortRecords } from '../utils/records.js';
import DataTable from './DataTable.jsx';
import DetailDrawer from './DetailDrawer.jsx';
import QuerySection from './QuerySection.jsx';
import StatusBadge from './StatusBadge.jsx';

function OrderStatus({ order }) {
  const { tone, label } = getOrderStatus(order);
  return <StatusBadge tone={tone}>{label}</StatusBadge>;
}

const columns = [
  { key: 'reference', header: 'Reference', strong: true, sortable: true },
  { key: 'customerName', header: 'Customer' },
  {
    key: 'date',
    header: 'Order date',
    sortable: true,
    render: (order) => formatDate(order.date),
  },
  { key: 'state', header: 'Status', render: (order) => <OrderStatus order={order} /> },
  {
    key: 'total',
    header: 'Total amount',
    numeric: true,
    render: (order) => formatAmount(order.total, order.currency),
  },
  { key: 'currency', header: 'Currency' },
];

const idLabel = (meta) => (meta.source === 'live' ? 'Odoo record ID' : 'Record ID');

function OrderDetails({ order, meta, onClose }) {
  const groups = [
    {
      title: 'Record',
      fields: [
        { label: 'Reference', value: order.reference },
        { label: idLabel(meta), value: order.id },
        { label: 'Order date', value: formatDate(order.date) && formatDateTime(order.date) },
        { label: 'Status', value: <OrderStatus order={order} /> },
      ],
    },
    {
      title: 'Customer',
      fields: [
        { label: 'Name', value: order.customerName },
        { label: 'Customer ID', value: order.customerId },
      ],
    },
    {
      title: 'Amount',
      fields: [
        { label: 'Total amount', value: formatAmount(order.total, order.currency) },
        { label: 'Currency', value: order.currency },
      ],
    },
  ];

  return (
    <DetailDrawer
      eyebrow="Quotation or order"
      title={order.reference}
      groups={groups}
      meta={meta}
      onClose={onClose}
    />
  );
}

export default function OrdersSection({ query, label, limit, sortable, onClearFilters }) {
  const [selectedId, setSelectedId] = useState(null);
  const [sort, setSort] = useState(null);
  const { meta, records } = query;
  const selected = records.find((record) => record.id === selectedId);

  let emptyTitle = 'No quotations or orders';
  let emptyMessage =
    meta?.source === 'live'
      ? 'The request to Odoo succeeded, but no quotation or sales order records were returned.'
      : 'The request succeeded, but no quotation or sales order records were returned.';
  let emptyAction;
  if (onClearFilters) {
    emptyTitle = 'No matching quotations or orders';
    emptyMessage = 'No records match the current search and status filter.';
    emptyAction = { label: 'Clear filters', onClick: onClearFilters };
  }

  const sortedBy = sort && columns.find((column) => column.key === sort.key).header;
  const sortNote = sort
    ? `Sorted by ${sortedBy.toLowerCase()} (${sort.direction === 'asc' ? 'ascending' : 'descending'}). Sorting applies only to the records on this page.`
    : 'Newest first. Sorting by reference or date applies only to the records on this page.';

  return (
    <>
      <QuerySection
        query={query}
        noun="quotations and orders"
        emptyTitle={emptyTitle}
        emptyMessage={emptyMessage}
        emptyAction={emptyAction}
      >
        <DataTable
          label={label}
          columns={columns}
          rows={sortRecords(records.slice(0, limit), sort)}
          onSelect={(row) => setSelectedId(row.id)}
          rowName={(row) => row.reference}
          sort={sort}
          onSort={sortable ? setSort : undefined}
          sortNote={sortable ? sortNote : undefined}
        />
      </QuerySection>
      {selected && (
        <OrderDetails order={selected} meta={meta} onClose={() => setSelectedId(null)} />
      )}
    </>
  );
}
