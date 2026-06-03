import { Response } from 'express';
import prisma from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { successResponse, errorResponse } from '../utils/helpers';

// GET /api/reports/dashboard
export const getDashboard = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const startOfYear = new Date(today.getFullYear(), 0, 1);

    const [
      totalProducts,
      activeProducts,
      totalCustomers,
      totalVendors,
      soThisMonth,
      poThisMonth,
      overdueInvoices,
      pendingTransfers,
      expiryAlerts,
      criticalStock,
    ] = await Promise.all([
      prisma.product.count(),
      prisma.product.count({ where: { status: 'ACTIVE' } }),
      prisma.customer.count({ where: { isActive: true } }),
      prisma.vendor.count({ where: { isActive: true } }),
      prisma.salesOrder.aggregate({
        where: { companyId, orderDate: { gte: startOfMonth }, status: { not: 'CANCELLED' } },
        _sum: { totalAmount: true },
        _count: true,
      }),
      prisma.purchaseOrder.aggregate({
        where: { companyId, orderDate: { gte: startOfMonth }, status: { not: 'CANCELLED' } },
        _sum: { totalAmount: true },
        _count: true,
      }),
      prisma.invoice.aggregate({
        where: { companyId, status: { in: ['OVERDUE'] } },
        _sum: { totalAmount: true },
        _count: true,
      }),
      prisma.stockTransfer.count({
        where: { fromCompanyId: companyId, status: { in: ['DRAFT', 'APPROVED'] } },
      }),
      prisma.expiryAlert.count({ where: { isResolved: false, alertLevel: 'CRITICAL' } }),
      prisma.reorderPoint.count({ where: { companyId, isActive: true } }),
    ]);

    const salesTrend = await prisma.salesOrder.groupBy({
      by: ['orderDate'],
      where: { companyId, orderDate: { gte: startOfMonth }, status: { not: 'CANCELLED' } },
      _sum: { totalAmount: true },
      _count: true,
      orderBy: { orderDate: 'asc' },
    });

    const topProducts = await prisma.salesOrderItem.groupBy({
      by: ['productId'],
      where: { salesOrder: { companyId, orderDate: { gte: startOfMonth }, status: { not: 'CANCELLED' } } },
      _sum: { quantity: true, lineTotal: true },
      orderBy: { _sum: { lineTotal: 'desc' } },
      take: 10,
    });

    const topProductsWithDetails = await Promise.all(
      topProducts.map(async (tp) => {
        const product = await prisma.product.findUnique({
          where: { id: tp.productId },
          select: { id: true, code: true, name: true },
        });
        return { ...tp, product };
      })
    );

    const soByStatus = await prisma.salesOrder.groupBy({
      by: ['status'],
      where: { companyId, orderDate: { gte: startOfYear } },
      _count: true,
    });

    successResponse(res, {
      summary: {
        totalProducts, activeProducts, totalCustomers, totalVendors,
        soThisMonth: { count: soThisMonth._count, amount: soThisMonth._sum.totalAmount || 0 },
        poThisMonth: { count: poThisMonth._count, amount: poThisMonth._sum.totalAmount || 0 },
        overdueInvoices: { count: overdueInvoices._count, amount: overdueInvoices._sum.totalAmount || 0 },
        pendingTransfers, expiryAlerts, criticalStock,
      },
      salesTrend,
      topProducts: topProductsWithDetails,
      soByStatus,
    });
  } catch (error) {
    errorResponse(res, 'Gagal mengambil data dashboard', 500);
  }
};

// GET /api/reports/inventory-valuation
export const getInventoryValuation = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { warehouseId } = req.query;

    const where: Record<string, unknown> = { status: 'AVAILABLE', quantity: { gt: 0 } };
    if (warehouseId) where.warehouseId = String(warehouseId);

    // Group by product + warehouse to sum quantities
    const stocks = await prisma.stock.findMany({
      where,
      include: {
        product: {
          select: {
            id: true, code: true, name: true, standardCost: true,
            productCategory: { select: { id: true, name: true } },
          },
        },
        warehouse: { select: { id: true, name: true } },
      },
    });

    // Aggregate by product + warehouse
    const grouped: Record<string, { product: any; warehouse: any; totalQty: number; totalValue: number }> = {};

    for (const s of stocks) {
      const key = `${s.productId}::${s.warehouseId}`;
      if (!grouped[key]) {
        grouped[key] = {
          product: {
            id: s.product.id,
            code: s.product.code,
            name: s.product.name,
            category: s.product.productCategory,
            standardCost: s.product.standardCost,
          },
          warehouse: s.warehouse,
          totalQty: 0,
          totalValue: 0,
        };
      }
      grouped[key].totalQty += s.quantity;
      grouped[key].totalValue += s.quantity * s.product.standardCost;
    }

    const valuation = Object.values(grouped).map(g => ({
      ...g,
      avgCost: g.product.standardCost,
    }));

    const totalValue = valuation.reduce((sum, v) => sum + v.totalValue, 0);

    successResponse(res, valuation, `Valuasi inventori — total ${valuation.length} SKU, nilai Rp ${totalValue.toLocaleString('id-ID')}`);
  } catch (error) {
    console.error(error);
    errorResponse(res, 'Gagal mengambil valuasi inventori', 500);
  }
};

