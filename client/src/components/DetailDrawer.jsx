import { X } from 'lucide-react';
import { useId } from 'react';
import { useModal } from '../hooks/useModal.js';
import { formatDateTime, sourceDescriptions } from '../utils/format.js';
import styles from './DetailDrawer.module.css';

/** Read-only side panel. `groups`: [{ title, fields: [{ label, value }] }] */
export default function DetailDrawer({ eyebrow, title, groups, meta, onClose }) {
  const titleId = useId();
  const modal = useModal(onClose);
  const allGroups = [
    ...groups,
    {
      title: 'Source',
      fields: [
        { label: 'Data source', value: sourceDescriptions[meta.source] },
        { label: 'Retrieved', value: formatDateTime(meta.fetchedAt) },
      ],
    },
  ];

  return (
    <dialog {...modal} className={styles.drawer} aria-labelledby={titleId}>
      <div className={styles.panel}>
        <div className={styles.header}>
          <div className={styles.heading}>
            <p className={styles.eyebrow}>{eyebrow}</p>
            <h2 id={titleId} className={styles.title}>
              {title}
            </h2>
          </div>
          <button
            type="button"
            className="button button-icon"
            aria-label="Close details"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className={styles.body} tabIndex={0} role="region" aria-label="Record details">
          {allGroups.map((group) => (
            <section key={group.title} className={styles.group}>
              <h3 className={styles.groupTitle}>{group.title}</h3>
              <dl className={styles.fields}>
                {group.fields.map(({ label, value }) => (
                  <div key={label} className={styles.row}>
                    <dt>{label}</dt>
                    <dd>
                      {value == null || value === '' ? (
                        <span className={styles.missing}>Not available</span>
                      ) : (
                        value
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
        <p className={styles.footer}>Read-only view of the loaded record.</p>
      </div>
    </dialog>
  );
}
