import Card from '../components/Card.jsx';
import FilterToolbar from '../components/FilterToolbar.jsx';
import OrdersSection from '../components/OrdersSection.jsx';
import Pagination from '../components/Pagination.jsx';
import { describeLoaded, ORDER_STATUS_OPTIONS } from '../utils/records.js';

const TITLE = 'Quotations and sales orders';
const FILTER_KEYS = ['q', 'status'];
const FILTERS = [{ key: 'status', label: 'Status', options: ORDER_STATUS_OPTIONS }];

export default function OrdersPage({ query, controls }) {
  const showCount = query.hasData && !query.isEmpty;
  const isFiltered = FILTER_KEYS.some((key) => controls.values[key]);

  return (
    <Card
      title={TITLE}
      description={showCount ? describeLoaded(query) : 'Search and filter records.'}
    >
      <FilterToolbar
        controls={controls}
        searchLabel="Search by reference or customer"
        filters={FILTERS}
        clearable={FILTER_KEYS}
      />
      <OrdersSection
        query={query}
        label={TITLE}
        sortable
        onClearFilters={isFiltered ? () => controls.reset(FILTER_KEYS) : undefined}
      />
      <Pagination query={query} controls={controls} />
    </Card>
  );
}
