import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import {
  listLeads, createLead, updateLead, convertLead,
  listLoyaltyPrograms, createLoyaltyProgram, listLoyaltyAccounts, createLoyaltyAccount, adjustLoyaltyPoints,
  listMaintenance, createMaintenance, completeMaintenance,
  listPortalUsers, createPortalUser, getCustomerPortalSummary,
  getBankBook, listBankRecon, createBankRecon,
  listAudit, getBiDashboard,
} from '../controllers/extrasController';

const router = Router();
router.use(authenticate);

// CRM / Leads
router.get('/crm/leads', listLeads);
router.post('/crm/leads', authorize('sales', 'create'), createLead);
router.put('/crm/leads/:id', authorize('sales', 'edit'), updateLead);
router.post('/crm/leads/:id/convert', authorize('sales', 'create'), convertLead);

// Loyalty
router.get('/loyalty/programs', listLoyaltyPrograms);
router.post('/loyalty/programs', authorize('sales', 'create'), createLoyaltyProgram);
router.get('/loyalty/accounts', listLoyaltyAccounts);
router.post('/loyalty/accounts', authorize('sales', 'create'), createLoyaltyAccount);
router.post('/loyalty/accounts/:id/points', authorize('sales', 'edit'), adjustLoyaltyPoints);

// Pemeliharaan armada
router.get('/maintenance', listMaintenance);
router.post('/maintenance', authorize('logistics', 'create'), createMaintenance);
router.post('/maintenance/:id/complete', authorize('logistics', 'edit'), completeMaintenance);

// Portal
router.get('/portal/users', listPortalUsers);
router.post('/portal/users', authorize('master', 'create'), createPortalUser);
router.get('/portal/customer/:customerId/summary', getCustomerPortalSummary);

// Rekonsiliasi bank
router.get('/finance/bank-book', getBankBook);
router.get('/finance/bank-reconciliation', listBankRecon);
router.post('/finance/bank-reconciliation', authorize('finance', 'create'), createBankRecon);

// Audit log
router.get('/audit', listAudit);

// BI dashboard
router.get('/bi/dashboard', getBiDashboard);

export default router;
