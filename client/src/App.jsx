import { useEffect, useState } from 'react';
import { useConnectionStatus, useHealth } from './hooks/useConnectionStatus.js';
import { useCustomers } from './hooks/useCustomers.js';
import { useInvoices } from './hooks/useInvoices.js';
import { useListControls } from './hooks/useListControls.js';
import { useOrders } from './hooks/useOrders.js';
import { useRoute } from './hooks/useRoute.js';
import AppShell from './layouts/AppShell.jsx';
import CustomersPage from './pages/CustomersPage.jsx';
import FinancePage from './pages/FinancePage.jsx';
import OrdersPage from './pages/OrdersPage.jsx';
import OverviewPage from './pages/OverviewPage.jsx';
import { routes } from './utils/routes.js';

const TRANSIENT_ERRORS = [
  'ODOO_UNAVAILABLE',
  'ODOO_NETWORK',
  'ODOO_TIMEOUT',
  'NETWORK_ERROR',
  'BACKEND_UNAVAILABLE',
  'TIMEOUT',
];

export default function App() {
  const requested = useRoute();
  const health = useHealth();

  // Finance appears once health confirms access, and stays for that source so a
  // later failure is shown on the page instead of removing it.
  const [financeSource, setFinanceSource] = useState(null);
  if (health?.capabilities?.finance && financeSource !== health.source) {
    setFinanceSource(health.source);
  }
  const hasFinance = Boolean(health) && financeSource === health.source;
  const navItems = routes.filter((item) => item.capability !== 'finance' || hasFinance);
  const route = navItems.includes(requested) ? requested : routes[0];
  const isOverview = route.id === 'overview';

  // List state lives here so the header refreshes exactly what is on screen.
  const orderControls = useListControls({ status: '' });
  const customerControls = useListControls({ scope: 'contacts' });
  const invoiceControls = useListControls({ status: '' });

  // In live mode the backend learns about finance access only from an invoice read.
  const canProbeFinance =
    health?.source === 'fixture' ||
    (health?.source === 'live' && health.odoo?.state === 'connected');
  const invoiceSample = useInvoices({ enabled: canProbeFinance });

  const lists = {
    customers: useCustomers({
      enabled: route.lists.includes('customers'),
      params: isOverview ? undefined : customerControls.params,
    }),
    orders: useOrders({
      enabled: route.lists.includes('orders'),
      params: isOverview ? undefined : orderControls.params,
    }),
    invoices: useInvoices({
      enabled: route.id === 'finance',
      params: invoiceControls.params,
    }),
  };
  const active = route.lists.map((name) => lists[name]);
  if (isOverview && hasFinance) active.push(invoiceSample);
  // A manual refresh gives Finance another chance after a temporary failure.
  const retryProbe =
    !hasFinance && canProbeFinance && TRANSIENT_ERRORS.includes(invoiceSample.error?.code);
  const connection = useConnectionStatus(active, route.id, retryProbe ? [invoiceSample] : []);

  useEffect(() => {
    document.title = `${route.title} | Freight Operations`;
    window.scrollTo(0, 0);
  }, [route.title]);

  return (
    <AppShell route={route} navItems={navItems} connection={connection}>
      {isOverview && (
        <OverviewPage
          customers={lists.customers}
          orders={lists.orders}
          invoices={hasFinance ? invoiceSample : null}
        />
      )}
      {route.id === 'orders' && <OrdersPage query={lists.orders} controls={orderControls} />}
      {route.id === 'customers' && (
        <CustomersPage query={lists.customers} controls={customerControls} />
      )}
      {route.id === 'finance' && <FinancePage query={lists.invoices} controls={invoiceControls} />}
    </AppShell>
  );
}
