import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import Layout from './components/layout/Layout';

// Auth
import LoginPage from './pages/Login';

// Dashboard
import Dashboard from './pages/dashboard/Dashboard';

// Products
import ProductsPage from './pages/products/ProductsPage';

// Inventory
import StockPage from './pages/inventory/StockPage';
import MovementsPage from './pages/inventory/MovementsPage';
import TransferPage from './pages/inventory/TransferPage';
import CycleCountPage from './pages/inventory/CycleCountPage';
import AdjustmentPage from './pages/inventory/AdjustmentPage';
import WmsPage from './pages/inventory/WmsPage';
import ExpiryAlertPage from './pages/inventory/ExpiryAlertPage';

// Sales
import SalesOrderPage from './pages/sales/SalesOrderPage';
import CustomersPage from './pages/sales/CustomersPage';
import InvoicesPage from './pages/sales/InvoicesPage';
import SalesARAgingPage from './pages/sales/ARAgingPage';
import PricingPage from './pages/sales/PricingPage';
import SfaPage from './pages/sales/SfaPage';
import LeadsPage from './pages/sales/LeadsPage';
import LoyaltyPage from './pages/sales/LoyaltyPage';
import MaintenancePage from './pages/logistics/MaintenancePage';
import PortalPage from './pages/master/PortalPage';
import AuditPage from './pages/master/AuditPage';
import BankReconPage from './pages/finance/BankReconPage';
import BiDashboardPage from './pages/reports/BiDashboardPage';

// Purchasing
import PRPage from './pages/purchasing/PRPage';
import PurchaseOrderPage from './pages/purchasing/PurchaseOrderPage';
import GoodsReceiptPage from './pages/purchasing/GoodsReceiptPage';
import VendorsPage from './pages/purchasing/VendorsPage';
import ROPPage from './pages/purchasing/ROPPage';
import PlanningPage from './pages/purchasing/PlanningPage';

// Logistics
import DeliveryOrderPage from './pages/logistics/DeliveryOrderPage';
import TripPage from './pages/logistics/TripPage';

// Returns
import ReturnOrderPage from './pages/returns/ReturnOrderPage';

// Reports
import InventoryValuationPage from './pages/reports/InventoryValuationPage';
import SlowMovingPage from './pages/reports/SlowMovingPage';
import StockTurnoverPage from './pages/reports/StockTurnoverPage';

// Master
import CompaniesPage from './pages/master/CompaniesPage';
import WarehousesPage from './pages/master/WarehousesPage';
import UsersPage from './pages/master/UsersPage';
import RolesPage from './pages/master/RolesPage';

// Finance
import FinanceDashboardPage from './pages/finance/FinanceDashboardPage';
import ChartOfAccountsPage from './pages/finance/ChartOfAccountsPage';
import JournalEntryPage from './pages/finance/JournalEntryPage';
import GeneralLedgerPage from './pages/finance/GeneralLedgerPage';
import BalanceSheetPage from './pages/finance/BalanceSheetPage';
import IncomeStatementPage from './pages/finance/IncomeStatementPage';
import TrialBalancePage from './pages/finance/TrialBalancePage';
import CashFlowPage from './pages/finance/CashFlowPage';
import InvoicePage from './pages/finance/InvoicePage';
import PeriodsPage from './pages/finance/PeriodsPage';
import PayablesPage from './pages/finance/PayablesPage';
import TaxPage from './pages/finance/TaxPage';
import CollectionsPage from './pages/finance/CollectionsPage';
import ARAgingPage from './pages/finance/ARAgingPage';
import FixedAssetsPage from './pages/finance/FixedAssetsPage';

// Settings
import SettingsPage from './pages/settings/SettingsPage';
import CompanySetupPage from './pages/settings/CompanySetupPage';

// Setup Wizard
import SetupWizardPage from './pages/setup/SetupWizardPage';

import { useEffect, useState } from 'react';
import { settingsApi } from './api/client';

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, accessToken } = useAuthStore();
  // Wajib ada token, bukan sekadar flag — cegah sesi basi tanpa token.
  return isAuthenticated && accessToken ? <>{children}</> : <Navigate to="/login" replace />;
}

