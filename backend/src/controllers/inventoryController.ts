import { Response } from 'express';
import prisma from '../config/database';
import { AuthRequest } from '../middleware/auth';
import {
  successResponse,
  errorResponse,
  getPaginationParams,
  buildPaginationMeta,
  generateCode,
  getDaysToExpiry,
  getAlertLevel,
} from '../utils/helpers';
import { postStockMovement } from '../services/inventoryService';
import { postJournal, getAccountId, ACC } from '../services/accountingService';

// =============================================
// STOCK OVERVIEW
// =============================================

// GET /api/inventory/stocks
export const getStocks = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { warehouseId, productId, status, search } = req.query;

    const where: Record<string, unknown> = {};
    // Filter by company's warehouses
    where.warehouse = { companyId: req.user!.companyId };
    if (warehouseId) where.warehouseId = String(warehouseId);
    if (productId) where.productId = String(productId);
    if (status) where.status = String(status);
    if (search) {
      where.product = {
        OR: [
          { name: { contains: String(search), mode: 'insensitive' } },
          { code: { contains: String(search), mode: 'insensitive' } },
        ],
      };
    }

    const [stocks, total] = await Promise.all([
      prisma.stock.findMany({
        where,
        include: {
          product: { select: { id: true, code: true, name: true, barcode: true } },
          warehouse: { select: { id: true, code: true, name: true } },
          warehouseZone: { select: { id: true, code: true, name: true } },
          bin: { select: { id: true, code: true } },
          batch: { select: { id: true, batchNumber: true, expiryDate: true } },
        },
        orderBy: [{ warehouse: { name: 'asc' } }, { product: { name: 'asc' } }],
        skip,
        take: limit,
      }),
      prisma.stock.count({ where }),
    ]);

    successResponse(res, stocks, 'Data stok berhasil diambil', 200, buildPaginationMeta(total, page, limit));
  } catch {
    errorResponse(res, 'Gagal mengambil data stok', 500);
  }
};

