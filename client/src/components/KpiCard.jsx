import styles from './KpiCard.module.css';

export default function KpiCard({ label, icon: Icon, value, context, isLoading, isStale }) {
  const unavailable = !isLoading && value == null;

  let note = context;
  if (isLoading) note = 'Loading records';
  else if (unavailable) note = 'Records could not be loaded';
  else if (isStale) note = `${context} (may be out of date)`;

  return (
    <div className={styles.card} aria-busy={isLoading}>
      <div className={styles.header}>
        <h2 className={styles.label}>{label}</h2>
        <span className={styles.icon}>
          <Icon size={18} aria-hidden="true" />
        </span>
      </div>
      {isLoading ? (
        <div className={styles.placeholder}>
          <span className="skeleton" />
        </div>
      ) : (
        <p className={unavailable ? styles.unavailable : styles.value}>
          {unavailable ? 'Unavailable' : value}
        </p>
      )}
      <p className={styles.note}>{note}</p>
    </div>
  );
}
