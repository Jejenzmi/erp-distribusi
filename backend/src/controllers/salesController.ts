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
import { resolvePrice, resolveOrderPromo } from '../services/pricingService';

// GET /api/sales/orders
export const getSalesOrders = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { status, customerId, startDate, endDate, search } = req.query;

    const where: Record<string, unknown> = { companyId: req.user!.companyId };
    if (status) where.status = String(status);
    if (customerId) where.customerId = String(customerId);
    if (search) {
      where.OR = [
        { soNo: { contains: String(search), mode: 'insensitive' } },
        { customer: { name: { contains: String(search), mode: 'insensitive' } } },
      ];
    }
    if (startDate || endDate) {
      where.orderDate = {
        ...(startDate && { gte: new Date(String(startDate)) }),
        ...(endDate && { lte: new Date(String(endDate)) }),
      };
    }

    const [orders, total] = await Promise.all([
      prisma.salesOrder.findMany({
        where,
        include: {
          customer: { select: { id: true, code: true, name: true } },
          user: { select: { id: true, fullName: true } },
          _count: { select: { SalesOrderItem: true, DeliveryOrder: true } },
        },
        orderBy: { orderDate: 'desc' },
        skip,
        take: limit,
      }),
      prisma.salesOrder.count({ where }),
    ]);

    successResponse(res, orders, 'Data sales order berhasil diambil', 200, buildPaginationMeta(total, page, limit));
  } catch {
    errorResponse(res, 'Gagal mengambil data sales order', 500);
  }
};

// GET /api/sales/orders/:id
export const getSalesOrderById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const order = await prisma.salesOrder.findUnique({
      where: { id: String(req.params.id) },
      include: {
        customer: true,
        SalesOrderItem: { include: { product: { include: { brand: true } } } },
        DeliveryOrder: true,
        Invoice: true,
        user: { select: { id: true, fullName: true } },
      },
    });

    if (!order) {
      errorResponse(res, 'Sales order tidak ditemukan', 404);
      return;
    }

    successResponse(res, order);
  } catch {
    errorResponse(res, 'Gagal mengambil data sales order', 500);
  }
};

// POST /api/sales/orders
export const createSalesOrder = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      customerId, requiredDate, warehouseId,
      items, notes, channel = 'MANUAL', promoCode,
    } = req.body;

    // Cek credit limit pelanggan + tipe (untuk resolusi harga)
    const customer = await prisma.customer.findUnique({ where: { id: customerId }, select: { type: true } });
    const credit = await prisma.customerCredit.findFirst({ where: { customerId } });

    // Hitung total — harga otomatis dari Kontrak/Matriks bila unitPrice tidak diisi
    let subtotal = 0;
    let taxAmount = 0;
    const processedItems = [] as any[];
    for (const item of items as Array<{ productId: string; quantity: number; uomId: string; unitPrice?: number; discountPct?: number; taxPct?: number; notes?: string }>) {
      let unitPrice = item.unitPrice;
      let discountPct = item.discountPct || 0;
      if (unitPrice == null || unitPrice <= 0) {
        const r = await resolvePrice(prisma, {
          companyId: req.user!.companyId, customerId, customerType: customer?.type ?? null,
          productId: item.productId, uomId: item.uomId, qty: item.quantity,
        });
        unitPrice = r.price;
        if (!item.discountPct && r.discountPct) discountPct = r.discountPct;
      }
      const after_discount = unitPrice * item.quantity * (1 - discountPct / 100);
      const tax = after_discount * ((item.taxPct || 11) / 100);
      subtotal += after_discount;
      taxAmount += tax;
      processedItems.push({
        productId: item.productId, quantity: item.quantity, uomId: item.uomId,
        unitPrice, discountPct, taxPct: item.taxPct || 11, lineTotal: after_discount + tax, notes: item.notes,
      });
    }

    // Promo level order (DISCOUNT_PERCENTAGE / DISCOUNT_AMOUNT)
    let discountAmount = 0;
    if (promoCode) {
      const promo = await resolveOrderPromo(prisma, req.user!.companyId, promoCode, subtotal);
      if (promo) discountAmount = promo.discount;
    }

    const totalAmount = subtotal + taxAmount - discountAmount;

    // Cek jika melebihi limit kredit
    if (credit && credit.availableCredit < totalAmount) {
      if (credit.status === 'BLOCKED') {
        errorResponse(res, 'Pelanggan diblokir karena melebihi limit kredit', 400);
        return;
      }
    }

    const soNo = generateCode('SO');

    const order = await prisma.salesOrder.create({
      data: {
        companyId: req.user!.companyId,
        customerId,
        soNo,
        requiredDate: requiredDate ? new Date(requiredDate) : undefined,
        warehouseId,
        subtotal,
        discountAmount,
        taxAmount,
        totalAmount,
        notes,
        channel,
        status: 'DRAFT',
        createdById: req.user!.userId,
        SalesOrderItem: { create: processedItems },
      },
      include: {
        customer: true,
        SalesOrderItem: { include: { product: true } },
      },
    });

    // Update kredit pelanggan
    if (credit) {
      await prisma.customerCredit.update({
        where: { id: credit.id },
        data: {
          usedCredit: { increment: totalAmount },
          availableCredit: { decrement: totalAmount },
        },
      });
    }

    successResponse(res, order, 'Sales order berhasil dibuat', 201);
  } catch (error) {
    errorResponse(res, 'Gagal membuat sales order', 500);
  }
};

