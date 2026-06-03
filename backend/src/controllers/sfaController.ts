import { Response } from 'express';
import prisma from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { successResponse, errorResponse } from '../utils/helpers';

// ============ SALESMAN ============
export const listSalesmen = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const rows = await prisma.salesman.findMany({ where: { companyId: req.user!.companyId }, orderBy: { name: 'asc' } });
    successResponse(res, rows);
  } catch { errorResponse(res, 'Gagal mengambil data salesman', 500); }
};

export const createSalesman = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { code, name, phone, area, commissionPct } = req.body;
    if (!code || !name) { errorResponse(res, 'Kode & nama wajib', 400); return; }
    const row = await prisma.salesman.create({
      data: { companyId: req.user!.companyId, code, name, phone, area, commissionPct: Number(commissionPct) || 0 },
    });
    successResponse(res, row, 'Salesman dibuat', 201);
  } catch (e) { errorResponse(res, e instanceof Error ? e.message : 'Gagal membuat salesman', 500); }
};

export const updateSalesman = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, phone, area, commissionPct, isActive } = req.body;
    const row = await prisma.salesman.update({
      where: { id: String(req.params.id) },
      data: { ...(name !== undefined && { name }), ...(phone !== undefined && { phone }), ...(area !== undefined && { area }),
        ...(commissionPct !== undefined && { commissionPct: Number(commissionPct) }), ...(isActive !== undefined && { isActive }) },
    });
    successResponse(res, row, 'Salesman diperbarui');
  } catch { errorResponse(res, 'Gagal memperbarui salesman', 500); }
};

// ============ TARGET ============
export const upsertTarget = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { salesmanId, year, month, targetAmount } = req.body;
    if (!salesmanId || !year || !month) { errorResponse(res, 'salesmanId, year, month wajib', 400); return; }
    const row = await prisma.salesTarget.upsert({
      where: { salesmanId_year_month: { salesmanId, year: Number(year), month: Number(month) } },
      update: { targetAmount: Number(targetAmount) || 0 },
      create: { salesmanId, year: Number(year), month: Number(month), targetAmount: Number(targetAmount) || 0 },
    });
    successResponse(res, row, 'Target disimpan');
  } catch (e) { errorResponse(res, e instanceof Error ? e.message : 'Gagal menyimpan target', 500); }
};

// ============ PERFORMA (target vs pencapaian + komisi) ============
// GET /api/sfa/performance?year=&month=
export const getPerformance = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const now = new Date();
    const year = req.query.year ? Number(req.query.year) : now.getFullYear();
    const month = req.query.month ? Number(req.query.month) : now.getMonth() + 1;
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0, 23, 59, 59);

    const salesmen = await prisma.salesman.findMany({ where: { companyId } });
    const targets = await prisma.salesTarget.findMany({ where: { year, month, salesmanId: { in: salesmen.map((s) => s.id) } } });
    const targetMap = new Map(targets.map((t) => [t.salesmanId, t.targetAmount]));

    const rows = [];
    for (const s of salesmen) {
      // Pencapaian = total faktur pelanggan milik salesman ini pada periode
      const custs = await prisma.customer.findMany({ where: { salesmanId: s.id }, select: { id: true } });
      const custIds = custs.map((c) => c.id);
      let achieved = 0;
      if (custIds.length) {
        const agg = await prisma.invoice.aggregate({
          where: { companyId, customerId: { in: custIds }, status: { not: 'CANCELLED' }, invoiceDate: { gte: start, lte: end } },
          _sum: { totalAmount: true },
        });
        achieved = agg._sum.totalAmount || 0;
      }
      const target = targetMap.get(s.id) || 0;
      rows.push({
        salesman: { id: s.id, code: s.code, name: s.name, area: s.area, commissionPct: s.commissionPct },
        target, achieved,
        achievementPct: target > 0 ? (achieved / target) * 100 : 0,
        commission: achieved * (s.commissionPct / 100),
        customers: custIds.length,
      });
    }
    successResponse(res, { period: { year, month }, rows });
  } catch (e) { console.error(e); errorResponse(res, 'Gagal menghitung performa', 500); }
};

// ============ KUNJUNGAN ============
export const listVisits = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { salesmanId } = req.query;
    const where: Record<string, unknown> = {};
    if (salesmanId) where.salesmanId = String(salesmanId);
    const visits = await prisma.salesVisit.findMany({ where, include: { salesman: { select: { code: true, name: true } } }, orderBy: { visitDate: 'desc' }, take: 100 });
    // lampirkan nama pelanggan
    const custIds = [...new Set(visits.map((v) => v.customerId).filter(Boolean) as string[])];
    const custs = custIds.length ? await prisma.customer.findMany({ where: { id: { in: custIds } }, select: { id: true, name: true } }) : [];
    const cmap = new Map(custs.map((c) => [c.id, c.name]));
    successResponse(res, visits.map((v) => ({ ...v, customerName: v.customerId ? cmap.get(v.customerId) : null })));
  } catch { errorResponse(res, 'Gagal mengambil kunjungan', 500); }
};

export const createVisit = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { salesmanId, customerId, visitDate, purpose, result, notes } = req.body;
    if (!salesmanId) { errorResponse(res, 'salesmanId wajib', 400); return; }
    const row = await prisma.salesVisit.create({
      data: { salesmanId, customerId: customerId || null, visitDate: visitDate ? new Date(visitDate) : new Date(), purpose, result, notes, createdById: req.user!.userId },
    });
    successResponse(res, row, 'Kunjungan dicatat', 201);
  } catch (e) { errorResponse(res, e instanceof Error ? e.message : 'Gagal mencatat kunjungan', 500); }
};
