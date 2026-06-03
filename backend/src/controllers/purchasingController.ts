import { Response } from 'express';
import prisma from '../config/database';
import { AuthRequest } from '../middleware/auth';
import {
  successResponse,
  errorResponse,
  getPaginationParams,
  buildPaginationMeta,
  generateCode,
} from '../utils/helpers';
import { postStockMovement, toBaseQty } from '../services/inventoryService';
import { postJournal, getAccountId, ACC } from '../services/accountingService';

// =============================================
// VENDORS
// =============================================

// GET /api/purchasing/vendors
export const getVendors = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { search } = req.query;

    const where: Record<string, unknown> = {};
    if (search) {
      where.OR = [
        { name: { contains: String(search), mode: 'insensitive' } },
        { code: { contains: String(search), mode: 'insensitive' } },
      ];
    }

    const [vendors, total] = await Promise.all([
      prisma.vendor.findMany({
        where,
        include: { _count: { select: { PurchaseOrder: true } } },
        orderBy: { name: 'asc' },
        skip,
        take: limit,
      }),
      prisma.vendor.count({ where }),
    ]);

    successResponse(res, vendors, 'Data vendor berhasil diambil', 200, buildPaginationMeta(total, page, limit));
  } catch {
    errorResponse(res, 'Gagal mengambil data vendor', 500);
  }
};

// POST /api/purchasing/vendors
export const createVendor = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const vendor = await prisma.vendor.create({ data: req.body });
    successResponse(res, vendor, 'Vendor berhasil dibuat', 201);
  } catch {
    errorResponse(res, 'Gagal membuat vendor', 500);
  }
};

// =============================================
// PURCHASE REQUISITION
// =============================================

// GET /api/purchasing/requisitions
export const getPurchaseReqs = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { status } = req.query;

    const where: Record<string, unknown> = { companyId: req.user!.companyId };
    if (status) where.status = String(status);

    const [prs, total] = await Promise.all([
      prisma.purchaseRequisition.findMany({
        where,
        include: {
          vendor: { select: { id: true, name: true, code: true } },
          users_purchase_requisitions_createdByIdTousers: { select: { id: true, fullName: true } },
          users_purchase_requisitions_approvedByIdTousers: { select: { id: true, fullName: true } },
          _count: { select: { PurchaseRequisitionItem: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.purchaseRequisition.count({ where }),
    ]);

    successResponse(res, prs, 'Data PR berhasil diambil', 200, buildPaginationMeta(total, page, limit));
  } catch {
    errorResponse(res, 'Gagal mengambil data PR', 500);
  }
};

// POST /api/purchasing/requisitions
export const createPurchaseReq = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { vendorId, requiredDate, items, notes } = req.body;

    const prNo = generateCode('PR');

    let totalAmount = 0;
    items.forEach((item: { estimatedPrice?: number; quantity: number }) => {
      totalAmount += (item.estimatedPrice || 0) * item.quantity;
    });

    const pr = await prisma.purchaseRequisition.create({
      data: {
        companyId: req.user!.companyId,
        prNo,
        vendorId,
        status: 'DRAFT',
        requiredDate: requiredDate ? new Date(requiredDate) : undefined,
        totalAmount,
        notes,
        createdById: req.user!.userId,
        PurchaseRequisitionItem: {
          create: items.map((item: {
            productId: string;
            quantity: number;
            uomId: string;
            estimatedPrice?: number;
            warehouseId: string;
            notes?: string;
          }) => ({
            productId: item.productId,
            quantity: item.quantity,
            uomId: item.uomId,
            estimatedPrice: item.estimatedPrice,
            warehouseId: item.warehouseId,
            notes: item.notes,
          })),
        },
      },
      include: { PurchaseRequisitionItem: { include: { product: true } } },
    });

    successResponse(res, pr, 'PR berhasil dibuat', 201);
  } catch {
    errorResponse(res, 'Gagal membuat PR', 500);
  }
};

// PATCH /api/purchasing/requisitions/:id/approve
export const approvePurchaseReq = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const pr = await prisma.purchaseRequisition.update({
      where: { id: String(req.params.id) },
      data: {
        status: 'APPROVED',
        approvedById: req.user!.userId,
        approvedAt: new Date(),
      },
    });
    successResponse(res, pr, 'PR disetujui');
  } catch {
    errorResponse(res, 'Gagal menyetujui PR', 500);
  }
};

// =============================================
// PURCHASE ORDER
// =============================================

// GET /api/purchasing/orders
export const getPurchaseOrders = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { status, vendorId } = req.query;

    const where: Record<string, unknown> = { companyId: req.user!.companyId };
    if (status) where.status = String(status);
    if (vendorId) where.vendorId = String(vendorId);

    const [orders, total] = await Promise.all([
      prisma.purchaseOrder.findMany({
        where,
        include: {
          vendor: { select: { id: true, code: true, name: true } },
          users_purchase_orders_createdByIdTousers: { select: { id: true, fullName: true } },
          _count: { select: { PurchaseOrderItem: true, GoodsReceipt: true } },
        },
        orderBy: { orderDate: 'desc' },
        skip,
        take: limit,
      }),
      prisma.purchaseOrder.count({ where }),
    ]);

    successResponse(res, orders, 'Data PO berhasil diambil', 200, buildPaginationMeta(total, page, limit));
  } catch {
    errorResponse(res, 'Gagal mengambil data PO', 500);
  }
};

