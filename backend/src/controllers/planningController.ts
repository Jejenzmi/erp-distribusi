import { Response } from 'express';
import prisma from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { successResponse, errorResponse, generateCode } from '../utils/helpers';

/**
 * Perencanaan Permintaan & Auto-Replenishment.
 * Forecast dari histori gerakan keluar (ISSUE) + saran pembelian berdasarkan
 * titik pesan ulang (ReorderPoint) atau minStockAlert produk.
 */

const DAYS = 90;

// GET /api/planning/replenishment — saran pengadaan
export const getReplenishment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const onlyLow = String(req.query.onlyLow || '') === 'true';

    const since = new Date(Date.now() - DAYS * 86400000);
    const [products, rops, stockGroups, issues] = await Promise.all([
      prisma.product.findMany({ where: { status: 'ACTIVE' }, select: { id: true, code: true, name: true, baseUoMId: true, minStockAlert: true, standardCost: true } }),
      prisma.reorderPoint.findMany({ where: { companyId, isActive: true } }),
      prisma.stock.groupBy({ by: ['productId'], where: { status: 'AVAILABLE' }, _sum: { quantity: true } }),
      prisma.stockMovement.groupBy({ by: ['productId'], where: { movementType: 'ISSUE', createdAt: { gte: since } }, _sum: { quantity: true } }),
    ]);
    const stockMap = new Map(stockGroups.map((s) => [s.productId, s._sum.quantity || 0]));
    const issueMap = new Map(issues.map((i) => [i.productId, i._sum.quantity || 0]));
    const ropMap = new Map(rops.map((r) => [r.productId, r]));

    const rows = products.map((p) => {
      const current = stockMap.get(p.id) || 0;
      const avgDaily = (issueMap.get(p.id) || 0) / DAYS;
      const rop = ropMap.get(p.id);
      const trigger = rop ? rop.minStock : p.minStockAlert || 0;
      const leadTime = rop?.leadTimeDays ?? 7;
      const daysCover = avgDaily > 0 ? current / avgDaily : null;
      // qty saran: ROP.reorderQty / (maxStock-current) / kebutuhan lead time x2
      let suggestedQty = 0;
      if (current <= trigger) {
        if (rop?.maxStock) suggestedQty = Math.max(rop.maxStock - current, 0);
        else if (rop?.reorderQty) suggestedQty = rop.reorderQty;
        else suggestedQty = Math.max(Math.ceil(avgDaily * leadTime * 2 - current), 0);
      }
      const status = current <= 0 ? 'OUT' : current <= trigger ? 'REORDER' : 'OK';
      return { productId: p.id, code: p.code, name: p.name, baseUoMId: p.baseUoMId, current, trigger, avgDaily: Number(avgDaily.toFixed(2)), daysCover: daysCover != null ? Math.round(daysCover) : null, suggestedQty, standardCost: p.standardCost, status };
    });
    const filtered = (onlyLow ? rows.filter((r) => r.status !== 'OK') : rows)
      .sort((a, b) => (a.daysCover ?? 99999) - (b.daysCover ?? 99999));
    const summary = { out: rows.filter((r) => r.status === 'OUT').length, reorder: rows.filter((r) => r.status === 'REORDER').length, ok: rows.filter((r) => r.status === 'OK').length };
    successResponse(res, { rows: filtered.slice(0, 200), summary });
  } catch (e) { console.error(e); errorResponse(res, 'Gagal menghitung saran replenishment', 500); }
};

// GET /api/planning/forecast?productId — forecast bulanan dari rata-rata histori ISSUE
export const getForecast = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const productId = req.query.productId ? String(req.query.productId) : null;
    const since = new Date(Date.now() - 180 * 86400000);
    const where: any = { movementType: 'ISSUE', createdAt: { gte: since } };
    if (productId) where.productId = productId;
    const movements = await prisma.stockMovement.findMany({ where, select: { productId: true, quantity: true, createdAt: true } });

    // agregasi per produk per bulan
    const byProd: Record<string, Record<string, number>> = {};
    for (const m of movements) {
      const ym = `${m.createdAt.getFullYear()}-${String(m.createdAt.getMonth() + 1).padStart(2, '0')}`;
      (byProd[m.productId] ||= {})[ym] = (byProd[m.productId]?.[ym] || 0) + m.quantity;
    }
    const ids = Object.keys(byProd);
    const prods = ids.length ? await prisma.product.findMany({ where: { id: { in: ids } }, select: { id: true, code: true, name: true } }) : [];
    const pmap = new Map(prods.map((p) => [p.id, p]));
    const rows = ids.map((pid) => {
      const monthly = byProd[pid];
      const vals = Object.values(monthly);
      const avg = vals.reduce((s, v) => s + v, 0) / Math.max(vals.length, 1);
      return { productId: pid, code: pmap.get(pid)?.code, name: pmap.get(pid)?.name, monthly, forecastNext: Math.round(avg), monthsOfData: vals.length };
    });
    successResponse(res, { rows, method: 'MOVING_AVERAGE_6M' });
  } catch (e) { console.error(e); errorResponse(res, 'Gagal menghitung forecast', 500); }
};

// POST /api/planning/generate-pr  body: { vendorId?, warehouseId, items:[{productId, uomId, quantity}] }
export const generatePR = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { vendorId, warehouseId, items } = req.body;
    if (!items?.length) { errorResponse(res, 'Tidak ada item untuk PR', 400); return; }
    const products = await prisma.product.findMany({ where: { id: { in: items.map((i: any) => i.productId) } }, select: { id: true, standardCost: true } });
    const costMap = new Map(products.map((p) => [p.id, p.standardCost]));
    const totalAmount = items.reduce((s: number, it: any) => s + (costMap.get(it.productId) || 0) * Number(it.quantity), 0);

    const pr = await prisma.purchaseRequisition.create({
      data: {
        companyId: req.user!.companyId, prNo: generateCode('PR'), vendorId: vendorId || null,
        status: 'DRAFT', totalAmount, notes: 'Auto-replenishment', createdById: req.user!.userId,
        PurchaseRequisitionItem: { create: items.map((it: any) => ({
          productId: it.productId, quantity: Number(it.quantity), uomId: it.uomId,
          estimatedPrice: costMap.get(it.productId) || 0, warehouseId,
        })) },
      },
      include: { PurchaseRequisitionItem: true },
    });
    successResponse(res, pr, `PR ${pr.prNo} dibuat dari saran replenishment`, 201);
  } catch (e) { console.error(e); errorResponse(res, e instanceof Error ? e.message : 'Gagal membuat PR', 500); }
};
