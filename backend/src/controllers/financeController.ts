import { Response } from 'express';
import prisma from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { successResponse, errorResponse } from '../utils/helpers';
import { postJournal as postJournalSvc, getAccountId, ACC, assertPeriodOpen } from '../services/accountingService';

// =========================================================
// CHART OF ACCOUNTS (PSAK 1)
// =========================================================

export const listCOA = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const { type, search } = req.query;

    const where: Record<string, unknown> = { companyId };
    if (type) where.accountType = String(type);
    if (search) {
      where.OR = [
        { code: { contains: String(search), mode: 'insensitive' } },
        { name: { contains: String(search), mode: 'insensitive' } },
      ];
    }

    const accounts = await prisma.chartOfAccount.findMany({
      where,
      include: { chartOfAccount: { select: { id: true, code: true, name: true } } },
      orderBy: { code: 'asc' },
    });

    successResponse(res, accounts);
  } catch (error) {
    console.error(error);
    errorResponse(res, 'Gagal mengambil Chart of Accounts', 500);
  }
};

export const createCOA = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const { code, name, accountType, parentId, normalBalance, description } = req.body;

    if (!code || !name || !accountType) {
      errorResponse(res, 'Kode, nama, dan tipe akun wajib diisi', 400);
      return;
    }

    const account = await prisma.chartOfAccount.create({
      data: {
        companyId,
        code,
        name,
        accountType,
        parentId: parentId || null,
        normalBalance: normalBalance || 'DEBIT',
        description: description || null,
      },
    });

    successResponse(res, account, 'Akun berhasil dibuat');
  } catch (error: any) {
    if (error?.code === 'P2002') {
      errorResponse(res, 'Kode akun sudah digunakan', 400);
    } else {
      console.error(error);
      errorResponse(res, 'Gagal membuat akun', 500);
    }
  }
};

export const updateCOA = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    const { name, description, isActive } = req.body;

    const account = await prisma.chartOfAccount.update({
      where: { id },
      data: { name, description, isActive },
    });

    successResponse(res, account, 'Akun berhasil diperbarui');
  } catch (error) {
    console.error(error);
    errorResponse(res, 'Gagal memperbarui akun', 500);
  }
};

// =========================================================
// JOURNAL ENTRIES
// =========================================================

export const listJournals = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const { page = '1', limit = '20', type, isPosted, startDate, endDate } = req.query;
    const skip = (parseInt(String(page)) - 1) * parseInt(String(limit));

    const where: Record<string, unknown> = { companyId };
    if (type) where.type = String(type);
    if (isPosted !== undefined) where.isPosted = isPosted === 'true';
    if (startDate || endDate) {
      where.transactionDate = {};
      if (startDate) (where.transactionDate as any).gte = new Date(String(startDate));
      if (endDate) (where.transactionDate as any).lte = new Date(String(endDate));
    }

    const [total, journals] = await Promise.all([
      prisma.journalEntry.count({ where }),
      prisma.journalEntry.findMany({
        where,
        include: {
          JournalEntryLine: {
            include: {
              chartOfAccount: { select: { id: true, code: true, name: true } },
            },
          },
          user: { select: { id: true, fullName: true } },
        },
        orderBy: { transactionDate: 'desc' },
        skip,
        take: parseInt(String(limit)),
      }),
    ]);

    successResponse(res, { data: journals, meta: { total, page: parseInt(String(page)), limit: parseInt(String(limit)) } });
  } catch (error) {
    console.error(error);
    errorResponse(res, 'Gagal mengambil jurnal', 500);
  }
};

export const createJournal = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const createdById = req.user!.userId;
    const { type, transactionDate, description, lines } = req.body;

    if (!lines || !Array.isArray(lines) || lines.length < 2) {
      errorResponse(res, 'Minimal 2 baris jurnal diperlukan', 400);
      return;
    }

    const totalDebit = lines.reduce((s: number, l: any) => s + (parseFloat(l.debitAmount) || 0), 0);
    const totalCredit = lines.reduce((s: number, l: any) => s + (parseFloat(l.creditAmount) || 0), 0);

    if (Math.abs(totalDebit - totalCredit) > 0.01) {
      errorResponse(res, `Jurnal tidak balance: Debit ${totalDebit} ≠ Kredit ${totalCredit}`, 400);
      return;
    }

    // Tolak posting manual ke periode yang sudah ditutup.
    await assertPeriodOpen(prisma, companyId, new Date(transactionDate));

    // Generate journal number
    const count = await prisma.journalEntry.count({ where: { companyId } });
    const journalNo = `JE/${new Date().getFullYear()}/${String(count + 1).padStart(5, '0')}`;

    const journal = await prisma.journalEntry.create({
      data: {
        companyId,
        createdById,
        journalNo,
        type,
        transactionDate: new Date(transactionDate),
        description,
        totalDebit,
        totalCredit,
        JournalEntryLine: {
          create: lines.map((l: any) => ({
            coaId: l.coaId,
            description: l.description || null,
            debitAmount: parseFloat(l.debitAmount) || 0,
            creditAmount: parseFloat(l.creditAmount) || 0,
          })),
        },
      },
      include: { JournalEntryLine: { include: { chartOfAccount: { select: { code: true, name: true } } } } },
    });

    successResponse(res, journal, 'Jurnal berhasil dibuat');
  } catch (error) {
    console.error(error);
    errorResponse(res, 'Gagal membuat jurnal', 500);
  }
};