// GET /api/purchasing/orders/:id — detail PO beserta item (untuk form GR)
export const getPurchaseOrderById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const po = await prisma.purchaseOrder.findUnique({
      where: { id: String(req.params.id) },
      include: {
        vendor: { select: { id: true, code: true, name: true } },
        PurchaseOrderItem: {
          include: { product: { select: { id: true, code: true, name: true, baseUoMId: true } } },
        },
        GoodsReceipt: { select: { id: true, grNo: true, receiptDate: true, status: true } },
      },
    });
    if (!po) { errorResponse(res, 'PO tidak ditemukan', 404); return; }
    successResponse(res, po, 'Detail PO berhasil diambil');
  } catch {
    errorResponse(res, 'Gagal mengambil detail PO', 500);
  }
};

// POST /api/purchasing/orders
export const createPurchaseOrder = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      prId, vendorId, expectedDate, items,
      paymentTermDays, shippingAddress, notes,
    } = req.body;

    const poNo = generateCode('PO');

    let subtotal = 0;
    let taxAmount = 0;
    const processedItems = items.map((item: {
      productId: string;
      quantity: number;
      uomId: string;
      unitPrice: number;
      discountPct?: number;
      taxPct?: number;
      notes?: string;
    }) => {
      const discounted = item.unitPrice * item.quantity * (1 - (item.discountPct || 0) / 100);
      const tax = discounted * ((item.taxPct || 11) / 100);
      subtotal += discounted;
      taxAmount += tax;
      return {
        productId: item.productId,
        quantity: item.quantity,
        uomId: item.uomId,
        unitPrice: item.unitPrice,
        discountPct: item.discountPct || 0,
        taxPct: item.taxPct || 11,
        lineTotal: discounted + tax,
        notes: item.notes,
      };
    });

    const po = await prisma.purchaseOrder.create({
      data: {
        companyId: req.user!.companyId,
        prId,
        vendorId,
        poNo,
        status: 'DRAFT',
        expectedDate: expectedDate ? new Date(expectedDate) : undefined,
        subtotal,
        taxAmount,
        totalAmount: subtotal + taxAmount,
        paymentTermDays: paymentTermDays || 30,
        shippingAddress,
        notes,
        createdById: req.user!.userId,
        PurchaseOrderItem: { create: processedItems },
      },
      include: { PurchaseOrderItem: { include: { product: true } }, vendor: true },
    });

    // Update PR status jika ada
    if (prId) {
      await prisma.purchaseRequisition.update({
        where: { id: prId },
        data: { status: 'CONVERTED_TO_PO' },
      });
    }

    successResponse(res, po, 'PO berhasil dibuat', 201);
  } catch {
    errorResponse(res, 'Gagal membuat PO', 500);
  }
};

// PATCH /api/purchasing/orders/:id/approve
export const approvePurchaseOrder = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const po = await prisma.purchaseOrder.update({
      where: { id: String(req.params.id) },
      data: {
        status: 'APPROVED',
        approvedById: req.user!.userId,
        approvedAt: new Date(),
      },
    });
    successResponse(res, po, 'PO disetujui');
  } catch {
    errorResponse(res, 'Gagal menyetujui PO', 500);
  }
};

// =============================================
// GOODS RECEIPT
// =============================================

