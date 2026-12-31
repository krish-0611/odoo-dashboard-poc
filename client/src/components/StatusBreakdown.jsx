import { orderStatusBreakdown } from '../utils/records.js';
import Card from './Card.jsx';
import styles from './StatusBreakdown.module.css';

/** A simple bar breakdown of order states within the loaded sample. */
export default function StatusBreakdown({ query }) {
  const total = query.records.length;
  if (total === 0) return null;

  const kind = query.meta.source === 'fixture' ? 'synthetic fixture' : 'live Odoo';
  const stale = query.isStale ? ' This may be out of date.' : '';

  return (
    <Card
      title="Status breakdown"
      description={`Counts within the ${total} loaded ${kind} ${total === 1 ? 'record' : 'records'}.${stale}`}
    >
      <ul className={styles.list}>
        {orderStatusBreakdown(query.records).map(({ label, tone, count }) => (
          <li key={label} className={styles.item}>
            <div className={styles.line}>
              <span>{label}</span>
              <strong>{count}</strong>
            </div>
            <div className={styles.track} aria-hidden="true">
              <div
                className={`${styles.bar} ${styles[tone]}`}
                style={{ width: `${(count / total) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