export const postJournal = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    const journal = await prisma.journalEntry.update({
      where: { id },
      data: { isPosted: true, postedAt: new Date() },
    });
    successResponse(res, journal, 'Jurnal berhasil diposting');
  } catch (error) {
    console.error(error);
    errorResponse(res, 'Gagal memposting jurnal', 500);
  }
};

// =========================================================
// GENERAL LEDGER
// =========================================================

export const getGeneralLedger = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const { coaId, startDate, endDate } = req.query;

    const where: Record<string, unknown> = {
      journalEntry: {
        companyId,
        isPosted: true,
        ...(startDate || endDate
          ? {
              transactionDate: {
                ...(startDate ? { gte: new Date(String(startDate)) } : {}),
                ...(endDate ? { lte: new Date(String(endDate)) } : {}),
              },
            }
          : {}),
      },
    };
    if (coaId) where.coaId = String(coaId);

    const lines = await prisma.journalEntryLine.findMany({
      where,
      include: {
        chartOfAccount: { select: { id: true, code: true, name: true, accountType: true, normalBalance: true } },
        journalEntry: { select: { journalNo: true, transactionDate: true, description: true, type: true } },
      },
      orderBy: { journalEntry: { transactionDate: 'asc' } },
    });

    // Group by account
    const grouped: Record<string, any> = {};
    for (const line of lines) {
      const key = line.coaId;
      if (!grouped[key]) {
        grouped[key] = {
          coa: line.chartOfAccount,
          lines: [],
          totalDebit: 0,
          totalCredit: 0,
        };
      }
      grouped[key].lines.push({
        date: line.journalEntry.transactionDate,
        journalNo: line.journalEntry.journalNo,
        description: line.description || line.journalEntry.description,
        debit: line.debitAmount,
        credit: line.creditAmount,
      });
      grouped[key].totalDebit += line.debitAmount;
      grouped[key].totalCredit += line.creditAmount;
    }

    const ledger = Object.values(grouped).map((g: any) => ({
      ...g,
      balance: g.coa.normalBalance === 'DEBIT'
        ? g.totalDebit - g.totalCredit
        : g.totalCredit - g.totalDebit,
    }));

    successResponse(res, ledger);
  } catch (error) {
    console.error(error);
    errorResponse(res, 'Gagal mengambil buku besar', 500);
  }
};

// =========================================================
// TRIAL BALANCE (Neraca Saldo)
// =========================================================

export const getTrialBalance = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const { endDate } = req.query;
    const upToDate = endDate ? new Date(String(endDate)) : new Date();

    const accounts = await prisma.chartOfAccount.findMany({
      where: { companyId, isActive: true },
      include: {
        JournalEntryLine: {
          include: {
            journalEntry: { select: { isPosted: true, transactionDate: true } },
          },
        },
      },
      orderBy: { code: 'asc' },
    });

    const rows = accounts.map(acc => {
      const lines = acc.JournalEntryLine.filter(
        l => l.journalEntry.isPosted && l.journalEntry.transactionDate <= upToDate
      );
      const totalDebit = lines.reduce((s, l) => s + l.debitAmount, 0);
      const totalCredit = lines.reduce((s, l) => s + l.creditAmount, 0);
      const balance = acc.normalBalance === 'DEBIT'
        ? totalDebit - totalCredit
        : totalCredit - totalDebit;

      return {
        code: acc.code,
        name: acc.name,
        accountType: acc.accountType,
        normalBalance: acc.normalBalance,
        totalDebit,
        totalCredit,
        balance,
      };
    });

    const grandDebit = rows.reduce((s, r) => s + r.totalDebit, 0);
    const grandCredit = rows.reduce((s, r) => s + r.totalCredit, 0);
    const isBalanced = Math.abs(grandDebit - grandCredit) < 0.01;

    successResponse(res, { rows: rows.filter(r => r.totalDebit > 0 || r.totalCredit > 0), grandDebit, grandCredit, isBalanced });
  } catch (error) {
    console.error(error);
    errorResponse(res, 'Gagal mengambil neraca saldo', 500);
  }
};

// =========================================================
// BALANCE SHEET — Laporan Posisi Keuangan (PSAK 1)
// =========================================================

