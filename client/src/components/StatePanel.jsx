import { CircleAlert, Inbox, LoaderCircle } from 'lucide-react';
import styles from './StatePanel.module.css';

const variants = {
  loading: { Icon: LoaderCircle, className: `spin ${styles.loadingIcon}` },
  error: { Icon: CircleAlert, className: styles.errorIcon },
  empty: { Icon: Inbox, className: styles.emptyIcon },
};

export default function StatePanel({ variant = 'loading', title, children, action }) {
  const { Icon, className } = variants[variant] ?? variants.loading;

  return (
    <div className={styles.panel} role={variant === 'error' ? 'alert' : 'status'}>
      <span className={`${styles.icon} ${styles[variant] ?? ''}`}>
        <Icon size={22} className={className} aria-hidden="true" />
      </span>
      <h3>{title}</h3>
      {children && <div className={styles.body}>{children}</div>}
      {action}
    </div>
  );
}