// GET /api/inventory/movements
export const getStockMovements = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { productId, warehouseId, movementType, startDate, endDate } = req.query;

    const where: Record<string, unknown> = {};
    if (productId) where.productId = String(productId);
    if (warehouseId) where.warehouseId = String(warehouseId);
    if (movementType) where.movementType = String(movementType);
    if (startDate || endDate) {
      where.createdAt = {
        ...(startDate && { gte: new Date(String(startDate)) }),
        ...(endDate && { lte: new Date(String(endDate)) }),
      };
    }

    const [movements, total] = await Promise.all([
      prisma.stockMovement.findMany({
        where,
        include: {
          product: { select: { id: true, code: true, name: true } },
          user: { select: { id: true, fullName: true } },
          batch: { select: { id: true, batchNumber: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.stockMovement.count({ where }),
    ]);

    successResponse(res, movements, 'Data mutasi stok berhasil diambil', 200, buildPaginationMeta(total, page, limit));
  } catch {
    errorResponse(res, 'Gagal mengambil data mutasi stok', 500);
  }
};

// =============================================
// STOCK TRANSFER (INTER-BRANCH)
// =============================================

// GET /api/inventory/transfers
export const getTransfers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { status } = req.query;

    const where: Record<string, unknown> = {};
    if (status) where.status = String(status);

    const [transfers, total] = await Promise.all([
      prisma.stockTransfer.findMany({
        where,
        include: {
          companies_stock_transfers_fromCompanyIdTocompanies: { select: { id: true, name: true, code: true } },
          companies_stock_transfers_toCompanyIdTocompanies: { select: { id: true, name: true, code: true } },
          warehouses_stock_transfers_fromWarehouseIdTowarehouses: { select: { id: true, name: true } },
          warehouses_stock_transfers_toWarehouseIdTowarehouses: { select: { id: true, name: true } },
          users_stock_transfers_createdByIdTousers: { select: { id: true, fullName: true } },
          StockTransferItem: { include: { product: { select: { id: true, code: true, name: true } } } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.stockTransfer.count({ where }),
    ]);

    successResponse(res, transfers, 'Data transfer stok berhasil diambil', 200, buildPaginationMeta(total, page, limit));
  } catch {
    errorResponse(res, 'Gagal mengambil data transfer stok', 500);
  }
};

// POST /api/inventory/transfers
export const createTransfer = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { fromCompanyId, toCompanyId, fromWarehouseId, toWarehouseId, items, reason } = req.body;

    const transferNo = generateCode('TRF');

    const transfer = await prisma.stockTransfer.create({
      data: {
        transferNo,
        fromCompanyId,
        toCompanyId,
        fromWarehouseId,
        toWarehouseId,
        reason,
        status: 'DRAFT',
        createdById: req.user!.userId,
        StockTransferItem: {
          create: items.map((item: {
            productId: string;
            requestQty: number;
            uomId: string;
            batchId?: string;
            notes?: string;
          }) => ({
            productId: item.productId,
            requestQty: item.requestQty,
            uomId: item.uomId,
            batchId: item.batchId,
            notes: item.notes,
          })),
        },
      },
      include: { StockTransferItem: { include: { product: true } } },
    });

    successResponse(res, transfer, 'Transfer stok berhasil dibuat', 201);
  } catch {
    errorResponse(res, 'Gagal membuat transfer stok', 500);
  }
};

// PATCH /api/inventory/transfers/:id/approve
export const approveTransfer = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const transfer = await prisma.stockTransfer.update({
      where: { id: String(req.params.id) },
      data: {
        status: 'APPROVED',
        approvedById: req.user!.userId,
        approvedAt: new Date(),
      },
    });
    successResponse(res, transfer, 'Transfer disetujui');
  } catch {
    errorResponse(res, 'Gagal menyetujui transfer', 500);
  }
};

// =============================================
// CYCLE COUNTING
// =============================================

// GET /api/inventory/cycle-counts
export const getCycleCounts = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);

    const [counts, total] = await Promise.all([
      prisma.cycleCounting.findMany({
        include: {
          warehouse: { select: { id: true, name: true, code: true } },
          user: { select: { id: true, fullName: true } },
          _count: { select: { CycleCountItem: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.cycleCounting.count(),
    ]);

    successResponse(res, counts, 'Data cycle count berhasil diambil', 200, buildPaginationMeta(total, page, limit));
  } catch {
    errorResponse(res, 'Gagal mengambil data cycle count', 500);
  }
};

// POST /api/inventory/cycle-counts
export const createCycleCount = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { warehouseId, abcClass, productIds } = req.body;

    const countingNo = generateCode('OPN');

    // Ambil stok saat ini untuk produk yang dicounting
    const stocks = await prisma.stock.findMany({
      where: {
        warehouseId,
        productId: { in: productIds },
        status: 'AVAILABLE',
      },
    });

    const counting = await prisma.cycleCounting.create({
      data: {
        companyId: req.user!.companyId,
        warehouseId,
        countingNo,
        abcClass,
        status: 'DRAFT',
        countedById: req.user!.userId,
        CycleCountItem: {
          create: stocks.map((stock) => ({
            productId: stock.productId,
            batchId: stock.batchId,
            binId: stock.binId,
            systemQty: stock.quantity,
          })),
        },
      },
      include: { CycleCountItem: { include: { product: true } } },
    });

    successResponse(res, counting, 'Cycle count berhasil dibuat', 201);
  } catch {
    errorResponse(res, 'Gagal membuat cycle count', 500);
  }
};

// =============================================
// EXPIRY ALERTS
// =============================================

// GET /api/inventory/expiry-alerts
export const getExpiryAlerts = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { isResolved, alertLevel } = req.query;

    const where: Record<string, unknown> = {};
    if (isResolved !== undefined) where.isResolved = isResolved === 'true';
    if (alertLevel) where.alertLevel = String(alertLevel);

    const alerts = await prisma.expiryAlert.findMany({
      where,
      include: {
        product: { select: { id: true, code: true, name: true } },
        batch: { select: { id: true, batchNumber: true, expiryDate: true } },
      },
      orderBy: { expiryDate: 'asc' },
    });

    successResponse(res, alerts, 'Data expiry alert berhasil diambil');
  } catch {
    errorResponse(res, 'Gagal mengambil data expiry alert', 500);
  }
};