export const getBalanceSheet = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const { asOfDate } = req.query;
    const reportDate = asOfDate ? new Date(String(asOfDate)) : new Date();

    // Get all accounts with their journal line balances
    const accounts = await prisma.chartOfAccount.findMany({
      where: { companyId, isActive: true },
      include: {
        JournalEntryLine: {
          include: { journalEntry: { select: { isPosted: true, transactionDate: true } } },
        },
      },
      orderBy: { code: 'asc' },
    });

    const calcBalance = (acc: any) => {
      const lines = acc.JournalEntryLine.filter(
        (l: any) => l.journalEntry.isPosted && l.journalEntry.transactionDate <= reportDate
      );
      const dr = lines.reduce((s: number, l: any) => s + l.debitAmount, 0);
      const cr = lines.reduce((s: number, l: any) => s + l.creditAmount, 0);
      return acc.normalBalance === 'DEBIT' ? dr - cr : cr - dr;
    };

    // Recursively build section with all nested children
    const buildTree = (parentId: string | null, type: string): any[] =>
      accounts
        .filter(a => a.accountType === type && a.parentId === parentId)
        .map(a => {
          const children = buildTree(a.id, type);
          const ownBalance = calcBalance(a);
          const childrenTotal = sumTree(children);
          return {
            code: a.code,
            name: a.name,
            balance: ownBalance + childrenTotal,
            ownBalance,
            children,
          };
        });

    const sumTree = (nodes: any[]): number =>
      nodes.reduce((s, n) => s + (n.balance || 0), 0);

    // Sum ALL accounts of a given type (leaf nodes with actual journal entries)
    const sumByType = (type: string) =>
      accounts
        .filter(a => a.accountType === type)
        .reduce((s, a) => s + calcBalance(a), 0);

    const assets = buildTree(null, 'ASSET');
    const liabilities = buildTree(null, 'LIABILITY');
    const equity = buildTree(null, 'EQUITY');

    // Net income: Revenue - Expense (affects Equity)
    const totalRevenue = sumByType('REVENUE');
    const totalExpense = sumByType('EXPENSE');
    const netIncome = totalRevenue - totalExpense;

    const totalAssets = sumByType('ASSET');
    const totalLiabilities = sumByType('LIABILITY');
    const totalEquity = sumByType('EQUITY') + netIncome;

    successResponse(res, {
      reportDate: reportDate.toISOString(),
      assetSection: assets,
      liabilitySection: liabilities,
      equitySection: equity,
      netIncome,
      totalAssets,
      totalLiabilities,
      totalEquity,
      totalLiabilitiesAndEquity: totalLiabilities + totalEquity,
      isBalanced: Math.abs(totalAssets - (totalLiabilities + totalEquity)) < 1,
    });
  } catch (error) {
    console.error(error);
    errorResponse(res, 'Gagal membuat neraca keuangan', 500);
  }
};

// =========================================================
// INCOME STATEMENT — Laba Rugi (PSAK 1)
// =========================================================

export const getIncomeStatement = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const { startDate, endDate } = req.query;
    const start = startDate ? new Date(String(startDate)) : new Date(new Date().getFullYear(), 0, 1);
    const end = endDate ? new Date(String(endDate)) : new Date();

    const accounts = await prisma.chartOfAccount.findMany({
      where: { companyId, isActive: true, accountType: { in: ['REVENUE', 'EXPENSE'] } },
      include: {
        JournalEntryLine: {
          include: { journalEntry: { select: { isPosted: true, transactionDate: true } } },
        },
      },
      orderBy: { code: 'asc' },
    });

    const calcPeriodBalance = (acc: any) => {
      const lines = acc.JournalEntryLine.filter(
        (l: any) =>
          l.journalEntry.isPosted &&
          l.journalEntry.transactionDate >= start &&
          l.journalEntry.transactionDate <= end
      );
      const dr = lines.reduce((s: number, l: any) => s + l.debitAmount, 0);
      const cr = lines.reduce((s: number, l: any) => s + l.creditAmount, 0);
      return acc.normalBalance === 'DEBIT' ? dr - cr : cr - dr;
    };

    const revenue = accounts
      .filter(a => a.accountType === 'REVENUE')
      .map(a => ({ code: a.code, name: a.name, amount: calcPeriodBalance(a) }));

    const expenses = accounts
      .filter(a => a.accountType === 'EXPENSE')
      .map(a => ({ code: a.code, name: a.name, amount: calcPeriodBalance(a) }));

    const totalRevenue = revenue.reduce((s, a) => s + a.amount, 0);
    const totalExpense = expenses.reduce((s, a) => s + a.amount, 0);

    // Separate COGS and operating expenses
    // COGS = accounts starting with 51xx
    const cogsAccounts = expenses.filter(e => e.code.startsWith('51'));
    const opexAccounts = expenses.filter(e => !e.code.startsWith('51'));
    const totalCOGS = cogsAccounts.reduce((s, e) => s + e.amount, 0);
    const totalOpex = opexAccounts.reduce((s, e) => s + e.amount, 0);
    const grossProfit = totalRevenue - totalCOGS;
    const netIncome = grossProfit - totalOpex;
    const ebitda = netIncome + expenses.filter(e => e.name.toLowerCase().includes('penyusutan') || e.name.toLowerCase().includes('depresiasi')).reduce((s, e) => s + e.amount, 0);

    successResponse(res, {
      period: { start: start.toISOString(), end: end.toISOString() },
      revenueItems: revenue.filter(a => a.amount !== 0),
      cogsItems: cogsAccounts.filter(e => e.amount !== 0),
      opexItems: opexAccounts.filter(e => e.amount !== 0),
      totalRevenue,
      totalCOGS,
      grossProfit,
      totalOpex,
      operatingIncome: netIncome,
      ebitda,
      totalExpense,
      netIncome,
    });
  } catch (error) {
    console.error(error);
    errorResponse(res, 'Gagal membuat laporan laba rugi', 500);
  }
};

