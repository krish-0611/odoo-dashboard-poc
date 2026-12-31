import { ArrowRight, CircleCheck, FileText, Info, Receipt, Users } from 'lucide-react';
import Card from '../components/Card.jsx';
import ContactsSection from '../components/ContactsSection.jsx';
import KpiCard from '../components/KpiCard.jsx';
import OrdersSection from '../components/OrdersSection.jsx';
import StatusBreakdown from '../components/StatusBreakdown.jsx';
import { contactLabels, countOrders, describeExcluded, describeSample } from '../utils/records.js';
import { routeHref } from '../utils/routes.js';
import styles from './OverviewPage.module.css';

const PREVIEW_SIZE = 5;
const ORDERS_TITLE = 'Recent quotations and orders';

const cardState = ({ isLoading, isStale }) => ({ isLoading, isStale });

function ViewAll({ to, children }) {
  return (
    <a href={routeHref(to)} className={styles.viewAll}>
      {children}
      <ArrowRight size={16} aria-hidden="true" />
    </a>
  );
}

/** `invoices` is passed only when Finance access has been verified. */
export default function OverviewPage({ customers, orders, invoices }) {
  const contacts = contactLabels(customers.meta);
  const counts = countOrders(orders.records);
  const excluded = describeExcluded(counts);
  const orderSample = describeSample(orders);

  return (
    <>
      <section aria-label="Summary of loaded records" className={styles.summary}>
        <div className={styles.kpis}>
          <KpiCard
            label={contacts.title}
            icon={Users}
            value={customers.hasData ? customers.records.length : null}
            context={describeSample(customers, contacts.noun)}
            {...cardState(customers)}
          />
          <KpiCard
            label="Quotations"
            icon={FileText}
            value={orders.hasData ? counts.quotes : null}
            context={orderSample}
            {...cardState(orders)}
          />
          <KpiCard
            label="Confirmed sales orders"
            icon={CircleCheck}
            value={orders.hasData ? counts.confirmed : null}
            context={orderSample}
            {...cardState(orders)}
          />
          {invoices && (
            <KpiCard
              label="Customer invoices"
              icon={Receipt}
              value={invoices.hasData ? invoices.records.length : null}
              context={describeSample(invoices, 'invoice')}
              {...cardState(invoices)}
            />
          )}
        </div>
        <p className={styles.note}>
          <Info size={16} aria-hidden="true" />
          <span>
            Counts cover only the records loaded here and are not company-wide totals. Quotations
            are draft and sent records. {excluded}{' '}
            {invoices && 'The invoice count includes draft, posted, and cancelled invoices.'}
          </span>
        </p>
      </section>

      <StatusBreakdown query={orders} />

      <Card
        title={ORDERS_TITLE}
        description={`Up to ${PREVIEW_SIZE} records, newest first.`}
        action={<ViewAll to="orders">View all orders</ViewAll>}
      >
        <OrdersSection query={orders} label={ORDERS_TITLE} limit={PREVIEW_SIZE} />
      </Card>

      <Card
        title={contacts.title}
        description={`Up to ${PREVIEW_SIZE} records, in alphabetical order. ${contacts.description}`}
        action={<ViewAll to="customers">{`View all ${contacts.noun}s`}</ViewAll>}
      >
        <ContactsSection query={customers} limit={PREVIEW_SIZE} />
      </Card>
    </>
  );
}
