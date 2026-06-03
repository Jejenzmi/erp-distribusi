import { Response } from 'express';
import prisma from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { successResponse, errorResponse, generateCode } from '../utils/helpers';
import { resolvePrice } from '../services/pricingService';

// ===================== MATRIKS HARGA =====================
export const listPricingMatrices = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const rows = await prisma.pricingMatrix.findMany({
      where: { companyId: req.user!.companyId },
      include: { PricingMatrixItem: { include: { product: { select: { code: true, name: true } } } } },
      orderBy: { createdAt: 'desc' },
    });
    successResponse(res, rows);
  } catch { errorResponse(res, 'Gagal mengambil matriks harga', 500); }
};

export const createPricingMatrix = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, customerType, customerId, validFrom, validTo, items } = req.body;
    const row = await prisma.pricingMatrix.create({
      data: {
        companyId: req.user!.companyId, name, customerType: customerType || null, customerId: customerId || null,
        validFrom: validFrom ? new Date(validFrom) : new Date(), validTo: validTo ? new Date(validTo) : null,
        PricingMatrixItem: { create: (items || []).map((it: any) => ({
          productId: it.productId, uomId: it.uomId, minQty: Number(it.minQty) || 1,
          maxQty: it.maxQty != null ? Number(it.maxQty) : null, price: Number(it.price), discountPct: Number(it.discountPct) || 0,
        })) },
      },
      include: { PricingMatrixItem: true },
    });
    successResponse(res, row, 'Matriks harga dibuat', 201);
  } catch (e) { errorResponse(res, e instanceof Error ? e.message : 'Gagal membuat matriks harga', 500); }
};

// ===================== KONTRAK HARGA =====================
export const listContracts = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const rows = await prisma.contractPricing.findMany({
      include: { customer: { select: { code: true, name: true } }, ContractPricingItem: { include: { product: { select: { code: true, name: true } } } } },
      orderBy: { createdAt: 'desc' },
    });
    successResponse(res, rows);
  } catch { errorResponse(res, 'Gagal mengambil kontrak harga', 500); }
};

export const createContract = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { customerId, validFrom, validTo, notes, items } = req.body;
    if (!customerId) { errorResponse(res, 'Pelanggan wajib diisi', 400); return; }
    const row = await prisma.contractPricing.create({
      data: {
        customerId, contractNo: generateCode('CTR'), validFrom: validFrom ? new Date(validFrom) : new Date(),
        validTo: validTo ? new Date(validTo) : null, notes,
        ContractPricingItem: { create: (items || []).map((it: any) => ({
          productId: it.productId, uomId: it.uomId, contractPrice: Number(it.contractPrice),
          maxQtyPerOrder: it.maxQtyPerOrder != null ? Number(it.maxQtyPerOrder) : null,
        })) },
      },
      include: { ContractPricingItem: true },
    });
    successResponse(res, row, 'Kontrak harga dibuat', 201);
  } catch (e) { errorResponse(res, e instanceof Error ? e.message : 'Gagal membuat kontrak harga', 500); }
};

// ===================== PROMOSI =====================
export const listPromotions = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const rows = await prisma.promotion.findMany({
      where: { companyId: req.user!.companyId },
      include: { PromotionItem: true, PromotionReward: true },
      orderBy: { createdAt: 'desc' },
    });
    successResponse(res, rows);
  } catch { errorResponse(res, 'Gagal mengambil promosi', 500); }
};

export const createPromotion = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { code, name, type, validFrom, validTo, minOrderAmount, minQty, maxUsageCount, description, discountPct, discountAmount, freeProductId, freeQty, items } = req.body;
    if (!code || !name || !type) { errorResponse(res, 'Kode, nama, dan tipe promo wajib diisi', 400); return; }
    const row = await prisma.promotion.create({
      data: {
        companyId: req.user!.companyId, code, name, type,
        validFrom: validFrom ? new Date(validFrom) : new Date(), validTo: validTo ? new Date(validTo) : null,
        minOrderAmount: minOrderAmount != null ? Number(minOrderAmount) : null,
        minQty: minQty != null ? Number(minQty) : null,
        maxUsageCount: maxUsageCount != null ? Number(maxUsageCount) : null,
        description,
        PromotionReward: { create: [{ rewardType: type, discountPct: discountPct != null ? Number(discountPct) : null, discountAmount: discountAmount != null ? Number(discountAmount) : null, freeProductId: freeProductId || null, freeQty: freeQty != null ? Number(freeQty) : null }] },
        PromotionItem: { create: (items || []).map((it: any) => ({ productId: it.productId || null, categoryId: it.categoryId || null, minQty: Number(it.minQty) || 1 })) },
      },
      include: { PromotionReward: true, PromotionItem: true },
    });
    successResponse(res, row, 'Promosi dibuat', 201);
  } catch (e) { errorResponse(res, e instanceof Error ? e.message : 'Gagal membuat promosi', 500); }
};

// GET /api/sales/resolve-price?customerId&productId&uomId&qty — dipakai form SO
export const resolvePriceEndpoint = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { customerId, productId, uomId, qty } = req.query;
    if (!productId || !uomId) { errorResponse(res, 'productId & uomId wajib', 400); return; }
    let customerType: string | null = null;
    if (customerId) {
      const c = await prisma.customer.findUnique({ where: { id: String(customerId) }, select: { type: true } });
      customerType = c?.type ?? null;
    }
    const result = await resolvePrice(prisma, {
      companyId: req.user!.companyId, customerId: customerId ? String(customerId) : null, customerType,
      productId: String(productId), uomId: String(uomId), qty: qty ? Number(qty) : 1,
    });
    successResponse(res, result);
  } catch (e) { errorResponse(res, e instanceof Error ? e.message : 'Gagal menghitung harga', 500); }
};