// =========================================================
// CASH FLOW STATEMENT (PSAK 2) — Indirect Method
// =========================================================

export const getCashFlow = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const { startDate, endDate } = req.query;
    const start = startDate ? new Date(String(startDate)) : new Date(new Date().getFullYear(), 0, 1);
    const end = endDate ? new Date(String(endDate)) : new Date();

    // Simplified: derive from journal entries with type classification
    const journals = await prisma.journalEntry.findMany({
      where: {
        companyId,
        isPosted: true,
        transactionDate: { gte: start, lte: end },
      },
      include: {
        JournalEntryLine: {
          include: { chartOfAccount: { select: { code: true, name: true, accountType: true } } },
        },
      },
    });

    // Classify cash movements
    let operatingInflow = 0, operatingOutflow = 0;
    let investingInflow = 0, investingOutflow = 0;
    let financingInflow = 0, financingOutflow = 0;

    for (const je of journals) {
      for (const line of je.JournalEntryLine) {
        const code = line.chartOfAccount.code;
        const debit = line.debitAmount;
        const credit = line.creditAmount;
        const net = debit - credit;

        // Cash accounts (1110-1119)
        if (code.startsWith('111')) {
          if (net > 0) {
            // Cash increased (inflow)
            if (je.type === 'SALE' || je.type === 'RECEIPT') operatingInflow += net;
            else if (je.type === 'TRANSFER') investingInflow += net;
            else financingInflow += net;
          } else if (net < 0) {
            // Cash decreased (outflow)
            const outflow = Math.abs(net);
            if (je.type === 'PURCHASE' || je.type === 'PAYMENT') operatingOutflow += outflow;
            else if (je.type === 'TRANSFER') investingOutflow += outflow;
            else financingOutflow += outflow;
          }
        }
      }
    }

    // Also calculate from invoices/payments for more accurate data
    const paidInvoices = await prisma.payment.aggregate({
      where: {
        invoice: { companyId },
        paymentDate: { gte: start, lte: end },
      },
      _sum: { amount: true },
    });

    const totalOperating = operatingInflow - operatingOutflow;
    const totalInvesting = investingInflow - investingOutflow;
    const totalFinancing = financingInflow - financingOutflow;
    const netCashFlow = totalOperating + totalInvesting + totalFinancing;

    successResponse(res, {
      period: { start: start.toISOString(), end: end.toISOString() },
      operating: {
        inflow: operatingInflow,
        outflow: operatingOutflow,
        net: totalOperating,
        items: [
          { label: 'Penerimaan dari pelanggan', amount: paidInvoices._sum.amount || 0 },
          { label: 'Pembayaran kepada pemasok', amount: -operatingOutflow },
        ],
      },
      investing: {
        inflow: investingInflow,
        outflow: investingOutflow,
        net: totalInvesting,
        items: [],
      },
      financing: {
        inflow: financingInflow,
        outflow: financingOutflow,
        net: totalFinancing,
        items: [],
      },
      netCashFlow,
    });
  } catch (error) {
    console.error(error);
    errorResponse(res, 'Gagal membuat laporan arus kas', 500);
  }
};

// =========================================================
// INVOICES
// =========================================================

export const listInvoices = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const { page = '1', limit = '20', status, search } = req.query;
    const skip = (parseInt(String(page)) - 1) * parseInt(String(limit));

    const where: Record<string, unknown> = { companyId };
    if (status) where.status = String(status);
    if (search) {
      where.OR = [
        { invoiceNo: { contains: String(search), mode: 'insensitive' } },
        { customer: { name: { contains: String(search), mode: 'insensitive' } } },
      ];
    }

    const [total, invoices] = await Promise.all([
      prisma.invoice.count({ where }),
      prisma.invoice.findMany({
        where,
        include: {
          customer: { select: { id: true, name: true, code: true } },
          Payment: { orderBy: { paymentDate: 'desc' } },
        },
        orderBy: { invoiceDate: 'desc' },
        skip,
        take: parseInt(String(limit)),
      }),
    ]);

    successResponse(res, { data: invoices, meta: { total, page: parseInt(String(page)), limit: parseInt(String(limit)) } });
  } catch (error) {
    console.error(error);
    errorResponse(res, 'Gagal mengambil data invoice', 500);
  }
};

