import { CircleAlert, CircleCheck, CircleMinus, CircleX, Send } from 'lucide-react';
import styles from './StatusBadge.module.css';

const icons = {
  success: CircleCheck,
  info: Send,
  warning: CircleAlert,
  error: CircleX,
  neutral: CircleMinus,
};

export default function StatusBadge({ tone = 'neutral', children }) {
  const Icon = icons[tone] ?? CircleMinus;

  return (
    <span className={`${styles.badge} ${styles[tone] ?? styles.neutral}`}>
      <Icon size={14} aria-hidden="true" />
      {children}
    </span>
  );
}
