import { FileText, LayoutDashboard, Receipt, Users } from 'lucide-react';

export const routes = [
  {
    id: 'overview',
    title: 'Overview',
    icon: LayoutDashboard,
    description: 'A summary of the records loaded from the current data source.',
    lists: ['customers', 'orders'],
  },
  {
    id: 'orders',
    title: 'Quotations & Orders',
    icon: FileText,
    description: 'Find and review quotations and sales orders.',
    lists: ['orders'],
  },
  {
    id: 'customers',
    title: 'Customers',
    icon: Users,
    description: 'Contact records, sorted by name.',
    lists: ['customers'],
  },
  {
    id: 'finance',
    title: 'Finance',
    icon: Receipt,
    description: 'Customer invoices, most recently created first.',
    lists: ['invoices'],
    capability: 'finance',
  },
];

export const routeHref = (id) => `#/${id}`;

export function findRoute(hash) {
  return routes.find((route) => routeHref(route.id) === hash) ?? routes[0];
}
