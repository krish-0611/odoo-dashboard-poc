import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useId } from 'react';
import { MAX_PAGE, PAGE_SIZES } from '../hooks/useListControls.js';
import styles from './Pagination.module.css';

/** Pages through a list using backend metadata. The backend reports no total count. */
export default function Pagination({ query, controls, noun = 'Records' }) {
  const id = useId();
  const { records, meta, isLoading } = query;
  const { values, setPage, update } = controls;
  const page = meta?.page ?? values.page;
  const offset = meta?.offset ?? (page - 1) * values.limit;
  const count = records.length;

  if (count === 0 && values.page === 1) return null;

  const canGoBack = !isLoading && values.page > 1;
  const canGoNext = !isLoading && Boolean(meta?.hasMore) && values.page < MAX_PAGE;

  let range = '';
  if (isLoading) range = 'Loading…';
  else if (count === 1) range = `${noun} ${offset + 1}`;
  else if (count > 1) range = `${noun} ${offset + 1} to ${offset + count}`;

  return (
    <nav className={styles.pagination} aria-label="Pagination">
      <p className={styles.range} aria-live="polite">
        {range}
      </p>
      <div className={styles.controls}>
        <div className={styles.size}>
          <label htmlFor={id}>Rows per page</label>
          <select
            id={id}
            className={`control ${styles.select}`}
            value={values.limit}
            onChange={(event) => update({ limit: Number(event.target.value) })}
          >
            {PAGE_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>
        <div className={styles.pager}>
          {/* aria-disabled keeps keyboard focus on the button at either end. */}
          <button
            type="button"
            className={`button button-sm ${styles.step}`}
            aria-disabled={!canGoBack}
            onClick={() => canGoBack && setPage(values.page - 1)}
          >
            <ChevronLeft size={16} aria-hidden="true" />
            Previous
          </button>
          <span className={styles.page} aria-current="page">
            Page {page}
          </span>
          <button
            type="button"
            className={`button button-sm ${styles.step}`}
            aria-disabled={!canGoNext}
            onClick={() => canGoNext && setPage(values.page + 1)}
          >
            Next
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </nav>
  );
}
