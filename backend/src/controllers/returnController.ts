import { Response } from 'express';
import prisma from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { successResponse, errorResponse, getPaginationParams, buildPaginationMeta, generateCode } from '../utils/helpers';
import { postStockMovement } from '../services/inventoryService';
import { postJournal, getAccountId, ACC } from '../services/accountingService';

// GET /api/returns
export const getReturns = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { status } = req.query;
    const where: Record<string, unknown> = {};
    if (status) where.status = String(status);

    const [rows, total] = await Promise.all([
      prisma.returnOrder.findMany({
        where,
        include: {
          customer: { select: { id: true, code: true, name: true } },
          user: { select: { id: true, fullName: true } },
          _count: { select: { ReturnOrderItem: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip, take: limit,
      }),
      prisma.returnOrder.count({ where }),
    ]);
    successResponse(res, rows, 'Data retur berhasil diambil', 200, buildPaginationMeta(total, page, limit));
  } catch {
    errorResponse(res, 'Gagal mengambil data retur', 500);
  }
};

// GET /api/returns/:id
export const getReturnById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const ro = await prisma.returnOrder.findUnique({
      where: { id: String(req.params.id) },
      include: {
        customer: true,
        user: { select: { id: true, fullName: true } },
        ReturnOrderItem: { include: { product: { select: { id: true, code: true, name: true } } } },
      },
    });
    if (!ro) { errorResponse(res, 'Retur tidak ditemukan', 404); return; }
    successResponse(res, ro);
  } catch {
    errorResponse(res, 'Gagal mengambil detail retur', 500);
  }
};

// POST /api/returns
// body: { returnType?: 'SALES'|'PURCHASE', soId?, customerId?, poId?, vendorId?, reason, notes?, items:[...] }
export const createReturn = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { returnType = 'SALES', soId, customerId, poId, vendorId, reason, notes, items } = req.body;
    if (!items?.length) { errorResponse(res, 'Minimal 1 item retur', 400); return; }
    const isPurchase = returnType === 'PURCHASE';

    // Lengkapi customerId dari SO (retur penjualan)
    let custId = customerId || null;
    if (!isPurchase && soId && !custId) {
      const so = await prisma.salesOrder.findUnique({ where: { id: soId }, select: { customerId: true } });
      custId = so?.customerId || null;
    }
    // Lengkapi vendorId dari PO (retur pembelian)
    let vendId = vendorId || null;
    if (isPurchase && poId && !vendId) {
      const po = await prisma.purchaseOrder.findUnique({ where: { id: poId }, select: { vendorId: true } });
      vendId = po?.vendorId || null;
    }

    const totalAmount = items.reduce((s: number, it: any) => s + (Number(it.unitPrice) || 0) * Number(it.quantity), 0);
    const returnNo = generateCode('RMA');

    const created = await prisma.returnOrder.create({
      data: {
        returnNo,
        returnType,
        soId: !isPurchase ? (soId || null) : null,
        customerId: custId,
        poId: isPurchase ? (poId || null) : null,
        vendorId: vendId,
        reason: reason || 'OTHER',
        status: 'DRAFT',
        totalAmount,
        createdById: req.user!.userId,
        ReturnOrderItem: {
          create: items.map((it: any) => ({
            productId: it.productId,
            quantity: Number(it.quantity),
            uomId: it.uomId,
            unitPrice: it.unitPrice != null ? Number(it.unitPrice) : null,
            batchId: it.batchId || null,
            reason: it.reason || null,
          })),
        },
      },
      include: { ReturnOrderItem: true },
    });
    successResponse(res, created, `Retur ${returnNo} dibuat`, 201);
  } catch (error) {
    errorResponse(res, error instanceof Error ? error.message : 'Gagal membuat retur', 500);
  }
};

// PATCH /api/returns/:id/approve
export const approveReturn = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const ro = await prisma.returnOrder.findUnique({ where: { id: String(req.params.id) } });
    if (!ro) { errorResponse(res, 'Retur tidak ditemukan', 404); return; }
    if (ro.status !== 'DRAFT') { errorResponse(res, 'Hanya retur DRAFT yang bisa disetujui', 400); return; }
    const updated = await prisma.returnOrder.update({ where: { id: ro.id }, data: { status: 'APPROVED', approvedAt: new Date() } });
    successResponse(res, updated, 'Retur disetujui');
  } catch {
    errorResponse(res, 'Gagal menyetujui retur', 500);
  }
};

// PATCH /api/returns/:id/reject
export const rejectReturn = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const updated = await prisma.returnOrder.update({ where: { id: String(req.params.id) }, data: { status: 'REJECTED' } });
    successResponse(res, updated, 'Retur ditolak');
  } catch {
    errorResponse(res, 'Gagal menolak retur', 500);
  }
};

/**
 * PATCH /api/returns/:id/receive
 * Proses retur:
 *  - SALES (retur pelanggan): stok MASUK (RETURN_IN) + Dr Persediaan/Cr HPP +
 *    nota kredit (Dr Retur Penjualan + Dr PPN / Cr Piutang).
 *  - PURCHASE (retur ke vendor): stok KELUAR (RETURN_OUT) + Dr Utang Usaha /
 *    Cr Persediaan (sebesar harga rata-rata, cermin pembalikan penerimaan).
 */
