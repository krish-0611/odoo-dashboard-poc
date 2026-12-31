import { Menu, RefreshCw } from 'lucide-react';
import ConnectionIndicator from '../components/ConnectionIndicator.jsx';
import { formatDateTime, sourceLabels } from '../utils/format.js';
import styles from './Header.module.css';

export default function Header({ title, description, connection, isNavOpen, onOpenNav }) {
  const { state, source, lastFetchedAt, detail, isRefreshing, refresh } = connection;
  // These states already name the source, so a second badge would repeat it.
  const showSource = source && source !== state;

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <div className={styles.heading}>
          <button
            type="button"
            className={`button button-icon ${styles.menu}`}
            aria-label="Open navigation"
            aria-haspopup="dialog"
            aria-expanded={isNavOpen}
            onClick={onOpenNav}
          >
            <Menu size={20} aria-hidden="true" />
          </button>
          <div className={styles.titles}>
            <h1>{title}</h1>
            <p className={styles.description}>{description}</p>
          </div>
        </div>
        <div className={styles.actions}>
          <div className={styles.status}>
            <div className={styles.badges}>
              {showSource && <span className={styles.source}>Source: {sourceLabels[source]}</span>}
              <ConnectionIndicator state={state} detail={detail} />
            </div>
            {lastFetchedAt && (
              <span className={styles.timestamp}>
                Last updated: <time dateTime={lastFetchedAt}>{formatDateTime(lastFetchedAt)}</time>
              </span>
            )}
          </div>
          <button type="button" className="button" aria-disabled={isRefreshing} onClick={refresh}>
            <RefreshCw size={16} className={isRefreshing ? 'spin' : undefined} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>
    </header>
  );
}
