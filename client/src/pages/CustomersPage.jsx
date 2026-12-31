import Card from '../components/Card.jsx';
import ContactsSection from '../components/ContactsSection.jsx';
import FilterToolbar from '../components/FilterToolbar.jsx';
import Pagination from '../components/Pagination.jsx';
import { contactLabels, describeLoaded } from '../utils/records.js';

const FILTER_KEYS = ['q'];
const FILTERS = [
  {
    key: 'scope',
    label: 'Show',
    options: [
      { value: 'contacts', label: 'All contacts' },
      { value: 'customers', label: 'Customers only' },
    ],
  },
];

export default function CustomersPage({ query, controls }) {
  // Labels follow the response, so records are called customers only once verified.
  const { title, noun, description } = contactLabels(query.meta);
  const showCount = query.hasData && !query.isEmpty;
  const pendingScope = !query.hasData && controls.values.scope === 'customers';

  let summary = showCount ? `${description} ${describeLoaded(query, noun)}` : description;
  if (pendingScope) summary = 'Customer-only results have not been loaded.';

  return (
    <Card title={title} description={summary}>
      <FilterToolbar
        controls={controls}
        searchLabel="Search by name or email"
        filters={FILTERS}
        clearable={FILTER_KEYS}
      />
      <ContactsSection
        query={query}
        onClearFilters={controls.values.q ? () => controls.reset(FILTER_KEYS) : undefined}
        errorAction={
          controls.values.scope === 'customers'
            ? { label: 'Show all contacts', onClick: () => controls.reset(['scope']) }
            : undefined
        }
      />
      <Pagination query={query} controls={controls} />
    </Card>
  );
}
