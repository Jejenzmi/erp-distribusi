import { Response } from 'express';
import prisma from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { successResponse, errorResponse, generateCode } from '../utils/helpers';
import bcrypt from 'bcryptjs';

// ========================= CRM / LEADS =========================
export const listLeads = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const rows = await prisma.lead.findMany({ where: { companyId: req.user!.companyId }, orderBy: { createdAt: 'desc' } });
    successResponse(res, rows);
  } catch { errorResponse(res, 'Gagal mengambil leads', 500); }
};
export const createLead = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, companyName, contactPerson, phone, email, source, estimatedValue, notes, status } = req.body;
    if (!name) { errorResponse(res, 'Nama lead wajib', 400); return; }
    const row = await prisma.lead.create({ data: { companyId: req.user!.companyId, name, companyName, contactPerson, phone, email, source, status: status || 'NEW', estimatedValue: estimatedValue != null ? Number(estimatedValue) : null, notes, createdById: req.user!.userId } });
    successResponse(res, row, 'Lead dibuat', 201);
  } catch (e) { errorResponse(res, e instanceof Error ? e.message : 'Gagal membuat lead', 500); }
};
export const updateLead = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status, notes, estimatedValue, assignedTo } = req.body;
    const row = await prisma.lead.update({ where: { id: String(req.params.id) }, data: { ...(status && { status }), ...(notes !== undefined && { notes }), ...(estimatedValue !== undefined && { estimatedValue: Number(estimatedValue) }), ...(assignedTo !== undefined && { assignedTo }) } });
    successResponse(res, row, 'Lead diperbarui');
  } catch { errorResponse(res, 'Gagal memperbarui lead', 500); }
};
export const convertLead = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const lead = await prisma.lead.findUnique({ where: { id: String(req.params.id) } });
    if (!lead) { errorResponse(res, 'Lead tidak ditemukan', 404); return; }
    if (lead.customerId) { errorResponse(res, 'Lead sudah dikonversi', 400); return; }
    const customer = await prisma.customer.create({
      data: { code: generateCode('CUST'), name: lead.companyName || lead.name, contactPerson: lead.contactPerson, phone: lead.phone, email: lead.email, type: 'RETAIL' },
    });
    const updated = await prisma.lead.update({ where: { id: lead.id }, data: { status: 'WON', customerId: customer.id } });
    successResponse(res, { lead: updated, customer }, `Lead dikonversi menjadi pelanggan ${customer.code}`);
  } catch (e) { errorResponse(res, e instanceof Error ? e.message : 'Gagal konversi lead', 500); }
};

// ========================= LOYALTY =========================
export const listLoyaltyPrograms = async (_req: AuthRequest, res: Response): Promise<void> => {
  try { successResponse(res, await prisma.loyaltyProgram.findMany({ include: { _count: { select: { LoyaltyAccount: true } } }, orderBy: { validFrom: 'desc' } })); }
  catch { errorResponse(res, 'Gagal mengambil program loyalty', 500); }
};
export const createLoyaltyProgram = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, pointPerAmount, validFrom, validTo } = req.body;
    if (!name || !pointPerAmount) { errorResponse(res, 'Nama & poin per nominal wajib', 400); return; }
    const row = await prisma.loyaltyProgram.create({ data: { name, pointPerAmount: Number(pointPerAmount), validFrom: validFrom ? new Date(validFrom) : new Date(), validTo: validTo ? new Date(validTo) : null } });
    successResponse(res, row, 'Program loyalty dibuat', 201);
  } catch (e) { errorResponse(res, e instanceof Error ? e.message : 'Gagal membuat program', 500); }
};
export const listLoyaltyAccounts = async (_req: AuthRequest, res: Response): Promise<void> => {
  try { successResponse(res, await prisma.loyaltyAccount.findMany({ include: { customer: { select: { code: true, name: true } }, loyaltyProgram: { select: { name: true } } }, orderBy: { totalPoints: 'desc' } })); }
  catch { errorResponse(res, 'Gagal mengambil akun loyalty', 500); }
};
export const createLoyaltyAccount = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { customerId, programId } = req.body;
    if (!customerId || !programId) { errorResponse(res, 'customerId & programId wajib', 400); return; }
    const row = await prisma.loyaltyAccount.create({ data: { customerId, programId } });
    successResponse(res, row, 'Akun loyalty dibuat', 201);
  } catch (e) { errorResponse(res, e instanceof Error ? e.message : 'Gagal membuat akun', 500); }
};
export const adjustLoyaltyPoints = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { type, points } = req.body; // type: 'EARN' | 'REDEEM'
    const acc = await prisma.loyaltyAccount.findUnique({ where: { id: String(req.params.id) } });
    if (!acc) { errorResponse(res, 'Akun tidak ditemukan', 404); return; }
    const p = Number(points) || 0;
    const data = type === 'REDEEM'
      ? { usedPoints: acc.usedPoints + p }
      : { totalPoints: acc.totalPoints + p };
    if (type === 'REDEEM' && acc.totalPoints - acc.usedPoints < p) { errorResponse(res, 'Poin tidak cukup', 400); return; }
    const updated = await prisma.loyaltyAccount.update({ where: { id: acc.id }, data });
    successResponse(res, updated, type === 'REDEEM' ? `${p} poin ditukar` : `${p} poin ditambahkan`);
  } catch (e) { errorResponse(res, e instanceof Error ? e.message : 'Gagal menyesuaikan poin', 500); }
};

