import { TriangleAlert } from 'lucide-react';
import { useRef } from 'react';
import { getErrorMessage } from '../api/client.js';
import { formatDateTime } from '../utils/format.js';
import styles from './QuerySection.module.css';
import StatePanel from './StatePanel.jsx';

const SKELETON_ROWS = [0, 1, 2, 3, 4];
const SKELETON_CELLS = [0, 1, 2, 3];

function TableSkeleton({ label }) {
  return (
    <div role="status" aria-busy="true">
      <span className="visually-hidden">{label}</span>
      <div aria-hidden="true">
        <div className={styles.skeletonHead} />
        {SKELETON_ROWS.map((row) => (
          <div key={row} className={styles.skeletonRow}>
            {SKELETON_CELLS.map((cell) => (
              <span key={cell} className={`skeleton ${styles.skeletonCell}`} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Renders the loading, error, empty, or loaded state of a list query.
 * `emptyAction` and `errorAction` are optional `{ label, onClick }`.
 */
export default function QuerySection({
  query,
  noun,
  emptyTitle,
  emptyMessage,
  emptyAction,
  errorAction,
  children,
}) {
  const containerRef = useRef(null);
  const { isLoading, isFetching, isEmpty, isStale, hasData, error, meta, refetch } = query;

  // These buttons disappear when used, so keep keyboard focus in this section.
  const holdFocus = () => containerRef.current?.focus({ preventScroll: true });

  const retry = () => {
    if (isFetching) return;
    holdFocus();
    refetch();
  };

  const retryButton = (className) => (
    <button type="button" className={className} aria-disabled={isFetching} onClick={retry}>
      Try again
    </button>
  );

  const actionButton = ({ label, onClick }) => (
    <button
      type="button"
      className="button"
      onClick={() => {
        holdFocus();
        onClick();
      }}
    >
      {label}
    </button>
  );

  let content;
  if (isLoading) {
    content = <TableSkeleton label={`Loading ${noun}`} />;
  } else if (!hasData) {
    content = (
      <StatePanel
        variant="error"
        title={`Could not load ${noun}`}
        action={
          <div className={styles.actions}>
            {retryButton('button button-primary')}
            {errorAction && actionButton(errorAction)}
          </div>
        }
      >
        <p>{getErrorMessage(error)}</p>
      </StatePanel>
    );
  } else if (isEmpty) {
    const laterPage = meta.page > 1;
    content = (
      <StatePanel
        variant="empty"
        title={laterPage ? 'No records on this page' : emptyTitle}
        action={emptyAction && !laterPage ? actionButton(emptyAction) : undefined}
      >
        <p>{laterPage ? 'Go back to an earlier page to see records.' : emptyMessage}</p>
      </StatePanel>
    );
  } else {
    content = children;
  }

  return (
    <div ref={containerRef} className={styles.container} tabIndex={-1}>
      {isStale && (
        <div className={styles.stale} role="alert">
          <TriangleAlert size={18} aria-hidden="true" />
          <p>
            <strong>This information may be out of date.</strong> The last refresh failed:{' '}
            {getErrorMessage(error)} Showing results from{' '}
            <time dateTime={meta.fetchedAt}>{formatDateTime(meta.fetchedAt)}</time>.
          </p>
          {retryButton('button')}
        </div>
      )}
      {content}
    </div>
  );
}