export const receiveReturn = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const userId = req.user!.userId;
    const ro = await prisma.returnOrder.findUnique({
      where: { id: String(req.params.id) },
      include: { ReturnOrderItem: true, customer: { select: { id: true } } },
    });
    if (!ro) { errorResponse(res, 'Retur tidak ditemukan', 404); return; }
    if (ro.status !== 'APPROVED') { errorResponse(res, 'Retur harus berstatus APPROVED dulu', 400); return; }
    const isPurchase = ro.returnType === 'PURCHASE';

    // Tentukan gudang (asal keluar untuk PURCHASE, tujuan masuk untuk SALES)
    let warehouseId: string | null = null;
    if (ro.soId) {
      const so = await prisma.salesOrder.findUnique({ where: { id: ro.soId }, select: { warehouseId: true } });
      warehouseId = so?.warehouseId ?? null;
    }
    if (!warehouseId) {
      const wh = await prisma.warehouse.findFirst({ where: { companyId }, select: { id: true } });
      warehouseId = wh?.id ?? null;
    }
    if (!warehouseId) { errorResponse(res, 'Gudang retur tidak dapat ditentukan', 400); return; }
    const whId = warehouseId;

    const result = await prisma.$transaction(async (tx) => {
      let totalValue = 0;
      for (const it of ro.ReturnOrderItem) {
        const mv = await postStockMovement(tx, {
          productId: it.productId,
          warehouseId: whId,
          batchId: it.batchId,
          uomId: it.uomId,
          quantity: it.quantity,
          movementType: isPurchase ? 'RETURN_OUT' : 'RETURN_IN',
          referenceType: 'RETURN_ORDER',
          referenceId: ro.id,
          referenceNo: ro.returnNo,
          createdById: userId,
        });
        totalValue += mv.baseQty * (mv.unitCost ?? 0);
      }

      if (isPurchase) {
        // Retur ke vendor: Dr Utang Usaha / Cr Persediaan (cermin pembalikan GR)
        if (totalValue > 0) {
          const [utang, persediaan] = await Promise.all([
            getAccountId(tx, companyId, ACC.UTANG_USAHA),
            getAccountId(tx, companyId, ACC.PERSEDIAAN),
          ]);
          await postJournal(tx, {
            companyId, createdById: userId, type: 'PURCHASE', transactionDate: new Date(),
            description: `Retur pembelian ${ro.returnNo} ke vendor`,
            referenceType: 'RETURN_ORDER', referenceId: ro.id,
            lines: [
              { coaId: utang, debitAmount: totalValue, description: 'Pengurangan utang usaha' },
              { coaId: persediaan, creditAmount: totalValue, description: 'Persediaan keluar (retur beli)' },
            ],
          });
        }
      } else {
        // Retur pelanggan: balik HPP
        if (totalValue > 0) {
          const [persediaan, hpp] = await Promise.all([
            getAccountId(tx, companyId, ACC.PERSEDIAAN),
            getAccountId(tx, companyId, ACC.HPP),
          ]);
          await postJournal(tx, {
            companyId, createdById: userId, type: 'ADJUSTMENT', transactionDate: new Date(),
            description: `Retur masuk ${ro.returnNo} — balik HPP`,
            referenceType: 'RETURN_ORDER', referenceId: ro.id,
            lines: [
              { coaId: persediaan, debitAmount: totalValue, description: 'Persediaan masuk (retur)' },
              { coaId: hpp, creditAmount: totalValue, description: 'Pembalikan HPP' },
            ],
          });
        }
        // Nota kredit penjualan
        const subtotal = ro.totalAmount || 0;
        if (subtotal > 0 && ro.customerId) {
          const tax = Math.round(subtotal * 0.11);
          const total = subtotal + tax;
          const [piutang, retur, ppn] = await Promise.all([
            getAccountId(tx, companyId, ACC.PIUTANG),
            getAccountId(tx, companyId, ACC.RETUR_PENJUALAN),
            getAccountId(tx, companyId, ACC.PPN_KELUARAN),
          ]);
          await postJournal(tx, {
            companyId, createdById: userId, type: 'SALE', transactionDate: new Date(),
            description: `Retur penjualan ${ro.returnNo} — nota kredit`,
            referenceType: 'RETURN_ORDER', referenceId: ro.id,
            lines: [
              { coaId: retur, debitAmount: subtotal, description: 'Retur & potongan penjualan' },
              { coaId: ppn, debitAmount: tax, description: 'Pembalikan PPN' },
              { coaId: piutang, creditAmount: total, description: 'Pengurangan piutang' },
            ],
          });
        }
      }

      return tx.returnOrder.update({ where: { id: ro.id }, data: { status: 'COMPLETED', receivedAt: new Date() } });
    });

    successResponse(res, result, isPurchase ? 'Retur ke vendor diproses — stok keluar & jurnal diperbarui' : 'Barang retur diterima — stok & jurnal diperbarui');
  } catch (error) {
    errorResponse(res, error instanceof Error ? error.message : 'Gagal memproses penerimaan retur', 500);
  }
};