// ========================= PEMELIHARAAN ARMADA =========================
export const listMaintenance = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const rows = await prisma.maintenanceSchedule.findMany({ include: { vehicle: { select: { plateNumber: true, type: true } } }, orderBy: { scheduledDate: 'desc' }, take: 200 });
    successResponse(res, rows);
  } catch { errorResponse(res, 'Gagal mengambil jadwal pemeliharaan', 500); }
};
export const createMaintenance = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { vehicleId, assetId, type, scheduledDate, description, estimatedCost, nextDueDate } = req.body;
    if (!description || !scheduledDate) { errorResponse(res, 'Deskripsi & tanggal wajib', 400); return; }
    const row = await prisma.maintenanceSchedule.create({
      data: { vehicleId: vehicleId || null, assetId: assetId || null, type: type || 'PREVENTIVE', scheduledDate: new Date(scheduledDate), description, estimatedCost: estimatedCost != null ? Number(estimatedCost) : null, nextDueDate: nextDueDate ? new Date(nextDueDate) : null, status: 'SCHEDULED' },
    });
    successResponse(res, row, 'Jadwal pemeliharaan dibuat', 201);
  } catch (e) { errorResponse(res, e instanceof Error ? e.message : 'Gagal membuat jadwal', 500); }
};
export const completeMaintenance = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { actualCost, performedBy, notes } = req.body;
    const row = await prisma.maintenanceSchedule.update({
      where: { id: String(req.params.id) },
      data: { status: 'COMPLETED', completedDate: new Date(), actualCost: actualCost != null ? Number(actualCost) : null, performedBy, notes },
    });
    successResponse(res, row, 'Pemeliharaan selesai');
  } catch { errorResponse(res, 'Gagal menyelesaikan pemeliharaan', 500); }
};

