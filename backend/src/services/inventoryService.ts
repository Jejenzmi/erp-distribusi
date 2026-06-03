import { Prisma, MovementType } from '@prisma/client';

/**
 * Layanan persediaan: konversi satuan (UoM) ke satuan dasar dan pencatatan
 * gerakan stok yang konsisten antara saldo (Stock) dan buku besar (StockMovement).
 *
 * Akar masalah "stok selisih" sebelumnya: tidak ada satu pun transaksi yang
 * menulis StockMovement atau memutakhirkan Stock.quantity. Semua gerakan stok
 * kini WAJIB lewat postStockMovement() agar saldo & ledger selalu sinkron.
 */

type Tx = Prisma.TransactionClient;

/** Arah gerakan: apakah menambah (+) atau mengurangi (-) saldo stok. */
const ADD_TYPES: MovementType[] = ['RECEIPT', 'TRANSFER_IN', 'ADJUSTMENT_ADD', 'RETURN_IN'];
const SUB_TYPES: MovementType[] = ['ISSUE', 'TRANSFER_OUT', 'ADJUSTMENT_SUB', 'RETURN_OUT'];

/**
 * Konversi kuantitas dari satuan tertentu (mis. DUS) ke satuan dasar produk
 * (mis. PCS) memakai ProductUom.conversionFactor.
 * conversionFactor = jumlah satuan dasar per 1 satuan jual (1 DUS = 24 PCS → 24).
 */
export async function toBaseQty(
  tx: Tx,
  productId: string,
  uomId: string,
  qty: number,
): Promise<{ baseQty: number; baseUomId: string; factor: number }> {
  const product = await tx.product.findUnique({
    where: { id: productId },
    select: { baseUoMId: true },
  });
  if (!product) throw new Error(`Produk ${productId} tidak ditemukan`);

  // Satuan yang dipakai sudah satuan dasar → faktor 1.
  if (uomId === product.baseUoMId) {
    return { baseQty: qty, baseUomId: product.baseUoMId, factor: 1 };
  }

  const pu = await tx.productUom.findUnique({
    where: { productId_uomId: { productId, uomId } },
    select: { conversionFactor: true, baseUomId: true, isActive: true },
  });
  if (!pu || !pu.isActive) {
    throw new Error(`Satuan jual tidak terdaftar/aktif untuk produk ini (uomId=${uomId})`);
  }

  return {
    baseQty: qty * pu.conversionFactor,
    baseUomId: pu.baseUomId,
    factor: pu.conversionFactor,
  };
}

export interface StockMovementInput {
  productId: string;
  warehouseId: string;
  uomId: string;
  /** Kuantitas dalam satuan `uomId` (mis. jumlah DUS). Selalu positif. */
  quantity: number;
  movementType: MovementType;
  createdById: string;
  binId?: string | null;
  zoneId?: string | null;
  batchId?: string | null;
  /** Biaya per satuan DASAR. Untuk RECEIPT dipakai update average cost. */
  unitCost?: number | null;
  referenceType?: string;
  referenceId?: string;
  referenceNo?: string;
  notes?: string;
  /** Izinkan saldo negatif (default false → tolak jika stok tak cukup). */
  allowNegative?: boolean;
}

/**
 * Catat satu gerakan stok secara transaksional:
 *  1. konversi ke satuan dasar,
 *  2. mutakhirkan saldo Stock (buat baris jika belum ada),
 *  3. tulis baris StockMovement (ledger),
 *  4. untuk penerimaan (RECEIPT) mutakhirkan harga rata-rata (PSAK 14).
 *
 * Mengembalikan baseQty (qty satuan dasar) dan unitCost efektif (HPP/average)
 * agar pemanggil bisa membuat jurnal akuntansi dengan nilai yang benar.
 */
export async function postStockMovement(tx: Tx, input: StockMovementInput) {
  const {
    productId, warehouseId, uomId, quantity, movementType, createdById,
    binId = null, zoneId = null, batchId = null, unitCost = null,
    referenceType, referenceId, referenceNo, notes, allowNegative = false,
  } = input;

  if (quantity <= 0) throw new Error('Kuantitas gerakan stok harus > 0');

  const product = await tx.product.findUnique({
    where: { id: productId },
    select: { id: true, baseUoMId: true, standardCost: true },
  });
  if (!product) throw new Error(`Produk ${productId} tidak ditemukan`);

  const { baseQty, baseUomId } = await toBaseQty(tx, productId, uomId, quantity);

  const isAdd = ADD_TYPES.includes(movementType);
  const isSub = SUB_TYPES.includes(movementType);
  if (!isAdd && !isSub) {
    throw new Error(`MovementType ${movementType} tidak didukung untuk saldo stok`);
  }
  const delta = isAdd ? baseQty : -baseQty;

  // Cari baris saldo. Kolom unik mengandung NULL (bin/batch) sehingga upsert
  // tidak andal — pakai findFirst lalu update/create.
  const existing = await tx.stock.findFirst({
    where: { warehouseId, productId, binId, batchId, status: 'AVAILABLE' },
  });

  const currentQty = existing?.quantity ?? 0;
  const newQty = currentQty + delta;
  if (!allowNegative && newQty < 0) {
    throw new Error(
      `Stok tidak mencukupi: tersedia ${currentQty}, diminta ${baseQty} (satuan dasar)`,
    );
  }

  if (existing) {
    await tx.stock.update({ where: { id: existing.id }, data: { quantity: newQty } });
  } else {
    await tx.stock.create({
      data: { warehouseId, productId, binId, zoneId, batchId, quantity: newQty, status: 'AVAILABLE' },
    });
  }

  // Sinkronkan saldo batch bila batch dilacak.
  if (batchId) {
    await tx.batch.update({
      where: { id: batchId },
      data: { quantity: { increment: delta } },
    });
  }

  // Harga rata-rata bergerak (moving average) saat penerimaan.
  let effectiveUnitCost = unitCost ?? product.standardCost;
  if (movementType === 'RECEIPT' && unitCost != null && unitCost > 0) {
    const oldTotalQty = currentQty; // saldo seluruh gudang idealnya, disederhanakan ke baris ini
    const oldValue = oldTotalQty * product.standardCost;
    const newValue = baseQty * unitCost;
    const denom = oldTotalQty + baseQty;
    const avg = denom > 0 ? (oldValue + newValue) / denom : unitCost;
    effectiveUnitCost = avg;
    await tx.product.update({ where: { id: productId }, data: { standardCost: avg } });
  }

  await tx.stockMovement.create({
    data: {
      productId,
      warehouseId,
      batchId,
      movementType,
      quantity: baseQty, // disimpan dalam satuan DASAR agar ledger konsisten
      uomId: baseUomId,
      unitCost: effectiveUnitCost,
      referenceType,
      referenceId,
      referenceNo,
      notes,
      createdById,
    },
  });

  return { baseQty, baseUomId, unitCost: effectiveUnitCost, delta };
}
