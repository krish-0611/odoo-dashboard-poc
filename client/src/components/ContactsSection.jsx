import { useState } from 'react';
import { contactLabels } from '../utils/records.js';
import DataTable from './DataTable.jsx';
import DetailDrawer from './DetailDrawer.jsx';
import QuerySection from './QuerySection.jsx';

const columns = [
  { key: 'name', header: 'Name', strong: true },
  { key: 'email', header: 'Email' },
  { key: 'phone', header: 'Phone' },
  { key: 'country', header: 'Country' },
];

function ContactDetails({ contact, meta, onClose }) {
  const groups = [
    {
      title: 'Record',
      fields: [
        { label: 'Name', value: contact.name },
        { label: 'Contact ID', value: contact.id },
        { label: 'Country', value: contact.country },
      ],
    },
    {
      title: 'Contact details',
      fields: [
        { label: 'Email', value: contact.email },
        { label: 'Phone', value: contact.phone },
      ],
    },
  ];

  return (
    <DetailDrawer
      eyebrow={meta.recordType === 'customers' ? 'Customer' : 'Contact'}
      title={contact.name}
      groups={groups}
      meta={meta}
      onClose={onClose}
    />
  );
}

export default function ContactsSection({ query, limit, onClearFilters, errorAction }) {
  const [selectedId, setSelectedId] = useState(null);
  const { meta, records } = query;
  const { title, noun } = contactLabels(meta);
  const plural = `${noun}s`;
  const selected = records.find((record) => record.id === selectedId);

  return (
    <>
      <QuerySection
        query={query}
        noun={plural}
        emptyTitle={onClearFilters ? `No matching ${plural}` : `No ${plural}`}
        emptyMessage={
          onClearFilters
            ? `No ${plural} match the current search.`
            : `The request succeeded, but no ${noun} records were returned.`
        }
        emptyAction={onClearFilters && { label: 'Clear search', onClick: onClearFilters }}
        errorAction={errorAction}
      >
        <DataTable
          label={title}
          columns={columns}
          rows={records.slice(0, limit)}
          onSelect={(row) => setSelectedId(row.id)}
          rowName={(row) => row.name}
        />
      </QuerySection>
      {selected && (
        <ContactDetails contact={selected} meta={meta} onClose={() => setSelectedId(null)} />
      )}
    </>
  );
}