// ========================= PORTAL PELANGGAN/SUPPLIER =========================
export const listPortalUsers = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const [cust, supp] = await Promise.all([
      prisma.customerPortalUser.findMany({ include: { customer: { select: { code: true, name: true } }, user: { select: { username: true, email: true, status: true } } } }),
      prisma.supplierPortalUser.findMany({ include: { vendor: { select: { code: true, name: true } }, user: { select: { username: true, email: true, status: true } } } }),
    ]);
    successResponse(res, { customers: cust, suppliers: supp });
  } catch { errorResponse(res, 'Gagal mengambil akun portal', 500); }
};
export const createPortalUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { kind, partnerId, username, password } = req.body; // kind: 'CUSTOMER'|'SUPPLIER'
    if (!kind || !partnerId || !username) { errorResponse(res, 'kind, partnerId, username wajib', 400); return; }
    const role = await prisma.role.findFirst({ where: { name: { in: ['Viewer', 'Sales'] } }, select: { id: true } });
    if (!role) { errorResponse(res, 'Role portal tidak tersedia', 400); return; }
    const passwordHash = await bcrypt.hash(password || 'portal123', 10);
    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { companyId: req.user!.companyId, roleId: role.id, username, email: `${username}@portal.zen`, passwordHash, fullName: username, userType: kind === 'SUPPLIER' ? 'VENDOR' : 'CUSTOMER', status: 'ACTIVE' },
      });
      if (kind === 'SUPPLIER') return tx.supplierPortalUser.create({ data: { vendorId: partnerId, userId: user.id } });
      return tx.customerPortalUser.create({ data: { customerId: partnerId, userId: user.id } });
    });
    successResponse(res, result, `Akun portal ${username} dibuat (password default: ${password || 'portal123'})`, 201);
  } catch (e) { errorResponse(res, e instanceof Error ? e.message : 'Gagal membuat akun portal', 500); }
};
// Ringkasan untuk satu pelanggan (data yang akan dilihat di portal)
export const getCustomerPortalSummary = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const customerId = String(req.params.customerId);
    const [orders, invoices] = await Promise.all([
      prisma.salesOrder.findMany({ where: { customerId }, select: { soNo: true, orderDate: true, status: true, totalAmount: true }, orderBy: { orderDate: 'desc' }, take: 20 }),
      prisma.invoice.findMany({ where: { customerId }, select: { invoiceNo: true, invoiceDate: true, status: true, totalAmount: true, paidAmount: true }, orderBy: { invoiceDate: 'desc' }, take: 20 }),
    ]);
    const outstanding = invoices.reduce((s, i) => s + (i.totalAmount - i.paidAmount), 0);
    successResponse(res, { orders, invoices, outstanding });
  } catch { errorResponse(res, 'Gagal mengambil ringkasan portal', 500); }
};

// ========================= REKONSILIASI BANK =========================
async function bookBalance(companyId: string, accountCode: string): Promise<{ coaId: string | null; balance: number }> {
  const coa = await prisma.chartOfAccount.findUnique({ where: { companyId_code: { companyId, code: accountCode } }, select: { id: true } });
  if (!coa) return { coaId: null, balance: 0 };
  const lines = await prisma.journalEntryLine.findMany({ where: { coaId: coa.id, journalEntry: { isPosted: true } }, select: { debitAmount: true, creditAmount: true } });
  return { coaId: coa.id, balance: lines.reduce((s, l) => s + l.debitAmount - l.creditAmount, 0) };
}
export const getBankBook = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const accounts = await prisma.chartOfAccount.findMany({ where: { companyId, code: { in: ['1101', '1102', '1103', '1104', '1112'] } }, select: { code: true, name: true } });
    const rows = [];
    for (const a of accounts) { const bb = await bookBalance(companyId, a.code); rows.push({ code: a.code, name: a.name, balance: bb.balance }); }
    successResponse(res, rows);
  } catch { errorResponse(res, 'Gagal mengambil saldo bank/kas', 500); }
};
export const listBankRecon = async (req: AuthRequest, res: Response): Promise<void> => {
  try { successResponse(res, await prisma.bankReconciliation.findMany({ where: { companyId: req.user!.companyId }, orderBy: { statementDate: 'desc' } })); }
  catch { errorResponse(res, 'Gagal mengambil rekonsiliasi', 500); }
};
export const createBankRecon = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const { accountCode, statementDate, statementBalance, notes } = req.body;
    if (!accountCode || !statementDate || statementBalance == null) { errorResponse(res, 'Akun, tanggal, saldo rekening wajib', 400); return; }
    const bb = await bookBalance(companyId, accountCode);
    const stmt = Number(statementBalance);
    const diff = stmt - bb.balance;
    const row = await prisma.bankReconciliation.create({
      data: { companyId, accountCode, statementDate: new Date(statementDate), statementBalance: stmt, bookBalance: bb.balance, difference: diff, status: Math.abs(diff) < 1 ? 'RECONCILED' : 'DRAFT', notes, createdById: req.user!.userId },
    });
    successResponse(res, row, Math.abs(diff) < 1 ? 'Rekonsiliasi cocok ✓' : `Selisih Rp ${diff.toLocaleString('id-ID')}`, 201);
  } catch (e) { errorResponse(res, e instanceof Error ? e.message : 'Gagal membuat rekonsiliasi', 500); }
};

