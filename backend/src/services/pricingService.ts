import { Prisma } from '@prisma/client';

type Db = Prisma.TransactionClient | typeof import('../config/database').default;

export interface PriceQuery {
  companyId: string;
  customerId?: string | null;
  customerType?: string | null;
  productId: string;
  uomId: string;
  qty?: number;
  date?: Date;
}

export interface PriceResult { price: number; discountPct: number; source: string; }

/**
 * Tentukan harga jual efektif untuk satu baris pesanan dengan prioritas:
 *   1. Kontrak Harga (ContractPricing) khusus pelanggan
 *   2. Matriks Harga (PricingMatrix) — paling spesifik: customerId > customerType > umum
 *   3. Harga daftar produk (listPrice)
 */
export async function resolvePrice(db: Db, q: PriceQuery): Promise<PriceResult> {
  const date = q.date ?? new Date();
  const qty = q.qty ?? 1;
  const within = (from: Date, to: Date | null) => from <= date && (!to || to >= date);

  // 1. Kontrak harga pelanggan
  if (q.customerId) {
    const contracts = await db.contractPricing.findMany({
      where: { customerId: q.customerId, isActive: true },
      include: { ContractPricingItem: { where: { productId: q.productId, uomId: q.uomId } } },
    });
    for (const c of contracts) {
      if (within(c.validFrom, c.validTo) && c.ContractPricingItem.length) {
        return { price: c.ContractPricingItem[0].contractPrice, discountPct: 0, source: `Kontrak ${c.contractNo}` };
      }
    }
  }

  // 2. Matriks harga (pilih item paling spesifik & cocok rentang qty)
  const matrices = await db.pricingMatrix.findMany({
    where: { companyId: q.companyId, isActive: true },
    include: { PricingMatrixItem: { where: { productId: q.productId, uomId: q.uomId } } },
  });
  let best: { price: number; discountPct: number; specificity: number; name: string } | null = null;
  for (const m of matrices) {
    if (!within(m.validFrom, m.validTo)) continue;
    // specificity: cocok customerId (2) > customerType (1) > umum (0); skip jika tidak relevan
    let spec = 0;
    if (m.customerId) { if (m.customerId !== q.customerId) continue; spec = 2; }
    else if (m.customerType) { if (m.customerType !== q.customerType) continue; spec = 1; }
    for (const it of m.PricingMatrixItem) {
      if (qty < it.minQty) continue;
      if (it.maxQty != null && qty > it.maxQty) continue;
      if (!best || spec > best.specificity) best = { price: it.price, discountPct: it.discountPct, specificity: spec, name: m.name };
    }
  }
  if (best) return { price: best.price, discountPct: best.discountPct, source: `Matriks ${best.name}` };

  // 3. Harga daftar
  const product = await db.product.findUnique({ where: { id: q.productId }, select: { listPrice: true } });
  return { price: product?.listPrice ?? 0, discountPct: 0, source: 'Harga Daftar' };
}

/** Hitung diskon promo sederhana berdasarkan kode (DISCOUNT_PERCENTAGE / DISCOUNT_AMOUNT). */
export async function resolveOrderPromo(db: Db, companyId: string, code: string, orderSubtotal: number):
  Promise<{ discount: number; promotionId: string; label: string } | null> {
  if (!code) return null;
  const promo = await db.promotion.findFirst({
    where: { companyId, code, isActive: true },
    include: { PromotionReward: true },
  });
  if (!promo) return null;
  const now = new Date();
  if (promo.validFrom > now || (promo.validTo && promo.validTo < now)) return null;
  if (promo.minOrderAmount && orderSubtotal < promo.minOrderAmount) return null;
  if (promo.maxUsageCount && promo.usageCount >= promo.maxUsageCount) return null;

  const reward = promo.PromotionReward[0];
  let discount = 0;
  if (promo.type === 'DISCOUNT_PERCENTAGE') discount = orderSubtotal * ((reward?.discountPct ?? 0) / 100);
  else if (promo.type === 'DISCOUNT_AMOUNT') discount = reward?.discountAmount ?? 0;
  else return null; // tipe lain (BUY_X_GET_Y dll.) dikelola manual

  discount = Math.min(discount, orderSubtotal);
  return { discount, promotionId: promo.id, label: `${promo.code} — ${promo.name}` };
}
