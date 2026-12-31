import { readFileSync } from 'node:fs';
import { assertAllowedQuery } from './allowlist.js';

const demo = JSON.parse(readFileSync(new URL('../fixtures/demo.json', import.meta.url), 'utf8'));

function matchesTerm(record, [field, operator, value]) {
  const actual = record[field];
  if (operator === '=') return actual === value;
  if (operator === '>') return actual > value;
  const text = Array.isArray(actual) ? actual[1] : actual;
  const needle = value.replace(/\\(.)/g, '$1').toLowerCase();
  return typeof text === 'string' && text.toLowerCase().includes(needle);
}

// Evaluates Odoo's prefix-notation domain: ['|', a, b] means a OR b.
function matchesDomain(record, domain) {
  const stack = [];
  for (const term of [...domain].reverse()) {
    if (term === '|') stack.push(stack.pop() | stack.pop());
    else if (term === '&') stack.push(stack.pop() & stack.pop());
    else stack.push(matchesTerm(record, term));
  }
  return stack.every(Boolean);
}

function comparator(order) {
  const keys = order.split(', ').map((part) => part.split(' '));
  return (a, b) => {
    for (const [field, direction] of keys) {
      if (a[field] === b[field]) continue;
      const result = a[field] < b[field] ? -1 : 1;
      return direction === 'desc' ? -result : result;
    }
    return 0;
  };
}

/** Serves synthetic local records. This module has no network access. */
export function createFixtureAdapter() {
  return {
    source: 'fixture',
    async searchRead(model, query) {
      assertAllowedQuery(model, 'search_read', query);
      const { domain, fields, limit, offset, order } = query;
      return demo[model]
        .filter((record) => matchesDomain(record, domain))
        .sort(comparator(order))
        .slice(offset, offset + limit)
        .map((record) => structuredClone(Object.fromEntries(fields.map((f) => [f, record[f]]))));
    },
    async checkHealth() {
      return {
        source: 'fixture',
        capabilities: { contacts: true, sales: true, finance: true },
        odoo: { state: 'fixture', lastSuccessAt: null },
        message: 'Fixture mode. All records are synthetic demo data and Odoo is not contacted.',
      };
    },
  };
}
