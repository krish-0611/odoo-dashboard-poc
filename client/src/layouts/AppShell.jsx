import { FlaskConical } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import styles from './AppShell.module.css';
import Header from './Header.jsx';
import Sidebar from './Sidebar.jsx';

export default function AppShell({ route, navItems, connection, children }) {
  const [isNavOpen, setNavOpen] = useState(false);
  const mainRef = useRef(null);
  const closeNav = useCallback(() => setNavOpen(false), []);

  return (
    <div className={styles.shell}>
      {/* A button, because a #main link would change the hash route. */}
      <button
        type="button"
        className={`button ${styles.skip}`}
        onClick={() => mainRef.current?.focus()}
      >
        Skip to content
      </button>
      <Sidebar activeId={route.id} items={navItems} isOpen={isNavOpen} onClose={closeNav} />

      <div className={styles.body}>
        <Header
          title={route.title}
          description={route.description}
          connection={connection}
          isNavOpen={isNavOpen}
          onOpenNav={() => setNavOpen(true)}
        />
        {connection.source === 'fixture' && (
          <div className={styles.banner} role="note">
            <div className={styles.bannerInner}>
              <FlaskConical size={18} aria-hidden="true" />
              <p>
                <strong>Fixture Mode:</strong> these records are synthetic demonstration data and do
                not come from Odoo.
              </p>
            </div>
          </div>
        )}
        <main ref={mainRef} className={styles.main} tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}