// PATCH /api/sales/orders/:id/confirm
export const confirmSalesOrder = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const order = await prisma.salesOrder.update({
      where: { id: String(req.params.id) },
      data: { status: 'CONFIRMED', confirmedAt: new Date() },
    });
    successResponse(res, order, 'Sales order dikonfirmasi');
  } catch {
    errorResponse(res, 'Gagal mengkonfirmasi sales order', 500);
  }
};

// PATCH /api/sales/orders/:id/cancel
export const cancelSalesOrder = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const order = await prisma.salesOrder.findUnique({ where: { id: String(req.params.id) } });
    if (!order) {
      errorResponse(res, 'Order tidak ditemukan', 404);
      return;
    }
    if (!['DRAFT', 'CONFIRMED'].includes(order.status)) {
      errorResponse(res, 'Order tidak bisa dibatalkan pada status ini', 400);
      return;
    }

    await prisma.salesOrder.update({
      where: { id: String(req.params.id) },
      data: { status: 'CANCELLED' },
    });

    successResponse(res, null, 'Sales order dibatalkan');
  } catch {
    errorResponse(res, 'Gagal membatalkan sales order', 500);
  }
};

// =============================================
// CUSTOMERS
// =============================================

// GET /api/sales/customers
export const getCustomers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { search, type } = req.query;

    const where: Record<string, unknown> = {};
    if (search) {
      where.OR = [
        { name: { contains: String(search), mode: 'insensitive' } },
        { code: { contains: String(search), mode: 'insensitive' } },
        { phone: { contains: String(search) } },
      ];
    }
    if (type) where.type = String(type);

    const [customers, total] = await Promise.all([
      prisma.customer.findMany({
        where,
        include: {
          CustomerCredit: true,
          _count: { select: { SalesOrder: true } },
        },
        orderBy: { name: 'asc' },
        skip,
        take: limit,
      }),
      prisma.customer.count({ where }),
    ]);

    successResponse(res, customers, 'Data pelanggan berhasil diambil', 200, buildPaginationMeta(total, page, limit));
  } catch {
    errorResponse(res, 'Gagal mengambil data pelanggan', 500);
  }
};

// POST /api/sales/customers
export const createCustomer = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const data = req.body;
    const customer = await prisma.customer.create({
      data: {
        ...data,
        CustomerCredit: data.creditLimit
          ? {
              create: {
                companyId: req.user!.companyId,
                creditLimit: data.creditLimit,
                usedCredit: 0,
                availableCredit: data.creditLimit,
                lastUpdated: new Date(),
              },
            }
          : undefined,
      },
      include: { CustomerCredit: true },
    });
    successResponse(res, customer, 'Pelanggan berhasil dibuat', 201);
  } catch {
    errorResponse(res, 'Gagal membuat pelanggan', 500);
  }
};

// =============================================
// INVOICES & AR AGING
// =============================================

// GET /api/sales/invoices
export const getInvoices = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { status, customerId } = req.query;

    const where: Record<string, unknown> = { companyId: req.user!.companyId };
    if (status) where.status = String(status);
    if (customerId) where.customerId = String(customerId);

    const [invoices, total] = await Promise.all([
      prisma.invoice.findMany({
        where,
        include: {
          customer: { select: { id: true, code: true, name: true } },
          Payment: true,
        },
        orderBy: { dueDate: 'asc' },
        skip,
        take: limit,
      }),
      prisma.invoice.count({ where }),
    ]);

    successResponse(res, invoices, 'Data faktur berhasil diambil', 200, buildPaginationMeta(total, page, limit));
  } catch {
    errorResponse(res, 'Gagal mengambil data faktur', 500);
  }
};

// GET /api/sales/ar-aging
export const getARAging = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const today = new Date();

    const invoices = await prisma.invoice.findMany({
      where: {
        companyId: req.user!.companyId,
        status: { in: ['ISSUED', 'PARTIAL_PAID', 'OVERDUE'] },
      },
      include: { customer: { select: { id: true, name: true, code: true } } },
    });

    const aging = invoices.map((inv) => {
      const daysOverdue = Math.max(
        0,
        Math.floor((today.getTime() - inv.dueDate.getTime()) / (1000 * 60 * 60 * 24))
      );
      const outstanding = inv.totalAmount - inv.paidAmount;
      let bucket: string;
      if (daysOverdue <= 0) bucket = 'CURRENT';
      else if (daysOverdue <= 30) bucket = '1-30';
      else if (daysOverdue <= 60) bucket = '31-60';
      else if (daysOverdue <= 90) bucket = '61-90';
      else bucket = '91+';

      return {
        customer: inv.customer,
        invoiceNo: inv.invoiceNo,
        invoiceDate: inv.invoiceDate,
        dueDate: inv.dueDate,
        totalAmount: inv.totalAmount,
        paidAmount: inv.paidAmount,
        outstanding,
        daysOverdue,
        bucket,
        status: inv.status,
      };
    });

    // Summary
    const summary = {
      CURRENT: 0, '1-30': 0, '31-60': 0, '61-90': 0, '91+': 0,
    };
    aging.forEach((a) => {
      summary[a.bucket as keyof typeof summary] += a.outstanding;
    });

    successResponse(res, { items: aging, summary });
  } catch {
    errorResponse(res, 'Gagal mengambil data AR aging', 500);
  }
};