// ========================= AUDIT LOG VIEWER =========================
export const listAudit = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page = '1', limit = '50', module } = req.query;
    const skip = (parseInt(String(page)) - 1) * parseInt(String(limit));
    const where: Record<string, unknown> = {};
    if (module) where.module = String(module);
    const [total, rows] = await Promise.all([
      prisma.auditLog.count({ where }),
      prisma.auditLog.findMany({ where, include: { user: { select: { username: true, fullName: true } } }, orderBy: { createdAt: 'desc' }, skip, take: parseInt(String(limit)) }),
    ]);
    successResponse(res, { data: rows, meta: { total, page: parseInt(String(page)), limit: parseInt(String(limit)) } });
  } catch { errorResponse(res, 'Gagal mengambil audit log', 500); }
};

// ========================= DASHBOARD BI =========================
export const getBiDashboard = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [salesMonth, arOpen, apOpen, invValueAgg, topCustomers] = await Promise.all([
      prisma.invoice.aggregate({ where: { companyId, status: { not: 'CANCELLED' }, invoiceDate: { gte: monthStart } }, _sum: { totalAmount: true } }),
      prisma.invoice.findMany({ where: { companyId, status: { in: ['ISSUED', 'PARTIAL_PAID', 'OVERDUE'] } }, select: { totalAmount: true, paidAmount: true } }),
      prisma.vendorBill.findMany({ where: { companyId, status: { in: ['ISSUED', 'PARTIAL_PAID', 'OVERDUE'] } }, select: { totalAmount: true, paidAmount: true } }),
      prisma.stock.findMany({ where: { status: 'AVAILABLE' }, select: { quantity: true, product: { select: { standardCost: true } } } }),
      prisma.invoice.groupBy({ by: ['customerId'], where: { companyId, status: { not: 'CANCELLED' } }, _sum: { totalAmount: true }, orderBy: { _sum: { totalAmount: 'desc' } }, take: 5 }),
    ]);

    // 6 bulan terakhir penjualan
    const sixAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    const invoices6 = await prisma.invoice.findMany({ where: { companyId, status: { not: 'CANCELLED' }, invoiceDate: { gte: sixAgo } }, select: { invoiceDate: true, totalAmount: true } });
    const series: Record<string, number> = {};
    for (let i = 5; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); series[`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`] = 0; }
    for (const inv of invoices6) { const k = `${inv.invoiceDate.getFullYear()}-${String(inv.invoiceDate.getMonth() + 1).padStart(2, '0')}`; if (k in series) series[k] += inv.totalAmount; }

    const custIds = topCustomers.map((t) => t.customerId);
    const custs = custIds.length ? await prisma.customer.findMany({ where: { id: { in: custIds } }, select: { id: true, name: true } }) : [];
    const cmap = new Map(custs.map((c) => [c.id, c.name]));

    successResponse(res, {
      kpi: {
        salesThisMonth: salesMonth._sum.totalAmount || 0,
        arOutstanding: arOpen.reduce((s, i) => s + (i.totalAmount - i.paidAmount), 0),
        apOutstanding: apOpen.reduce((s, b) => s + (b.totalAmount - b.paidAmount), 0),
        inventoryValue: invValueAgg.reduce((s, x) => s + x.quantity * (x.product.standardCost || 0), 0),
      },
      salesSeries: Object.entries(series).map(([month, total]) => ({ month, total })),
      topCustomers: topCustomers.map((t) => ({ name: cmap.get(t.customerId) || '—', total: t._sum.totalAmount || 0 })),
    });
  } catch (e) { console.error(e); errorResponse(res, 'Gagal mengambil dashboard BI', 500); }
};