// Redirect ke /setup jika company belum dikonfigurasi
function SetupGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuthStore();
  const [checking, setChecking] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) { setChecking(false); return; }
    // Pakai endpoint /status yang langsung cek apakah record company_settings ada di DB
    import('./api/client').then(({ default: apiClient }) =>
      apiClient.get('/settings/status')
        .then(res => {
          const isSetupDone = !!res?.data?.data?.isSetupDone;
          setNeedsSetup(!isSetupDone);
        })
        .catch(() => setNeedsSetup(false))
        .finally(() => setChecking(false))
    );
  }, [isAuthenticated]);

  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (checking) return (
    <div className="flex items-center justify-center h-screen bg-gray-50">
      <div className="animate-spin w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full" />
    </div>
  );
  if (needsSetup) return <Navigate to="/setup" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        {/* Setup wizard — full screen, hanya butuh auth, tidak perlu setup selesai */}
        <Route path="/setup" element={<PrivateRoute><SetupWizardPage /></PrivateRoute>} />

        <Route
          path="/"
          element={<SetupGuard><Layout /></SetupGuard>}
        >
          <Route index element={<Dashboard />} />

          {/* Produk */}
          <Route path="products" element={<ProductsPage />} />

          {/* Inventory */}
          <Route path="inventory/stocks" element={<StockPage />} />
          <Route path="inventory/movements" element={<MovementsPage />} />
          <Route path="inventory/transfers" element={<TransferPage />} />
          <Route path="inventory/cycle-counts" element={<CycleCountPage />} />
          <Route path="inventory/adjustments" element={<AdjustmentPage />} />
          <Route path="inventory/wms" element={<WmsPage />} />
          <Route path="inventory/expiry" element={<ExpiryAlertPage />} />

          {/* Sales */}
          <Route path="sales/orders" element={<SalesOrderPage />} />
          <Route path="sales/customers" element={<CustomersPage />} />
          <Route path="sales/invoices" element={<InvoicesPage />} />
          <Route path="sales/ar-aging" element={<SalesARAgingPage />} />
          <Route path="sales/pricing" element={<PricingPage />} />
          <Route path="sales/sfa" element={<SfaPage />} />
          <Route path="sales/leads" element={<LeadsPage />} />
          <Route path="sales/loyalty" element={<LoyaltyPage />} />

          {/* Purchasing */}
          <Route path="purchasing/requisitions" element={<PRPage />} />
          <Route path="purchasing/orders" element={<PurchaseOrderPage />} />
          <Route path="purchasing/receipts" element={<GoodsReceiptPage />} />
          <Route path="purchasing/vendors" element={<VendorsPage />} />
          <Route path="purchasing/reorder-points" element={<ROPPage />} />
          <Route path="purchasing/planning" element={<PlanningPage />} />

          {/* Logistics */}
          <Route path="logistics/delivery-orders" element={<DeliveryOrderPage />} />
          <Route path="logistics/trips" element={<TripPage />} />
          <Route path="logistics/maintenance" element={<MaintenancePage />} />

          {/* Returns */}
          <Route path="returns" element={<ReturnOrderPage />} />

          {/* Reports */}
          <Route path="reports/inventory" element={<InventoryValuationPage />} />
          <Route path="reports/slow-moving" element={<SlowMovingPage />} />
          <Route path="reports/turnover" element={<StockTurnoverPage />} />
          <Route path="reports/bi" element={<BiDashboardPage />} />

          {/* Master */}
          <Route path="master/companies" element={<CompaniesPage />} />
          <Route path="master/warehouses" element={<WarehousesPage />} />
          <Route path="master/users" element={<UsersPage />} />
          <Route path="master/roles" element={<RolesPage />} />
          <Route path="master/portal" element={<PortalPage />} />
          <Route path="master/audit" element={<AuditPage />} />

          {/* Finance — PSAK */}
          <Route path="finance" element={<FinanceDashboardPage />} />
          <Route path="finance/coa" element={<ChartOfAccountsPage />} />
          <Route path="finance/journals" element={<JournalEntryPage />} />
          <Route path="finance/ledger" element={<GeneralLedgerPage />} />
          <Route path="finance/trial-balance" element={<TrialBalancePage />} />
          <Route path="finance/balance-sheet" element={<BalanceSheetPage />} />
          <Route path="finance/income-statement" element={<IncomeStatementPage />} />
          <Route path="finance/cash-flow" element={<CashFlowPage />} />
          <Route path="finance/invoices" element={<InvoicePage />} />
          <Route path="finance/payables" element={<PayablesPage />} />
          <Route path="finance/tax" element={<TaxPage />} />
          <Route path="finance/collections" element={<CollectionsPage />} />
          <Route path="finance/bank-reconciliation" element={<BankReconPage />} />
          <Route path="finance/periods" element={<PeriodsPage />} />
          <Route path="finance/ar-aging" element={<ARAgingPage />} />
          <Route path="finance/assets" element={<FixedAssetsPage />} />

          {/* Settings & misc */}
          <Route path="settings" element={<SettingsPage />} />
          <Route path="settings/company" element={<CompanySetupPage />} />
          <Route path="profile" element={<SettingsPage />} />
          <Route path="notifications" element={<SettingsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
