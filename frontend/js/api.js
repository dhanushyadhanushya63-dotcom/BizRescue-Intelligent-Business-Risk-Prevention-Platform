/* =========================================================
   BizRescue — REST API Client Adapter
   Connects the frontend to Java Spring Boot + MySQL backend.
   Base URL defaults to http://localhost:8080/api
   ========================================================= */

(function () {
  const BASE_URL = window.BIZRESCUE_API_URL || 'http://localhost:8080/api';

  async function request(path, options = {}) {
    const res = await fetch(`${BASE_URL}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      },
      ...options
    });
    const text = await res.text();
    const data = text ? JSON.parse(text) : null;
    if (!res.ok) {
      throw new Error((data && data.error) || `HTTP ${res.status}`);
    }
    return data;
  }

  window.BizAPI = {
    baseUrl: BASE_URL,
    health: () => request('/health'),

    // Auth
    register: (payload) => request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
    login: (payload) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),

    // Dashboard KPIs
    getSummary: (businessId = 1) => request(`/dashboard/summary?businessId=${businessId}`),

    // Suppliers
    getSuppliers: (businessId = 1) => request(`/suppliers?businessId=${businessId}`),
    createSupplier: (supplier, threshold = 30) =>
      request(`/suppliers?lateThresholdPct=${threshold}`, { method: 'POST', body: JSON.stringify(supplier) }),
    deleteSupplier: (id) => request(`/suppliers/${id}`, { method: 'DELETE' }),

    // Inventory
    getInventory: (businessId = 1) => request(`/inventory?businessId=${businessId}`),
    createInventoryItem: (item) => request('/inventory', { method: 'POST', body: JSON.stringify(item) }),
    restockItem: (id, quantity) =>
      request(`/inventory/${id}/restock${quantity ? `?quantity=${quantity}` : ''}`, { method: 'POST' }),

    // Finance & Sales
    getInvoices: (businessId = 1) => request(`/invoices?businessId=${businessId}`),
    markInvoicePaid: (id) => request(`/invoices/${id}/pay`, { method: 'POST' }),
    getExpenses: (businessId = 1) => request(`/expenses?businessId=${businessId}`),
    getSales: (businessId = 1) => request(`/sales?businessId=${businessId}`),

    // Risks, Actions & Audit Log
    getRisks: (businessId = 1) => request(`/risks?businessId=${businessId}`),
    updateRiskStatus: (id, status) =>
      request(`/risks/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    getActions: (businessId = 1) => request(`/actions?businessId=${businessId}`),
    createAction: (action) => request('/actions', { method: 'POST', body: JSON.stringify(action) }),
    updateActionStatus: (id, status) =>
      request(`/actions/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    getAuditLogs: (businessId = 1) => request(`/audit-logs?businessId=${businessId}`)
  };
})();