export const createInvoice = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const { customerId, soId, invoiceDate, dueDate, subtotal, taxAmount, notes } = req.body;

    if (!customerId || !dueDate || !subtotal) {
      errorResponse(res, 'Pelanggan, jatuh tempo, dan subtotal wajib diisi', 400);
      return;
    }

    const count = await prisma.invoice.count({ where: { companyId } });
    const invoiceNo = `INV/${new Date().getFullYear()}/${String(count + 1).padStart(6, '0')}`;
    const tax = parseFloat(taxAmount) || 0;
    const sub = parseFloat(subtotal);
    const total = sub + tax;
    const invDate = invoiceDate ? new Date(invoiceDate) : new Date();
    const userId = req.user!.userId;

    const invoice = await prisma.$transaction(async (tx) => {
      const created = await tx.invoice.create({
        data: {
          companyId,
          customerId,
          soId: soId || null,
          invoiceNo,
          invoiceDate: invDate,
          dueDate: new Date(dueDate),
          subtotal: sub,
          taxAmount: tax,
          totalAmount: total,
          status: 'ISSUED',
          notes,
        },
        include: { customer: { select: { name: true, code: true } } },
      });

      // Jurnal penjualan: Dr Piutang Usaha, Cr Penjualan, Cr Utang PPN Keluaran (PSAK 23)
      const [piutang, penjualan, ppnKeluaran] = await Promise.all([
        getAccountId(tx, companyId, ACC.PIUTANG),
        getAccountId(tx, companyId, ACC.PENJUALAN),
        getAccountId(tx, companyId, ACC.PPN_KELUARAN),
      ]);
      const lines = [
        { coaId: piutang, debitAmount: total, description: `Piutang ${invoiceNo}` },
        { coaId: penjualan, creditAmount: sub, description: 'Penjualan barang' },
      ];
      if (tax > 0) lines.push({ coaId: ppnKeluaran, creditAmount: tax, description: 'PPN Keluaran' });

      await postJournalSvc(tx, {
        companyId,
        createdById: userId,
        type: 'SALE',
        transactionDate: invDate,
        description: `Penjualan ${invoiceNo}`,
        referenceType: 'INVOICE',
        referenceId: created.id,
        lines,
      });

      return created;
    });

    successResponse(res, invoice, `Invoice ${invoiceNo} berhasil diterbitkan & dijurnal`);
  } catch (error) {
    console.error(error);
    errorResponse(res, error instanceof Error ? error.message : 'Gagal membuat invoice', 500);
  }
};

// =========================================================
// PERIODE AKUNTANSI (TUTUP BUKU)
// =========================================================

export const listPeriods = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const periods = await prisma.accountingPeriod.findMany({
      where: { companyId },
      orderBy: [{ year: 'desc' }, { month: 'desc' }],
      include: { closedBy: { select: { id: true, fullName: true } } },
    });
    successResponse(res, periods, 'Daftar periode akuntansi');
  } catch (error) {
    console.error(error);
    errorResponse(res, 'Gagal mengambil periode', 500);
  }
};

// POST /api/finance/periods/close  body: { year, month, notes }
export const closePeriod = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const userId = req.user!.userId;
    const { year, month, notes } = req.body;
    if (!year || !month) { errorResponse(res, 'year dan month wajib diisi', 400); return; }

    const period = await prisma.accountingPeriod.upsert({
      where: { companyId_year_month: { companyId, year: Number(year), month: Number(month) } },
      create: {
        companyId, year: Number(year), month: Number(month),
        status: 'CLOSED', closedAt: new Date(), closedById: userId, notes,
      },
      update: { status: 'CLOSED', closedAt: new Date(), closedById: userId, notes },
    });
    successResponse(res, period, `Periode ${String(month).padStart(2, '0')}/${year} ditutup`);
  } catch (error) {
    console.error(error);
    errorResponse(res, 'Gagal menutup periode', 500);
  }
};

// POST /api/finance/periods/:id/reopen
export const reopenPeriod = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    const period = await prisma.accountingPeriod.update({
      where: { id },
      data: { status: 'OPEN', closedAt: null, closedById: null },
    });
    successResponse(res, period, `Periode ${String(period.month).padStart(2, '0')}/${period.year} dibuka kembali`);
  } catch (error) {
    console.error(error);
    errorResponse(res, 'Gagal membuka periode', 500);
  }
};

// =========================================================
// PEMBATALAN FAKTUR
// =========================================================

/**
 * POST /api/finance/invoices/:invoiceId/cancel
 * Hanya untuk faktur di periode yang MASIH TERBUKA dan belum ada pembayaran.
 * Membatalkan faktur + jurnal pembalik penjualan.
 */
export const cancelInvoice = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const invoiceId = String(req.params.invoiceId);
    const companyId = req.user!.companyId;
    const userId = req.user!.userId;
    const { reason } = req.body;

    const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId } });
    if (!invoice) { errorResponse(res, 'Invoice tidak ditemukan', 404); return; }
    if (invoice.status === 'CANCELLED') { errorResponse(res, 'Invoice sudah dibatalkan', 400); return; }
    if (invoice.paidAmount > 0) {
      errorResponse(res, 'Faktur sudah ada pembayaran — gunakan credit note, bukan pembatalan', 400);
      return;
    }

    const result = await prisma.$transaction(async (tx) => {
      // Tolak bila periode faktur sudah ditutup → arahkan ke credit note.
      await assertPeriodOpen(tx, companyId, invoice.invoiceDate);

      // Jurnal pembalik: Dr Penjualan, Dr PPN Keluaran, Cr Piutang
      const [piutang, penjualan, ppnKeluaran] = await Promise.all([
        getAccountId(tx, companyId, ACC.PIUTANG),
        getAccountId(tx, companyId, ACC.PENJUALAN),
        getAccountId(tx, companyId, ACC.PPN_KELUARAN),
      ]);
      const lines = [
        { coaId: penjualan, debitAmount: invoice.subtotal, description: 'Pembatalan penjualan' },
        { coaId: piutang, creditAmount: invoice.totalAmount, description: `Pembatalan ${invoice.invoiceNo}` },
      ];
      if (invoice.taxAmount > 0) {
        lines.splice(1, 0, { coaId: ppnKeluaran, debitAmount: invoice.taxAmount, description: 'Pembalikan PPN' });
      }
      await postJournalSvc(tx, {
        companyId, createdById: userId, type: 'ADJUSTMENT',
        transactionDate: new Date(),
        description: `Pembatalan faktur ${invoice.invoiceNo}${reason ? ': ' + reason : ''}`,
        referenceType: 'INVOICE_CANCEL', referenceId: invoice.id,
        lines,
      });

      return tx.invoice.update({
        where: { id: invoiceId },
        data: { status: 'CANCELLED', notes: `${invoice.notes ?? ''}\n[DIBATALKAN] ${reason ?? ''}`.trim() },
      });
    });

    successResponse(res, result, `Faktur ${invoice.invoiceNo} dibatalkan & dijurnal balik`);
  } catch (error) {
    console.error(error);
    errorResponse(res, error instanceof Error ? error.message : 'Gagal membatalkan faktur', 500);
  }
};