// GET /api/reports/slow-moving
export const getSlowMovingReport = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { warehouseId, days = '90' } = req.query;
    const thresholdDate = new Date();
    thresholdDate.setDate(thresholdDate.getDate() - parseInt(String(days)));

    const where: Record<string, unknown> = { status: 'AVAILABLE', quantity: { gt: 0 } };
    if (warehouseId) where.warehouseId = String(warehouseId);

    const stocks = await prisma.stock.findMany({
      where,
      include: {
        product: {
          select: {
            id: true, code: true, name: true, standardCost: true,
            productCategory: { select: { name: true } },
          },
        },
        warehouse: { select: { id: true, name: true } },
      },
    });

    const slowMoving = [];
    for (const stock of stocks) {
      const lastMovement = await prisma.stockMovement.findFirst({
        where: { productId: stock.productId, warehouseId: stock.warehouseId },
        orderBy: { createdAt: 'desc' },
      });

      const lastDate = lastMovement?.createdAt || null;
      const noMoveThreshold = !lastDate || lastDate <= thresholdDate;

      if (noMoveThreshold) {
        const daysSinceLastMove = lastDate
          ? Math.floor((Date.now() - lastDate.getTime()) / (1000 * 60 * 60 * 24))
          : 999;

        slowMoving.push({
          product: {
            id: stock.product.id,
            code: stock.product.code,
            name: stock.product.name,
            category: stock.product.productCategory,
          },
          warehouse: stock.warehouse,
          currentQty: stock.quantity,
          lastMovement: lastDate ? lastDate.toISOString() : null,
          daysSinceLastMove,
          stockValue: stock.quantity * stock.product.standardCost,
          suggestion: daysSinceLastMove > 180 ? 'WRITE_OFF' : daysSinceLastMove > 90 ? 'PROMOTION' : 'MONITOR',
        });
      }
    }

    successResponse(res, slowMoving.sort((a, b) => b.daysSinceLastMove - a.daysSinceLastMove));
  } catch (error) {
    console.error(error);
    errorResponse(res, 'Gagal mengambil laporan slow-moving', 500);
  }
};

// GET /api/reports/stock-turnover
export const getStockTurnover = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { months = '12' } = req.query;
    const monthsNum = parseInt(String(months));
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - monthsNum);

    const sold = await prisma.salesOrderItem.groupBy({
      by: ['productId'],
      where: {
        salesOrder: {
          orderDate: { gte: startDate },
          status: { not: 'CANCELLED' },
        },
      },
      _sum: { quantity: true, lineTotal: true },
      orderBy: { _sum: { lineTotal: 'desc' } },
    });

    const result = await Promise.all(
      sold.map(async (item) => {
        const product = await prisma.product.findUnique({
          where: { id: item.productId },
          select: {
            id: true, code: true, name: true, standardCost: true,
            productCategory: { select: { name: true } },
          },
        });

        const stockAgg = await prisma.stock.aggregate({
          where: { productId: item.productId, status: 'AVAILABLE' },
          _sum: { quantity: true },
          _avg: { quantity: true },
        });

        const soldQty = item._sum.quantity || 0;
        const avgStock = stockAgg._avg.quantity || 0;
        const cogs = soldQty * (product?.standardCost || 0);
        const avgInventoryValue = avgStock * (product?.standardCost || 0);
        const turnoverRatio = avgInventoryValue > 0 ? cogs / avgInventoryValue : soldQty > 0 ? 12 : 0;
        const daysSalesInventory = turnoverRatio > 0 ? (365 / turnoverRatio) : 0;

        return {
          product,
          soldQty,
          avgStock: Math.round(avgStock),
          turnoverRatio: parseFloat(turnoverRatio.toFixed(2)),
          daysSalesInventory: parseFloat(daysSalesInventory.toFixed(1)),
        };
      })
    );

    // Also include products with stock but no sales (turnover = 0)
    const soldProductIds = sold.map(s => s.productId);
    const noSaleStocks = await prisma.stock.findMany({
      where: { status: 'AVAILABLE', quantity: { gt: 0 }, productId: { notIn: soldProductIds } },
      include: {
        product: {
          select: {
            id: true, code: true, name: true, standardCost: true,
            productCategory: { select: { name: true } },
          },
        },
      },
      distinct: ['productId'],
    });

    for (const s of noSaleStocks) {
      result.push({
        product: s.product,
        soldQty: 0,
        avgStock: Math.round(s.quantity),
        turnoverRatio: 0,
        daysSalesInventory: 0,
      });
    }

    successResponse(res, result.sort((a, b) => b.turnoverRatio - a.turnoverRatio));
  } catch (error) {
    console.error(error);
    errorResponse(res, 'Gagal mengambil laporan turnover', 500);
  }
};
