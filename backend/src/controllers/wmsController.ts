import { Response } from 'express';
import prisma from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { successResponse, errorResponse } from '../utils/helpers';
import { postStockMovement } from '../services/inventoryService';

// ============ LOKASI (Zona / Rak / Bin) ============
export const getLocations = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { warehouseId } = req.query;
    const where: any = {};
    if (warehouseId) where.warehouseId = String(warehouseId);
    const zones = await prisma.warehouseZone.findMany({
      where,
      include: { Rack: { include: { Bin: { include: { _count: { select: { Stock: true } } } } } }, warehouse: { select: { code: true, name: true } } },
      orderBy: { code: 'asc' },
    });
    successResponse(res, zones);
  } catch { errorResponse(res, 'Gagal mengambil lokasi', 500); }
};

export const createZone = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { warehouseId, code, name, description } = req.body;
    if (!warehouseId || !code) { errorResponse(res, 'warehouseId & kode wajib', 400); return; }
    const z = await prisma.warehouseZone.create({ data: { warehouseId, code, name: name || code, description } });
    successResponse(res, z, 'Zona dibuat', 201);
  } catch (e) { errorResponse(res, e instanceof Error ? e.message : 'Gagal membuat zona', 500); }
};
export const createRack = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { zoneId, code, name, row, level } = req.body;
    if (!zoneId || !code) { errorResponse(res, 'zoneId & kode wajib', 400); return; }
    const r = await prisma.rack.create({ data: { zoneId, code, name: name || code, row, level } });
    successResponse(res, r, 'Rak dibuat', 201);
  } catch (e) { errorResponse(res, e instanceof Error ? e.message : 'Gagal membuat rak', 500); }
};
export const createBin = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { rackId, code, capacity } = req.body;
    if (!rackId || !code) { errorResponse(res, 'rackId & kode wajib', 400); return; }
    const b = await prisma.bin.create({ data: { rackId, code, capacity: capacity != null ? Number(capacity) : null } });
    successResponse(res, b, 'Bin dibuat', 201);
  } catch (e) { errorResponse(res, e instanceof Error ? e.message : 'Gagal membuat bin', 500); }
};

// ============ PUTAWAY ============
// GET /api/wms/putaway?warehouseId — stok belum punya bin
export const getPutawayList = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { warehouseId } = req.query;
    const where: any = { status: 'AVAILABLE', binId: null, quantity: { gt: 0 } };
    if (warehouseId) where.warehouseId = String(warehouseId);
    const rows = await prisma.stock.findMany({ where, include: { product: { select: { code: true, name: true } }, warehouse: { select: { code: true } } }, take: 200 });
    successResponse(res, rows);
  } catch { errorResponse(res, 'Gagal mengambil daftar putaway', 500); }
};

// POST /api/wms/putaway  body: { stockId, binId }
export const assignBin = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { stockId, binId } = req.body;
    if (!stockId || !binId) { errorResponse(res, 'stockId & binId wajib', 400); return; }
    const bin = await prisma.bin.findUnique({ where: { id: binId }, include: { rack: { select: { zoneId: true } } } });
    if (!bin) { errorResponse(res, 'Bin tidak ditemukan', 404); return; }
    const updated = await prisma.stock.update({ where: { id: stockId }, data: { binId, zoneId: bin.rack.zoneId } });
    successResponse(res, updated, 'Stok ditempatkan ke bin');
  } catch (e) { errorResponse(res, e instanceof Error ? e.message : 'Gagal menempatkan stok (lokasi mungkin sudah terisi)', 500); }
};

// ============ PICKING ============
// GET /api/wms/picking/:doId — daftar pengambilan untuk DO (lokasi bin disarankan)
export const getPickingList = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const doId = String(req.params.doId);
    const delivery = await prisma.deliveryOrder.findUnique({
      where: { id: doId },
      include: { DeliveryOrderItem: { include: { product: { select: { code: true, name: true } } } }, salesOrder: { select: { warehouseId: true } } },
    });
    if (!delivery) { errorResponse(res, 'DO tidak ditemukan', 404); return; }
    const warehouseId = delivery.salesOrder?.warehouseId ?? undefined;

    const rows = [];
    for (const it of delivery.DeliveryOrderItem) {
      const locs = await prisma.stock.findMany({
        where: { productId: it.productId, status: 'AVAILABLE', quantity: { gt: 0 }, ...(warehouseId ? { warehouseId } : {}) },
        include: { bin: { include: { rack: { include: { warehouseZone: true } } } } },
        orderBy: { quantity: 'desc' },
      });
      const loc = locs.find((l) => l.bin) || locs[0];
      const binLabel = loc?.bin ? `${loc.bin.rack.warehouseZone.code}-${loc.bin.rack.code}-${loc.bin.code}` : 'Tanpa lokasi';
      rows.push({ product: it.product, qty: it.quantity, binLabel, available: locs.reduce((s, l) => s + l.quantity, 0) });
    }
    successResponse(res, { doNo: delivery.doNo, status: delivery.status, items: rows });
  } catch (e) { console.error(e); errorResponse(res, 'Gagal membuat picking list', 500); }
};

// ============ QC PENERIMAAN ============
// GET /api/wms/qc — item GR menunggu QC
export const getQcList = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const items = await prisma.goodsReceiptItem.findMany({
      where: { qcStatus: 'PENDING' },
      include: { goodsReceipt: { select: { grNo: true, warehouseId: true, receiptDate: true } } },
      orderBy: { id: 'desc' }, take: 200,
    });
    const prods = await prisma.product.findMany({ where: { id: { in: [...new Set(items.map((i) => i.productId))] } }, select: { id: true, code: true, name: true } });
    const pmap = new Map(prods.map((p) => [p.id, p]));
    successResponse(res, items.map((i) => ({ ...i, product: pmap.get(i.productId) || null })));
  } catch { errorResponse(res, 'Gagal mengambil daftar QC', 500); }
};

// POST /api/wms/qc/:grItemId  body: { status: 'PASSED'|'FAILED', notes? }
export const setQc = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const grItemId = String(req.params.grItemId);
    const { status, notes } = req.body;
    if (!['PASSED', 'FAILED'].includes(status)) { errorResponse(res, 'Status QC harus PASSED/FAILED', 400); return; }
    const item = await prisma.goodsReceiptItem.findUnique({ where: { id: grItemId }, include: { goodsReceipt: { select: { warehouseId: true, grNo: true } } } });
    if (!item) { errorResponse(res, 'Item GR tidak ditemukan', 404); return; }

    await prisma.$transaction(async (tx) => {
      await tx.goodsReceiptItem.update({ where: { id: grItemId }, data: { qcStatus: status, notes: notes || item.notes } });
      // QC GAGAL → keluarkan kembali qty yang ditolak dari stok (barang sudah masuk saat GR)
      if (status === 'FAILED') {
        await postStockMovement(tx, {
          productId: item.productId, warehouseId: item.goodsReceipt.warehouseId, batchId: item.batchId,
          uomId: item.uomId, quantity: item.quantity, movementType: 'ADJUSTMENT_SUB',
          referenceType: 'QC_REJECT', referenceNo: item.goodsReceipt.grNo, notes: `QC gagal: ${notes || ''}`,
          createdById: req.user!.userId, allowNegative: true,
        });
      }
    });
    successResponse(res, null, status === 'PASSED' ? 'QC lulus' : 'QC gagal — stok ditolak dikeluarkan');
  } catch (e) { console.error(e); errorResponse(res, e instanceof Error ? e.message : 'Gagal memproses QC', 500); }
};
