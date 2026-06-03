import { Response } from 'express';
import prisma from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { successResponse, errorResponse } from '../utils/helpers';

/** Penagihan (Collections) & Kontrol Kredit. */

// GET /api/finance/collections — faktur belum lunas + aging + ringkasan
export const getCollections = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const invoices = await prisma.invoice.findMany({
      where: { companyId, status: { in: ['ISSUED', 'PARTIAL_PAID', 'OVERDUE'] } },
      include: { customer: { select: { id: true, code: true, name: true, phone: true } } },
      orderBy: { dueDate: 'asc' },
    });
    const now = Date.now();
    const rows = invoices.map((i) => {
      const outstanding = i.totalAmount - i.paidAmount;
      const daysOverdue = Math.floor((now - new Date(i.dueDate).getTime()) / 86400000);
      return {
        id: i.id, invoiceNo: i.invoiceNo, customer: i.customer, dueDate: i.dueDate,
        totalAmount: i.totalAmount, paidAmount: i.paidAmount, outstanding, daysOverdue,
        bucket: daysOverdue <= 0 ? 'belum' : daysOverdue <= 30 ? '1-30' : daysOverdue <= 60 ? '31-60' : daysOverdue <= 90 ? '61-90' : '>90',
      };
    }).filter((r) => r.outstanding > 0.01);

    const overdue = rows.filter((r) => r.daysOverdue > 0);
    const dueSoon = rows.filter((r) => r.daysOverdue <= 0 && r.daysOverdue > -7);
    const summary = {
      totalOutstanding: rows.reduce((s, r) => s + r.outstanding, 0),
      overdueAmount: overdue.reduce((s, r) => s + r.outstanding, 0),
      overdueCount: overdue.length,
      dueSoonCount: dueSoon.length,
    };
    successResponse(res, { rows, summary });
  } catch (e) { console.error(e); errorResponse(res, 'Gagal mengambil data penagihan', 500); }
};

// POST /api/finance/collections/:invoiceId/remind — catat pengingat (notifikasi internal)
export const remindInvoice = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const inv = await prisma.invoice.findUnique({ where: { id: String(req.params.invoiceId) }, include: { customer: { select: { name: true } } } });
    if (!inv) { errorResponse(res, 'Invoice tidak ditemukan', 404); return; }
    await prisma.notification.create({
      data: {
        userId: req.user!.userId, type: 'COLLECTION',
        title: `Pengingat penagihan ${inv.invoiceNo}`,
        message: `Tagih ${inv.customer?.name} — sisa Rp ${(inv.totalAmount - inv.paidAmount).toLocaleString('id-ID')}`,
      } as any,
    }).catch(() => undefined);
    successResponse(res, null, 'Pengingat penagihan dibuat');
  } catch (e) { errorResponse(res, e instanceof Error ? e.message : 'Gagal membuat pengingat', 500); }
};

// GET /api/finance/credit-control — daftar limit kredit pelanggan
export const getCreditControl = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const credits = await prisma.customerCredit.findMany({
      where: { companyId },
      include: { customer: { select: { id: true, code: true, name: true } } },
      orderBy: { usedCredit: 'desc' },
    });
    const rows = credits.map((c) => ({
      id: c.id, customer: c.customer, creditLimit: c.creditLimit, usedCredit: c.usedCredit,
      availableCredit: c.availableCredit, status: c.status,
      usagePct: c.creditLimit > 0 ? (c.usedCredit / c.creditLimit) * 100 : 0,
    }));
    successResponse(res, rows);
  } catch (e) { console.error(e); errorResponse(res, 'Gagal mengambil kontrol kredit', 500); }
};

// POST /api/finance/credit-control/:customerId  body: { status }  — blokir/buka kredit
export const setCreditStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const customerId = String(req.params.customerId);
    const { status } = req.body;
    if (!['NORMAL', 'WARNING', 'OVER_LIMIT', 'BLOCKED'].includes(status)) { errorResponse(res, 'Status kredit tidak valid', 400); return; }
    const existing = await prisma.customerCredit.findUnique({ where: { customerId } });
    if (!existing) { errorResponse(res, 'Data kredit pelanggan tidak ditemukan', 404); return; }
    const updated = await prisma.customerCredit.update({ where: { customerId }, data: { status, lastUpdated: new Date() } });
    successResponse(res, updated, `Status kredit diubah ke ${status}`);
  } catch (e) { console.error(e); errorResponse(res, e instanceof Error ? e.message : 'Gagal mengubah status kredit', 500); }
};
