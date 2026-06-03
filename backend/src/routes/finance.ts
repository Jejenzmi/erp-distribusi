import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import {
  listCOA, createCOA, updateCOA,
  listJournals, createJournal, postJournal,
  getGeneralLedger, getTrialBalance,
  getBalanceSheet, getIncomeStatement, getCashFlow,
  listInvoices, createInvoice, recordPayment, getARAgingReport,
  cancelInvoice, createCreditNote,
  listPeriods, closePeriod, reopenPeriod,
  listAssets, createAsset, updateAsset,
  getFinancialSummary,
} from '../controllers/financeController';
import { listBills, createBill, payBill, getApAging } from '../controllers/apController';
import { getPpnReport, assignTaxInvoiceNo, exportEfaktur } from '../controllers/taxController';
import { getCollections, remindInvoice, getCreditControl, setCreditStatus } from '../controllers/collectionsController';

const router = Router();
router.use(authenticate);

// Chart of Accounts
router.get('/coa', listCOA);
router.post('/coa', createCOA);
router.put('/coa/:id', updateCOA);

// Journal Entries
router.get('/journals', listJournals);
router.post('/journals', createJournal);
router.patch('/journals/:id/post', postJournal);

// Reports
router.get('/ledger', getGeneralLedger);
router.get('/trial-balance', getTrialBalance);
router.get('/balance-sheet', getBalanceSheet);
router.get('/income-statement', getIncomeStatement);
router.get('/cash-flow', getCashFlow);
router.get('/ar-aging', getARAgingReport);

// Invoices & Payments
router.get('/invoices', listInvoices);
router.post('/invoices', createInvoice);
router.post('/invoices/:invoiceId/payments', recordPayment);
router.post('/invoices/:invoiceId/cancel', cancelInvoice);
router.post('/invoices/:invoiceId/credit-note', createCreditNote);

// Penagihan & Kontrol Kredit
router.get('/collections', getCollections);
router.post('/collections/:invoiceId/remind', remindInvoice);
router.get('/credit-control', getCreditControl);
router.post('/credit-control/:customerId', setCreditStatus);

// Pajak / e-Faktur (PPN)
router.get('/ppn-report', getPpnReport);
router.get('/efaktur-export', exportEfaktur);
router.post('/invoices/:invoiceId/tax-number', assignTaxInvoiceNo);

// Hutang Usaha (AP)
router.get('/vendor-bills', listBills);
router.post('/vendor-bills', createBill);
router.post('/vendor-bills/:billId/payments', payBill);
router.get('/ap-aging', getApAging);

// Periode Akuntansi (Tutup Buku)
router.get('/periods', listPeriods);
router.post('/periods/close', closePeriod);
router.post('/periods/:id/reopen', reopenPeriod);

// Fixed Assets
router.get('/assets', listAssets);
router.post('/assets', createAsset);
router.put('/assets/:id', updateAsset);

// Summary
router.get('/summary', getFinancialSummary);

export default router;
