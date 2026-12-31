import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { useId } from 'react';
import styles from './DataTable.module.css';

const isMissing = (value) => value == null || value === '';

function SortButton({ column, sort, noteId, onSort }) {
  const active = sort?.key === column.key;
  const Icon = !active ? ArrowUpDown : sort.direction === 'asc' ? ArrowUp : ArrowDown;
  const next = active && sort.direction === 'asc' ? 'desc' : 'asc';

  return (
    <button
      type="button"
      className={styles.sort}
      data-active={active}
      aria-describedby={noteId}
      onClick={() => onSort({ key: column.key, direction: next })}
    >
      {column.header}
      <Icon size={14} aria-hidden="true" />
    </button>
  );
}

/**
 * `columns`: [{ key, header, render?(row), numeric?, strong?, sortable? }]
 * `onSelect` with `rowName` adds a details action and makes the first cell open it.
 */
export default function DataTable({
  label,
  columns,
  rows,
  onSelect,
  rowName,
  sort,
  onSort,
  sortNote,
  compact,
}) {
  const noteId = useId();

  return (
    <>
      {sortNote && (
        <div className={styles.note}>
          <p id={noteId}>{sortNote}</p>
          {sort && (
            <button type="button" className={styles.link} onClick={() => onSort(null)}>
              Reset sorting
            </button>
          )}
        </div>
      )}
      {/* Focusable so keyboard users can scroll the table on narrow screens. */}
      <div className={styles.scroller} role="region" aria-label={label} tabIndex={0}>
        <table className={compact ? `${styles.table} ${styles.compact}` : styles.table}>
          <thead>
            <tr>
              {columns.map((column) => {
                const { key, header, numeric, sortable } = column;
                const canSort = sortable && onSort;
                let ariaSort;
                if (canSort && sort?.key === key) {
                  ariaSort = sort.direction === 'asc' ? 'ascending' : 'descending';
                }
                return (
                  <th
                    key={key}
                    scope="col"
                    aria-sort={ariaSort}
                    className={numeric ? styles.numeric : undefined}
                  >
                    {canSort ? (
                      <SortButton column={column} sort={sort} noteId={noteId} onSort={onSort} />
                    ) : (
                      header
                    )}
                  </th>
                );
              })}
              {onSelect && (
                <th scope="col" className={styles.action}>
                  Details
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                {columns.map(({ key, render, numeric, strong }, index) => {
                  const value = render ? render(row) : row[key];
                  const className = [numeric && styles.numeric, strong && styles.strong]
                    .filter(Boolean)
                    .join(' ');
                  let content = value;
                  if (isMissing(value)) {
                    content = (
                      <span className={styles.missing}>
                        <span aria-hidden="true">—</span>
                        <span className="visually-hidden">Not available</span>
                      </span>
                    );
                  } else if (onSelect && index === 0) {
                    content = (
                      <button
                        type="button"
                        className={styles.link}
                        aria-haspopup="dialog"
                        onClick={(event) => {
                          event.currentTarget.focus();
                          onSelect(row);
                        }}
                      >
                        {value}
                      </button>
                    );
                  }
                  return (
                    <td key={key} className={className || undefined}>
                      {content}
                    </td>
                  );
                })}
                {onSelect && (
                  <td className={styles.action}>
                    <button
                      type="button"
                      className="button button-sm"
                      aria-haspopup="dialog"
                      aria-label={`View details for ${rowName(row)}`}
                      onClick={(event) => {
                        event.currentTarget.focus();
                        onSelect(row);
                      }}
                    >
                      View
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
