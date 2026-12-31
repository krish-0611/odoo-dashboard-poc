/** Builds a case-insensitive "contains" filter across fixed fields. */
export function searchDomain(fields, q) {
  if (!q) return [];
  // Escape LIKE wildcards so the search text is matched literally.
  const value = q.replace(/[\\%_]/g, '\\$&');
  return [...fields.slice(1).map(() => '|'), ...fields.map((f) => [f, 'ilike', value])];
}

export async function listPage(adapter, { model, fields, domain, order, page, limit, normalize }) {
  const offset = (page - 1) * limit;
  const records = await adapter.searchRead(model, {
    domain,
    fields,
    limit: limit + 1,
    offset,
    order,
  });
  return {
    data: records.slice(0, limit).map(normalize),
    meta: {
      source: adapter.source,
      fetchedAt: new Date().toISOString(),
      page,
      limit,
      offset,
      hasMore: records.length > limit,
    },
  };
}