// POST /api/inventory/expiry-alerts/scan
// Scan otomatis batch yang mendekati expiry
export const scanExpiryAlerts = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const today = new Date();
    const thresholds = [30, 90, 180]; // Hari sebelum expiry untuk CRITICAL, WARNING, INFO

    let created = 0;

    for (const threshold of thresholds) {
      const alertDate = new Date(today);
      alertDate.setDate(alertDate.getDate() + threshold);

      const batches = await prisma.batch.findMany({
        where: {
          expiryDate: { lte: alertDate, gte: today },
        },
        include: { Stock: true },
      });

      for (const batch of batches) {
        if (!batch.expiryDate) continue;
        const daysToExpiry = getDaysToExpiry(batch.expiryDate);
        const alertLevel = getAlertLevel(daysToExpiry);

        for (const stock of batch.Stock) {
          if (stock.quantity <= 0) continue;

          const existing = await prisma.expiryAlert.findFirst({
            where: {
              batchId: batch.id,
              warehouseId: stock.warehouseId,
              isResolved: false,
            },
          });

          if (!existing) {
            await prisma.expiryAlert.create({
              data: {
                productId: batch.productId,
                batchId: batch.id,
                warehouseId: stock.warehouseId,
                expiryDate: batch.expiryDate,
                quantity: stock.quantity,
                daysToExpiry,
                alertLevel,
              },
            });
            created++;
          }
        }
      }
    }

    successResponse(res, { created }, `Scan selesai, ${created} alert baru dibuat`);
  } catch {
    errorResponse(res, 'Gagal memindai expiry alert', 500);
  }
};

// =============================================
// INVENTORY ADJUSTMENT
// =============================================

// POST /api/inventory/adjustments
export const createAdjustment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { warehouseId, reason, items } = req.body;
    const adjustmentNo = generateCode('ADJ');
    const companyId = req.user!.companyId;
    const userId = req.user!.userId;

    type AdjItem = { productId: string; binId?: string; adjustmentQty: number; reason?: string };
    const adjItems: AdjItem[] = items;

    const adjustment = await prisma.$transaction(async (tx) => {
      const created = await tx.inventoryAdjustment.create({
        data: {
          companyId,
          adjustmentNo,
          warehouseId,
          reason,
          status: 'APPROVED',
          approvedAt: new Date(),
          createdById: userId,
          InventoryAdjustmentItem: {
            create: adjItems.map((item) => ({
              productId: item.productId,
              binId: item.binId,
              adjustmentQty: item.adjustmentQty,
              reason: item.reason,
            })),
          },
        },
        include: { InventoryAdjustmentItem: { include: { product: true } } },
      });

      // Terapkan gerakan stok (satuan dasar) + akumulasi nilai selisih.
      let netValue = 0; // + berarti stok bertambah (gain), - berkurang (loss)
      for (const item of adjItems) {
        if (!item.adjustmentQty) continue;
        const product = await tx.product.findUnique({
          where: { id: item.productId },
          select: { baseUoMId: true, standardCost: true },
        });
        if (!product) throw new Error(`Produk ${item.productId} tidak ditemukan`);

        const isAdd = item.adjustmentQty > 0;
        await postStockMovement(tx, {
          productId: item.productId,
          warehouseId,
          binId: item.binId,
          uomId: product.baseUoMId,
          quantity: Math.abs(item.adjustmentQty),
          movementType: isAdd ? 'ADJUSTMENT_ADD' : 'ADJUSTMENT_SUB',
          referenceType: 'INVENTORY_ADJUSTMENT',
          referenceId: created.id,
          referenceNo: adjustmentNo,
          notes: item.reason,
          createdById: userId,
        });
        netValue += item.adjustmentQty * product.standardCost;
      }

      // Jurnal selisih persediaan: gain → Dr Persediaan / Cr HPP, loss → kebalikannya.
      if (Math.abs(netValue) > 0.01) {
        const [persediaan, hpp] = await Promise.all([
          getAccountId(tx, companyId, ACC.PERSEDIAAN),
          getAccountId(tx, companyId, ACC.HPP),
        ]);
        const val = Math.abs(netValue);
        const lines = netValue > 0
          ? [
              { coaId: persediaan, debitAmount: val, description: 'Selisih stok lebih' },
              { coaId: hpp, creditAmount: val, description: 'Koreksi HPP' },
            ]
          : [
              { coaId: hpp, debitAmount: val, description: 'Selisih stok kurang' },
              { coaId: persediaan, creditAmount: val, description: 'Persediaan berkurang' },
            ];
        await postJournal(tx, {
          companyId,
          createdById: userId,
          type: 'ADJUSTMENT',
          transactionDate: new Date(),
          description: `Penyesuaian stok ${adjustmentNo}: ${reason ?? ''}`.trim(),
          referenceType: 'INVENTORY_ADJUSTMENT',
          referenceId: created.id,
          lines,
        });
      }

      return created;
    });

    successResponse(res, adjustment, 'Penyesuaian stok berhasil diterapkan & stok diperbarui', 201);
  } catch (error) {
    errorResponse(res, error instanceof Error ? error.message : 'Gagal membuat penyesuaian stok', 500);
  }
};
