export async function getHealth(adapter, options) {
  const { source, capabilities, odoo, message } = await adapter.checkHealth(options);

  return {
    status: 'ok',
    source,
    checkedAt: new Date().toISOString(),
    capabilities: {
      contacts: capabilities.contacts,
      sales: capabilities.sales,
      finance: capabilities.finance,
    },
    odoo: {
      state: odoo?.state ?? 'not_checked',
      lastSuccessAt: odoo?.lastSuccessAt ?? null,
    },
    message,
  };
}