// POST /api/purchasing/receipts
export const createGoodsReceipt = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { poId, warehouseId, items, vehicleNo, driverName, notes } = req.body;

    const po = await prisma.purchaseOrder.findUnique({
      where: { id: poId },
      include: { PurchaseOrderItem: true },
    });
    if (!po) {
      errorResponse(res, 'PO tidak ditemukan', 404);
      return;
    }

    const grNo = generateCode('GR');
    const companyId = req.user!.companyId;
    const userId = req.user!.userId;

    type GrItem = {
      poItemId: string; productId: string; quantity: number; uomId: string;
      unitCost?: number; batchNumber?: string; expiryDate?: string; notes?: string;
    };
    const grItems: GrItem[] = items;

    const gr = await prisma.$transaction(async (tx) => {
      // 1. Buat dokumen penerimaan
      const created = await tx.goodsReceipt.create({
        data: {
          poId,
          vendorId: po.vendorId,
          grNo,
          warehouseId,
          vehicleNo,
          driverName,
          notes,
          status: 'PASSED',
          GoodsReceiptItem: {
            create: grItems.map((item) => ({
              poItemId: item.poItemId,
              productId: item.productId,
              quantity: item.quantity,
              uomId: item.uomId,
              unitCost: item.unitCost,
              qcStatus: 'PASSED',
              expiryDate: item.expiryDate ? new Date(item.expiryDate) : undefined,
              notes: item.notes,
            })),
          },
        },
        include: { GoodsReceiptItem: true },
      });

      // 2. Gerakan stok (RECEIPT) + harga rata-rata, akumulasi nilai persediaan
      let totalInventoryValue = 0;
      for (const item of grItems) {
        const { baseQty } = await toBaseQty(tx, item.productId, item.uomId, item.quantity);
        // unitCost pada item adalah biaya per SATUAN BELI → konversi ke per satuan dasar.
        const perUomCost = item.unitCost ?? 0;
        const perBaseCost = baseQty > 0 ? (perUomCost * item.quantity) / baseQty : perUomCost;
        const lineValue = perBaseCost * baseQty;
        totalInventoryValue += lineValue;

        // Batch opsional
        let batchId: string | undefined;
        if (item.batchNumber) {
          const batch = await tx.batch.upsert({
            where: { productId_batchNumber: { productId: item.productId, batchNumber: item.batchNumber } },
            create: {
              productId: item.productId,
              batchNumber: item.batchNumber,
              expiryDate: item.expiryDate ? new Date(item.expiryDate) : undefined,
              supplierId: po.vendorId,
              quantity: 0,
            },
            update: {},
          });
          batchId = batch.id;
        }

        await postStockMovement(tx, {
          productId: item.productId,
          warehouseId,
          batchId,
          uomId: item.uomId,
          quantity: item.quantity,
          movementType: 'RECEIPT',
          unitCost: perBaseCost,
          referenceType: 'GOODS_RECEIPT',
          referenceId: created.id,
          referenceNo: grNo,
          createdById: userId,
        });
      }

      // 3. Jurnal: Dr Persediaan, Cr Utang Usaha (PSAK 14)
      if (totalInventoryValue > 0) {
        const [persediaan, utang] = await Promise.all([
          getAccountId(tx, companyId, ACC.PERSEDIAAN),
          getAccountId(tx, companyId, ACC.UTANG_USAHA),
        ]);
        await postJournal(tx, {
          companyId,
          createdById: userId,
          type: 'PURCHASE',
          transactionDate: new Date(),
          description: `Penerimaan barang ${grNo} (PO ${po.poNo ?? po.id})`,
          referenceType: 'GOODS_RECEIPT',
          referenceId: created.id,
          lines: [
            { coaId: persediaan, debitAmount: totalInventoryValue, description: 'Persediaan masuk' },
            { coaId: utang, creditAmount: totalInventoryValue, description: 'Utang usaha' },
          ],
        });
      }

      return created;
    });

    successResponse(res, gr, 'Penerimaan barang berhasil dibuat & stok diperbarui', 201);
  } catch (error) {
    errorResponse(res, error instanceof Error ? error.message : 'Gagal membuat penerimaan barang', 500);
  }
};

// =============================================
// REORDER POINTS
// =============================================

// GET /api/purchasing/reorder-points
export const getReorderPoints = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const points = await prisma.reorderPoint.findMany({
      where: { companyId: req.user!.companyId, isActive: true },
      include: {
        product: { select: { id: true, code: true, name: true } },
      },
      orderBy: { product: { name: 'asc' } },
    });
    successResponse(res, points);
  } catch {
    errorResponse(res, 'Gagal mengambil data ROP', 500);
  }
};

// POST /api/purchasing/reorder-points/check
// Cek ROP dan buat PR otomatis jika stok < ROP
export const checkReorderPoints = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const rops = await prisma.reorderPoint.findMany({
      where: { companyId: req.user!.companyId, isActive: true },
    });

    let triggered = 0;

    for (const rop of rops) {
      const totalStock = await prisma.stock.aggregate({
        where: {
          productId: rop.productId,
          warehouseId: rop.warehouseId,
          status: 'AVAILABLE',
        },
        _sum: { quantity: true },
      });

      const currentStock = totalStock._sum.quantity || 0;

      if (currentStock <= rop.minStock) {
        // Buat PR otomatis
        const prNo = generateCode('PR-AUTO');
        await prisma.purchaseRequisition.create({
          data: {
            companyId: req.user!.companyId,
            prNo,
            status: 'DRAFT',
            isAutoGenerated: true,
            notes: `Auto-generated dari ROP. Stok saat ini: ${currentStock}, Minimum: ${rop.minStock}`,
            createdById: req.user!.userId,
            PurchaseRequisitionItem: {
              create: [{
                productId: rop.productId,
                quantity: rop.reorderQty,
                uomId: 'base', // TODO: ambil base UoM produk
                warehouseId: rop.warehouseId,
                estimatedPrice: 0,
              }],
            },
          },
        });

        await prisma.reorderPoint.update({
          where: { id: rop.id },
          data: { lastTriggeredAt: new Date() },
        });

        triggered++;
      }
    }

    successResponse(res, { triggered }, `${triggered} PR otomatis berhasil dibuat`);
  } catch {
    errorResponse(res, 'Gagal memeriksa ROP', 500);
  }
};