/**
 * POST /api/finance/invoices/:invoiceId/credit-note
 * Untuk faktur di periode yang SUDAH ditutup (atau sudah dibayar sebagian).
 * Menerbitkan nota kredit + jurnal pembalik pada TANGGAL/PERIODE BERJALAN
 * (tidak menyentuh periode terkunci). body: { amount?, reason }
 */
export const createCreditNote = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const invoiceId = String(req.params.invoiceId);
    const companyId = req.user!.companyId;
    const userId = req.user!.userId;
    const { amount, reason } = req.body;

    const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId } });
    if (!invoice) { errorResponse(res, 'Invoice tidak ditemukan', 404); return; }
    if (invoice.status === 'CANCELLED') { errorResponse(res, 'Invoice sudah dibatalkan', 400); return; }

    const outstanding = invoice.totalAmount - invoice.paidAmount;
    const cnTotal = amount != null ? parseFloat(amount) : outstanding;
    if (cnTotal <= 0 || cnTotal > invoice.totalAmount) {
      errorResponse(res, 'Nilai nota kredit tidak valid', 400);
      return;
    }
    // Pisahkan komponen pajak secara proporsional.
    const taxRatio = invoice.totalAmount > 0 ? invoice.taxAmount / invoice.totalAmount : 0;
    const cnTax = cnTotal * taxRatio;
    const cnSub = cnTotal - cnTax;
    const today = new Date(); // periode BERJALAN, bukan periode faktur

    const result = await prisma.$transaction(async (tx) => {
      // Jurnal pembalik di periode berjalan: Dr Retur Penjualan, Dr PPN Keluaran, Cr Piutang
      const [piutang, retur, ppnKeluaran] = await Promise.all([
        getAccountId(tx, companyId, ACC.PIUTANG),
        getAccountId(tx, companyId, ACC.RETUR_PENJUALAN),
        getAccountId(tx, companyId, ACC.PPN_KELUARAN),
      ]);
      const lines = [
        { coaId: retur, debitAmount: cnSub, description: 'Retur & potongan penjualan' },
        { coaId: piutang, creditAmount: cnTotal, description: `Nota kredit atas ${invoice.invoiceNo}` },
      ];
      if (cnTax > 0) lines.splice(1, 0, { coaId: ppnKeluaran, debitAmount: cnTax, description: 'Pembalikan PPN' });

      await postJournalSvc(tx, {
        companyId, createdById: userId, type: 'ADJUSTMENT',
        transactionDate: today,
        description: `Nota kredit faktur ${invoice.invoiceNo}${reason ? ': ' + reason : ''}`,
        referenceType: 'CREDIT_NOTE', referenceId: invoice.id,
        lines,
      });

      // Kurangi outstanding faktur; jika lunas penuh tandai PAID/CANCELLED sesuai sisa.
      const newPaidEffective = invoice.paidAmount + cnTotal;
      const remaining = invoice.totalAmount - newPaidEffective;
      const newStatus = remaining <= 0.01 ? 'PAID' : invoice.status;
      return tx.invoice.update({
        where: { id: invoiceId },
        data: {
          paidAmount: newPaidEffective,
          status: newStatus as any,
          notes: `${invoice.notes ?? ''}\n[NOTA KREDIT ${cnTotal}] ${reason ?? ''}`.trim(),
        },
      });
    });

    successResponse(res, result, `Nota kredit Rp ${cnTotal.toLocaleString('id-ID')} diterbitkan di periode berjalan`);
  } catch (error) {
    console.error(error);
    errorResponse(res, error instanceof Error ? error.message : 'Gagal membuat nota kredit', 500);
  }
};

