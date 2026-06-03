import axios from 'axios';
import toast from 'react-hot-toast';
import { useAuthStore } from '../store/authStore';

const apiClient = axios.create({
  baseURL: '/api',
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor — tambahkan token
apiClient.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().accessToken;
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor — handle error global
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const url: string = originalRequest?.url || '';
    const isAuthCall = url.includes('/auth/login') || url.includes('/auth/refresh');

    // Tangani 401 (kecuali dari endpoint login/refresh itu sendiri)
    if (error.response?.status === 401 && !originalRequest._retry && !isAuthCall) {
      originalRequest._retry = true;
      const refreshToken = useAuthStore.getState().refreshToken;
      if (refreshToken) {
        try {
          const res = await axios.post('/api/auth/refresh', { refreshToken });
          const { accessToken, refreshToken: newRefresh } = res.data.data;
          useAuthStore.getState().setTokens(accessToken, newRefresh);
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return apiClient(originalRequest);
        } catch {
          // refresh gagal → bersihkan sesi & arahkan ke login
        }
      }
      // Tidak ada refresh token / refresh gagal → logout & redirect.
      // Mencegah user "nyangkut" dengan sesi basi (isAuthenticated=true tapi token hilang).
      useAuthStore.getState().logout();
      if (!window.location.pathname.startsWith('/login')) window.location.href = '/login';
      return Promise.reject(error);
    }

    const message = error.response?.data?.message || 'Terjadi kesalahan. Silakan coba lagi.';
    const method = (error.config?.method || 'get').toUpperCase();
    const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);
    const suppressToast = error.config?._suppressToast;

    // Toast hanya muncul untuk:
    // - Aksi user (POST/PUT/PATCH/DELETE) → selalu tampilkan agar user tahu gagal
    // - GET hanya jika error 401/403 (perlu login/izin) — bukan data kosong / server error
    if (!suppressToast) {
      if (isMutation && error.response?.status !== 404) {
        toast.error(message);
      } else if (!isMutation && (error.response?.status === 401 || error.response?.status === 403)) {
        toast.error(message);
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;

// ===========================================
// API SERVICE FUNCTIONS
// ===========================================

// Auth
export const authApi = {
  login: (data: { username: string; password: string }) => apiClient.post('/auth/login', data),
  getMe: () => apiClient.get('/auth/me'),
  logout: () => apiClient.post('/auth/logout'),
};

// Products
export const productApi = {
  list: (params?: object) => apiClient.get('/products', { params }),
  getById: (id: string) => apiClient.get(`/products/${id}`),
  create: (data: object) => apiClient.post('/products', data),
  update: (id: string, data: object) => apiClient.put(`/products/${id}`, data),
  getStock: (id: string, params?: object) => apiClient.get(`/products/${id}/stock`, { params }),
  addUom: (id: string, data: object) => apiClient.post(`/products/${id}/uom`, data),
  updateUom: (uomRowId: string, data: object) => apiClient.put(`/products/uom/${uomRowId}`, data),
  deleteUom: (uomRowId: string) => apiClient.delete(`/products/uom/${uomRowId}`),
  getCategories: () => apiClient.get('/products/categories'),
  getFamilies: () => apiClient.get('/products/families'),
  getBrands: () => apiClient.get('/products/brands'),
};

// Inventory
export const inventoryApi = {
  getStocks: (params?: object) => apiClient.get('/inventory/stocks', { params }),
  getMovements: (params?: object) => apiClient.get('/inventory/movements', { params }),
  getTransfers: (params?: object) => apiClient.get('/inventory/transfers', { params }),
  createTransfer: (data: object) => apiClient.post('/inventory/transfers', data),
  approveTransfer: (id: string) => apiClient.patch(`/inventory/transfers/${id}/approve`),
  getCycleCounts: (params?: object) => apiClient.get('/inventory/cycle-counts', { params }),
  createCycleCount: (data: object) => apiClient.post('/inventory/cycle-counts', data),
  getExpiryAlerts: (params?: object) => apiClient.get('/inventory/expiry-alerts', { params }),
  scanExpiryAlerts: () => apiClient.post('/inventory/expiry-alerts/scan'),
  createAdjustment: (data: object) => apiClient.post('/inventory/adjustments', data),
};

// Sales
export const salesApi = {
  getOrders: (params?: object) => apiClient.get('/sales/orders', { params }),
  getOrderById: (id: string) => apiClient.get(`/sales/orders/${id}`),
  createOrder: (data: object) => apiClient.post('/sales/orders', data),
  confirmOrder: (id: string) => apiClient.patch(`/sales/orders/${id}/confirm`),
  cancelOrder: (id: string) => apiClient.patch(`/sales/orders/${id}/cancel`),
  getCustomers: (params?: object) => apiClient.get('/sales/customers', { params }),
  createCustomer: (data: object) => apiClient.post('/sales/customers', data),
  getInvoices: (params?: object) => apiClient.get('/sales/invoices', { params }),
  getARAging: () => apiClient.get('/sales/ar-aging'),
  resolvePrice: (params: object) => apiClient.get('/sales/resolve-price', { params }),
};

// TIER 3: CRM, Loyalty, Maintenance, Portal, Bank, Audit, BI
export const crmApi = {
  getLeads: () => apiClient.get('/crm/leads'),
  createLead: (data: object) => apiClient.post('/crm/leads', data),
  updateLead: (id: string, data: object) => apiClient.put(`/crm/leads/${id}`, data),
  convertLead: (id: string) => apiClient.post(`/crm/leads/${id}/convert`),
};
export const loyaltyApi = {
  getPrograms: () => apiClient.get('/loyalty/programs'),
  createProgram: (data: object) => apiClient.post('/loyalty/programs', data),
  getAccounts: () => apiClient.get('/loyalty/accounts'),
  createAccount: (data: object) => apiClient.post('/loyalty/accounts', data),
  adjustPoints: (id: string, data: object) => apiClient.post(`/loyalty/accounts/${id}/points`, data),
};
export const maintenanceApi = {
  list: () => apiClient.get('/maintenance'),
  create: (data: object) => apiClient.post('/maintenance', data),
  complete: (id: string, data: object) => apiClient.post(`/maintenance/${id}/complete`, data),
};
export const portalApi = {
  getUsers: () => apiClient.get('/portal/users'),
  createUser: (data: object) => apiClient.post('/portal/users', data),
  getCustomerSummary: (customerId: string) => apiClient.get(`/portal/customer/${customerId}/summary`),
};
export const bankApi = {
  getBook: () => apiClient.get('/finance/bank-book'),
  getRecon: () => apiClient.get('/finance/bank-reconciliation'),
  createRecon: (data: object) => apiClient.post('/finance/bank-reconciliation', data),
};
export const auditApi = { list: (params?: object) => apiClient.get('/audit', { params }) };
export const biApi = { getDashboard: () => apiClient.get('/bi/dashboard') };

// WMS (lokasi, putaway, picking, QC)
export const wmsApi = {
  getLocations: (params?: object) => apiClient.get('/wms/locations', { params }),
  createZone: (data: object) => apiClient.post('/wms/zones', data),
  createRack: (data: object) => apiClient.post('/wms/racks', data),
  createBin: (data: object) => apiClient.post('/wms/bins', data),
  getPutaway: (params?: object) => apiClient.get('/wms/putaway', { params }),
  assignBin: (data: object) => apiClient.post('/wms/putaway', data),
  getPicking: (doId: string) => apiClient.get(`/wms/picking/${doId}`),
  getQc: () => apiClient.get('/wms/qc'),
  setQc: (grItemId: string, data: object) => apiClient.post(`/wms/qc/${grItemId}`, data),
};

// Perencanaan Permintaan
export const planningApi = {
  getReplenishment: (params?: object) => apiClient.get('/planning/replenishment', { params }),
  getForecast: (params?: object) => apiClient.get('/planning/forecast', { params }),
  generatePR: (data: object) => apiClient.post('/planning/generate-pr', data),
};

// SFA / Salesman
export const sfaApi = {
  getSalesmen: () => apiClient.get('/sfa/salesmen'),
  createSalesman: (data: object) => apiClient.post('/sfa/salesmen', data),
  updateSalesman: (id: string, data: object) => apiClient.put(`/sfa/salesmen/${id}`, data),
  upsertTarget: (data: object) => apiClient.post('/sfa/targets', data),
  getPerformance: (params?: object) => apiClient.get('/sfa/performance', { params }),
  getVisits: (params?: object) => apiClient.get('/sfa/visits', { params }),
  createVisit: (data: object) => apiClient.post('/sfa/visits', data),
};

// Harga & Promo
export const pricingApi = {
  getMatrices: () => apiClient.get('/pricing/matrices'),
  createMatrix: (data: object) => apiClient.post('/pricing/matrices', data),
  getContracts: () => apiClient.get('/pricing/contracts'),
  createContract: (data: object) => apiClient.post('/pricing/contracts', data),
  getPromotions: () => apiClient.get('/pricing/promotions'),
  createPromotion: (data: object) => apiClient.post('/pricing/promotions', data),
};

// Purchasing
export const purchasingApi = {
  getVendors: (params?: object) => apiClient.get('/purchasing/vendors', { params }),
  createVendor: (data: object) => apiClient.post('/purchasing/vendors', data),
  getPRs: (params?: object) => apiClient.get('/purchasing/requisitions', { params }),
  createPR: (data: object) => apiClient.post('/purchasing/requisitions', data),
  approvePR: (id: string) => apiClient.patch(`/purchasing/requisitions/${id}/approve`),
  getPOs: (params?: object) => apiClient.get('/purchasing/orders', { params }),
  getPOById: (id: string) => apiClient.get(`/purchasing/orders/${id}`),
  createPO: (data: object) => apiClient.post('/purchasing/orders', data),
  approvePO: (id: string) => apiClient.patch(`/purchasing/orders/${id}/approve`),
  createGR: (data: object) => apiClient.post('/purchasing/receipts', data),
  getROPs: () => apiClient.get('/purchasing/reorder-points'),
  checkROPs: () => apiClient.post('/purchasing/reorder-points/check'),
};

// Logistics
export const logisticsApi = {
  getTrips: (params?: object) => apiClient.get('/logistics/trips', { params }),
  createTrip: (data: object) => apiClient.post('/logistics/trips', data),
  startTrip: (id: string) => apiClient.patch(`/logistics/trips/${id}/start`),
  getDOs: (params?: object) => apiClient.get('/logistics/delivery-orders', { params }),
  createDO: (data: object) => apiClient.post('/logistics/delivery-orders', data),
  createPOD: (id: string, data: object) => apiClient.post(`/logistics/delivery-orders/${id}/pod`, data),
  getVehicles: () => apiClient.get('/logistics/vehicles'),
  getDrivers: () => apiClient.get('/logistics/drivers'),
};

// Returns (RMA)
export const returnsApi = {
  list: (params?: object) => apiClient.get('/returns', { params }),
  getById: (id: string) => apiClient.get(`/returns/${id}`),
  create: (data: object) => apiClient.post('/returns', data),
  approve: (id: string) => apiClient.patch(`/returns/${id}/approve`),
  reject: (id: string) => apiClient.patch(`/returns/${id}/reject`),
  receive: (id: string) => apiClient.patch(`/returns/${id}/receive`),
};

// Reports
export const reportApi = {
  getDashboard: () => apiClient.get('/reports/dashboard'),
  getInventoryValuation: (params?: object) => apiClient.get('/reports/inventory-valuation', { params }),
  getSlowMoving: (params?: object) => apiClient.get('/reports/slow-moving', { params }),
  getStockTurnover: (params?: object) => apiClient.get('/reports/stock-turnover', { params }),
};

// Master
export const masterApi = {
  getCompanies: () => apiClient.get('/master/companies'),
  getWarehouses: (params?: object) => apiClient.get('/master/warehouses', { params }),
  getUoMs: () => apiClient.get('/master/uom'),
  // Roles
  getRoles: () => apiClient.get('/master/roles'),
  createRole: (data: object) => apiClient.post('/master/roles', data),
  updateRole: (id: string, data: object) => apiClient.put(`/master/roles/${id}`, data),
  deleteRole: (id: string) => apiClient.delete(`/master/roles/${id}`),
  getRolePermissions: (id: string) => apiClient.get(`/master/roles/${id}/permissions`),
  setRolePermissions: (id: string, permissionIds: string[]) => apiClient.put(`/master/roles/${id}/permissions`, { permissionIds }),
  // Users
  getUsers: () => apiClient.get('/master/users'),
  createUser: (data: object) => apiClient.post('/master/users', data),
  updateUser: (id: string, data: object) => apiClient.put(`/master/users/${id}`, data),
  deleteUser: (id: string) => apiClient.delete(`/master/users/${id}`),
  resetPassword: (id: string, password: string) => apiClient.patch(`/master/users/${id}/reset-password`, { password }),
  // Notifications
  getNotifications: () => apiClient.get('/master/notifications'),
  markNotifRead: (id: string) => apiClient.patch(`/master/notifications/${id}/read`),
};

// Settings / Company Profile
export const settingsApi = {
  get: () => apiClient.get('/settings'),
  update: (data: object) => apiClient.put('/settings', data),
};

// Finance — PSAK Compliant
export const financeApi = {
  // Summary
  getSummary: () => apiClient.get('/finance/summary'),
  // Chart of Accounts
  getCOA: (params?: object) => apiClient.get('/finance/coa', { params }),
  createCOA: (data: object) => apiClient.post('/finance/coa', data),
  updateCOA: (id: string, data: object) => apiClient.put(`/finance/coa/${id}`, data),
  // Journal Entries
  getJournals: (params?: object) => apiClient.get('/finance/journals', { params }),
  createJournal: (data: object) => apiClient.post('/finance/journals', data),
  postJournal: (id: string) => apiClient.patch(`/finance/journals/${id}/post`),
  // Financial Statements
  getGeneralLedger: (params?: object) => apiClient.get('/finance/ledger', { params }),
  getTrialBalance: (params?: object) => apiClient.get('/finance/trial-balance', { params }),
  getBalanceSheet: (params?: object) => apiClient.get('/finance/balance-sheet', { params }),
  getIncomeStatement: (params?: object) => apiClient.get('/finance/income-statement', { params }),
  getCashFlow: (params?: object) => apiClient.get('/finance/cash-flow', { params }),
  getARAgingReport: () => apiClient.get('/finance/ar-aging'),
  // Invoices
  getInvoices: (params?: object) => apiClient.get('/finance/invoices', { params }),
  createInvoice: (data: object) => apiClient.post('/finance/invoices', data),
  recordPayment: (invoiceId: string, data: object) => apiClient.post(`/finance/invoices/${invoiceId}/payments`, data),
  cancelInvoice: (invoiceId: string, data: object) => apiClient.post(`/finance/invoices/${invoiceId}/cancel`, data),
  createCreditNote: (invoiceId: string, data: object) => apiClient.post(`/finance/invoices/${invoiceId}/credit-note`, data),
  // Hutang Usaha (AP)
  getVendorBills: (params?: object) => apiClient.get('/finance/vendor-bills', { params }),
  createVendorBill: (data: object) => apiClient.post('/finance/vendor-bills', data),
  payVendorBill: (billId: string, data: object) => apiClient.post(`/finance/vendor-bills/${billId}/payments`, data),
  getApAging: () => apiClient.get('/finance/ap-aging'),
  // Penagihan & Kontrol Kredit
  getCollections: () => apiClient.get('/finance/collections'),
  remindInvoice: (invoiceId: string) => apiClient.post(`/finance/collections/${invoiceId}/remind`),
  getCreditControl: () => apiClient.get('/finance/credit-control'),
  setCreditStatus: (customerId: string, data: object) => apiClient.post(`/finance/credit-control/${customerId}`, data),
  // Pajak / e-Faktur (PPN)
  getPpnReport: (params?: object) => apiClient.get('/finance/ppn-report', { params }),
  assignTaxNumber: (invoiceId: string) => apiClient.post(`/finance/invoices/${invoiceId}/tax-number`),
  efakturExportUrl: (params: { year: number; month: number }) => `/api/finance/efaktur-export?year=${params.year}&month=${params.month}`,
  // Periode Akuntansi (Tutup Buku)
  getPeriods: () => apiClient.get('/finance/periods'),
  closePeriod: (data: object) => apiClient.post('/finance/periods/close', data),
  reopenPeriod: (id: string) => apiClient.post(`/finance/periods/${id}/reopen`),
  // Fixed Assets
  getAssets: (params?: object) => apiClient.get('/finance/assets', { params }),
  createAsset: (data: object) => apiClient.post('/finance/assets', data),
  updateAsset: (id: string, data: object) => apiClient.put(`/finance/assets/${id}`, data),
};
