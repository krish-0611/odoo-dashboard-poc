import { Container, X } from 'lucide-react';
import { useEffect } from 'react';
import { useModal } from '../hooks/useModal.js';
import { routeHref, routes } from '../utils/routes.js';
import styles from './Sidebar.module.css';

// Matches the breakpoint in the layout stylesheets.
const WIDE_SCREEN = '(min-width: 961px)';

function NavContent({ activeId, items, onNavigate, onClose }) {
  return (
    <div className={styles.content}>
      <div className={styles.brand}>
        <span className={styles.logo}>
          <Container size={20} aria-hidden="true" />
        </span>
        <span className={styles.brandText}>
          <span className={styles.brandName}>Freight Operations</span>
          <span className={styles.brandNote}>Odoo workspace</span>
        </span>
        {onClose && (
          <button
            type="button"
            className={styles.close}
            aria-label="Close navigation"
            onClick={onClose}
          >
            <X size={20} aria-hidden="true" />
          </button>
        )}
      </div>
      <nav aria-label="Main">
        <p className={styles.groupLabel} aria-hidden="true">
          Workspace
        </p>
        <ul className={styles.nav}>
          {items.map(({ id, title, icon: Icon }) => (
            <li key={id}>
              <a
                href={routeHref(id)}
                className={styles.navItem}
                aria-current={id === activeId ? 'page' : undefined}
                onClick={onNavigate}
              >
                <Icon size={18} aria-hidden="true" />
                {title}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <p className={styles.footer}>Read-only access</p>
    </div>
  );
}

function NavDrawer({ activeId, items, onClose }) {
  const modal = useModal(onClose);

  useEffect(() => {
    const media = window.matchMedia(WIDE_SCREEN);
    const closeWhenWide = () => media.matches && onClose();
    media.addEventListener('change', closeWhenWide);
    window.addEventListener('hashchange', onClose);
    return () => {
      media.removeEventListener('change', closeWhenWide);
      window.removeEventListener('hashchange', onClose);
    };
  }, [onClose]);

  return (
    <dialog {...modal} className={styles.drawer} aria-label="Navigation">
      <NavContent activeId={activeId} items={items} onNavigate={onClose} onClose={onClose} />
    </dialog>
  );
}

export default function Sidebar({ activeId, items = routes, isOpen, onClose }) {
  return (
    <>
      <aside className={styles.sidebar}>
        <NavContent activeId={activeId} items={items} />
      </aside>
      {isOpen && <NavDrawer activeId={activeId} items={items} onClose={onClose} />}
    </>
  );
}