export const recordPayment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const invoiceId = String(req.params.invoiceId);
    const { amount, type, referenceNo, paymentDate, notes } = req.body;

    const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId } });
    if (!invoice) { errorResponse(res, 'Invoice tidak ditemukan', 404); return; }

    const payAmount = parseFloat(amount);
    const newPaid = invoice.paidAmount + payAmount;
    const remaining = invoice.totalAmount - newPaid;
    const payDate = paymentDate ? new Date(paymentDate) : new Date();
    const companyId = req.user!.companyId;
    const userId = req.user!.userId;

    let newStatus: string = invoice.status;
    if (remaining <= 0) newStatus = 'PAID';
    else if (newPaid > 0) newStatus = 'PARTIAL_PAID';

    const payment = await prisma.$transaction(async (tx) => {
      const pay = await tx.payment.create({
        data: {
          invoiceId,
          amount: payAmount,
          type: type || 'TRANSFER',
          referenceNo: referenceNo || null,
          paymentDate: payDate,
          notes,
        },
      });
      await tx.invoice.update({
        where: { id: invoiceId },
        data: { paidAmount: newPaid, status: newStatus as any },
      });

      // Jurnal penerimaan kas: Dr Kas/Bank, Cr Piutang Usaha (CASH → Kas, lainnya → Bank)
      const cashCode = (type === 'CASH') ? ['1101', ...ACC.KAS_BANK] : ACC.KAS_BANK;
      const [kas, piutang] = await Promise.all([
        getAccountId(tx, companyId, cashCode),
        getAccountId(tx, companyId, ACC.PIUTANG),
      ]);
      await postJournalSvc(tx, {
        companyId, createdById: userId, type: 'RECEIPT', transactionDate: payDate,
        description: `Penerimaan pembayaran ${invoice.invoiceNo}`,
        referenceType: 'PAYMENT', referenceId: pay.id,
        lines: [
          { coaId: kas, debitAmount: payAmount, description: 'Penerimaan kas/bank' },
          { coaId: piutang, creditAmount: payAmount, description: 'Pelunasan piutang' },
        ],
      });
      return pay;
    });

    successResponse(res, payment, `Pembayaran Rp ${payAmount.toLocaleString('id-ID')} berhasil dicatat & dijurnal`);
  } catch (error) {
    console.error(error);
    errorResponse(res, 'Gagal mencatat pembayaran', 500);
  }
};

// =========================================================
// AR AGING REPORT (PSAK 1 — Piutang)
// =========================================================

export const getARAgingReport = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const today = new Date();

    const invoices = await prisma.invoice.findMany({
      where: {
        companyId,
        status: { in: ['ISSUED', 'PARTIAL_PAID', 'OVERDUE'] },
      },
      include: { customer: { select: { id: true, name: true, code: true } } },
      orderBy: { dueDate: 'asc' },
    });

    const rows = invoices.map(inv => {
      const outstanding = inv.totalAmount - inv.paidAmount;
      const daysOverdue = Math.max(0, Math.floor((today.getTime() - inv.dueDate.getTime()) / (1000 * 60 * 60 * 24)));
      let bucket = 'CURRENT';
      if (daysOverdue > 90) bucket = '91+';
      else if (daysOverdue > 60) bucket = '61-90';
      else if (daysOverdue > 30) bucket = '31-60';
      else if (daysOverdue > 0) bucket = '1-30';

      return {
        invoiceNo: inv.invoiceNo,
        customer: inv.customer,
        invoiceDate: inv.invoiceDate,
        dueDate: inv.dueDate,
        totalAmount: inv.totalAmount,
        paidAmount: inv.paidAmount,
        outstanding,
        daysOverdue,
        bucket,
      };
    });

    const summary = {
      CURRENT: rows.filter(r => r.bucket === 'CURRENT').reduce((s, r) => s + r.outstanding, 0),
      '1-30': rows.filter(r => r.bucket === '1-30').reduce((s, r) => s + r.outstanding, 0),
      '31-60': rows.filter(r => r.bucket === '31-60').reduce((s, r) => s + r.outstanding, 0),
      '61-90': rows.filter(r => r.bucket === '61-90').reduce((s, r) => s + r.outstanding, 0),
      '91+': rows.filter(r => r.bucket === '91+').reduce((s, r) => s + r.outstanding, 0),
      total: rows.reduce((s, r) => s + r.outstanding, 0),
    };

    successResponse(res, { rows, summary });
  } catch (error) {
    console.error(error);
    errorResponse(res, 'Gagal membuat laporan AR aging', 500);
  }
};

// =========================================================
// FIXED ASSETS (PSAK 16)
// =========================================================

export const listAssets = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const { status, category } = req.query;

    const where: Record<string, unknown> = { companyId };
    if (status) where.status = String(status);
    if (category) where.category = String(category);

    const assets = await prisma.asset.findMany({
      where,
      include: { MaintenanceSchedule: { orderBy: { scheduledDate: 'desc' }, take: 1 } },
      orderBy: { assetNo: 'asc' },
    });

    const totalValue = assets.reduce((s, a) => s + (a.currentValue || 0), 0);
    const totalPurchase = assets.reduce((s, a) => s + (a.purchasePrice || 0), 0);
    const totalDepreciation = totalPurchase - totalValue;

    successResponse(res, { data: assets, summary: { totalValue, totalPurchase, totalDepreciation, count: assets.length } });
  } catch (error) {
    console.error(error);
    errorResponse(res, 'Gagal mengambil aset tetap', 500);
  }
};

export const createAsset = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const {
      name, category, brand, model, serialNo,
      purchaseDate, purchasePrice, currentValue,
      location, warehouseId, notes,
    } = req.body;

    if (!name || !category) {
      errorResponse(res, 'Nama dan kategori aset wajib diisi', 400);
      return;
    }

    const count = await prisma.asset.count({ where: { companyId } });
    const assetNo = `AST/${new Date().getFullYear()}/${String(count + 1).padStart(4, '0')}`;

    const asset = await prisma.asset.create({
      data: {
        companyId,
        assetNo,
        name,
        category,
        brand,
        model,
        serialNo,
        purchaseDate: purchaseDate ? new Date(purchaseDate) : null,
        purchasePrice: purchasePrice ? parseFloat(purchasePrice) : null,
        currentValue: currentValue ? parseFloat(currentValue) : (purchasePrice ? parseFloat(purchasePrice) : null),
        location,
        warehouseId: warehouseId || null,
        notes,
      },
    });

    successResponse(res, asset, `Aset ${assetNo} berhasil ditambahkan`);
  } catch (error) {
    console.error(error);
    errorResponse(res, 'Gagal menambahkan aset', 500);
  }
};

export const updateAsset = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    const { name, location, status, currentValue, notes } = req.body;

    const asset = await prisma.asset.update({
      where: { id },
      data: { name, location, status, currentValue: currentValue ? parseFloat(currentValue) : undefined, notes },
    });

    successResponse(res, asset, 'Aset berhasil diperbarui');
  } catch (error) {
    console.error(error);
    errorResponse(res, 'Gagal memperbarui aset', 500);
  }
};

// =========================================================
// FINANCIAL SUMMARY (Dashboard Keuangan)
// =========================================================

export const getFinancialSummary = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const startOfYear = new Date(today.getFullYear(), 0, 1);

    const [
      totalInvoices,
      overdueInvoices,
      paidThisMonth,
      totalAssets,
      totalJournals,
      pendingJournals,
    ] = await Promise.all([
      prisma.invoice.aggregate({
        where: { companyId, status: { in: ['ISSUED', 'PARTIAL_PAID'] } },
        _sum: { totalAmount: true, paidAmount: true },
        _count: true,
      }),
      prisma.invoice.aggregate({
        where: { companyId, status: 'OVERDUE' },
        _sum: { totalAmount: true },
        _count: true,
      }),
      prisma.payment.aggregate({
        where: { invoice: { companyId }, paymentDate: { gte: startOfMonth } },
        _sum: { amount: true },
        _count: true,
      }),
      prisma.asset.aggregate({
        where: { companyId, status: 'ACTIVE' },
        _sum: { currentValue: true },
        _count: true,
      }),
      prisma.journalEntry.count({ where: { companyId } }),
      prisma.journalEntry.count({ where: { companyId, isPosted: false } }),
    ]);

    // Revenue & expense this year
    const revenueAccounts = await prisma.chartOfAccount.findMany({
      where: { companyId, accountType: 'REVENUE', isActive: true },
      include: {
        JournalEntryLine: {
          where: { journalEntry: { isPosted: true, transactionDate: { gte: startOfYear } } },
        },
      },
    });
    const expenseAccounts = await prisma.chartOfAccount.findMany({
      where: { companyId, accountType: 'EXPENSE', isActive: true },
      include: {
        JournalEntryLine: {
          where: { journalEntry: { isPosted: true, transactionDate: { gte: startOfYear } } },
        },
      },
    });

    const totalRevenue = revenueAccounts.reduce((s, a) => {
      const cr = a.JournalEntryLine.reduce((ls, l) => ls + l.creditAmount, 0);
      const dr = a.JournalEntryLine.reduce((ls, l) => ls + l.debitAmount, 0);
      return s + (a.normalBalance === 'CREDIT' ? cr - dr : dr - cr);
    }, 0);

    const totalExpense = expenseAccounts.reduce((s, a) => {
      const dr = a.JournalEntryLine.reduce((ls, l) => ls + l.debitAmount, 0);
      const cr = a.JournalEntryLine.reduce((ls, l) => ls + l.creditAmount, 0);
      return s + (a.normalBalance === 'DEBIT' ? dr - cr : cr - dr);
    }, 0);

    successResponse(res, {
      receivables: {
        outstanding: (totalInvoices._sum.totalAmount || 0) - (totalInvoices._sum.paidAmount || 0),
        count: totalInvoices._count,
        overdue: overdueInvoices._sum.totalAmount || 0,
        overdueCount: overdueInvoices._count,
      },
      cashFlow: {
        collectedThisMonth: paidThisMonth._sum.amount || 0,
        transactionCount: paidThisMonth._count,
      },
      fixedAssets: {
        totalValue: totalAssets._sum.currentValue || 0,
        count: totalAssets._count,
      },
      journal: {
        total: totalJournals,
        pending: pendingJournals,
      },
      profitLoss: {
        revenue: totalRevenue,
        expense: totalExpense,
        netIncome: totalRevenue - totalExpense,
        margin: totalRevenue > 0 ? ((totalRevenue - totalExpense) / totalRevenue) * 100 : 0,
      },
    });
  } catch (error) {
    console.error(error);
    errorResponse(res, 'Gagal mengambil ringkasan keuangan', 500);
  }
};
