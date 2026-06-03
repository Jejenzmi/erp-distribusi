/**
 * Seed TERARAH untuk basis data ERP-DISTRIBUTION yang sudah berisi 182 produk
 * (kode DBM-*) namun belum punya gudang, satuan jual (ProductUom), atau saldo
 * stok awal. Script ini IDEMPOTEN — aman dijalankan berulang.
 *
 * Jalankan: npx ts-node prisma/seedDistribution.ts
 *
 * Yang dibuat:
 *  1. 2 gudang untuk perusahaan utama (HQ)
 *  2. Satuan jual per produk: DUS (1 dus = 24 base) & KARTON (1 ktn = 144 base)
 *  3. Saldo stok awal (opening balance) di gudang utama — tanpa jurnal,
 *     murni snapshot pembuka. Gerakan stok berikutnya (GR/POD/adjustment)
 *     yang akan menjaga sinkronisasi dengan buku besar.
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const DUS_FACTOR = 24;   // 1 DUS = 24 satuan dasar
const KTN_FACTOR = 144;  // 1 KARTON = 144 satuan dasar (6 dus)
const OPENING_QTY = 240; // saldo awal per produk di gudang utama (satuan dasar)

async function main() {
  console.log('🌱 Seed terarah ERP-DISTRIBUTION (gudang + satuan jual + stok awal)...');

  const company = await prisma.company.findFirst({ orderBy: { createdAt: 'asc' }, select: { id: true, code: true, name: true } });
  if (!company) throw new Error('Tidak ada perusahaan. Hentikan.');
  console.log(`   Perusahaan: ${company.code} - ${company.name}`);

  // 1. GUDANG ---------------------------------------------------------------
  const whMain = await prisma.warehouse.upsert({
    where: { code: 'GD-JKT' },
    update: {},
    create: { companyId: company.id, code: 'GD-JKT', name: 'Gudang Pusat Jakarta', city: 'Jakarta', address: 'Jl. Distribusi Utama No. 1' },
  });
  const whBdg = await prisma.warehouse.upsert({
    where: { code: 'GD-BDG' },
    update: {},
    create: { companyId: company.id, code: 'GD-BDG', name: 'Gudang Cabang Bandung', city: 'Bandung', address: 'Jl. Cabang No. 2' },
  });
  console.log(`✅ Gudang siap: ${whMain.code}, ${whBdg.code}`);

  // Master satuan jual
  const dus = await prisma.unitOfMeasure.findUnique({ where: { code: 'DUS' }, select: { id: true } });
  const ktn = await prisma.unitOfMeasure.findUnique({ where: { code: 'KTN' }, select: { id: true } });
  if (!dus || !ktn) throw new Error('Master UoM DUS/KTN tidak ditemukan.');

  // 2 & 3. SATUAN JUAL + STOK AWAL per produk -------------------------------
  const products = await prisma.product.findMany({ select: { id: true, code: true, baseUoMId: true } });
  let uomCreated = 0;
  let stockCreated = 0;

  for (const p of products) {
    // Satuan jual DUS (lewati bila base unit-nya memang DUS, mustahil di sini)
    if (p.baseUoMId !== dus.id) {
      const r = await prisma.productUom.upsert({
        where: { productId_uomId: { productId: p.id, uomId: dus.id } },
        update: {},
        create: { productId: p.id, uomId: dus.id, baseUomId: p.baseUoMId, conversionFactor: DUS_FACTOR, isActive: true },
      });
      if (r) uomCreated++;
    }
    // Satuan jual KARTON
    if (p.baseUoMId !== ktn.id) {
      await prisma.productUom.upsert({
        where: { productId_uomId: { productId: p.id, uomId: ktn.id } },
        update: {},
        create: { productId: p.id, uomId: ktn.id, baseUomId: p.baseUoMId, conversionFactor: KTN_FACTOR, isActive: true },
      });
    }

    // Stok awal di gudang utama (opening balance, tanpa jurnal)
    const existing = await prisma.stock.findFirst({
      where: { warehouseId: whMain.id, productId: p.id, binId: null, batchId: null, status: 'AVAILABLE' },
      select: { id: true },
    });
    if (!existing) {
      await prisma.stock.create({
        data: { warehouseId: whMain.id, productId: p.id, quantity: OPENING_QTY, status: 'AVAILABLE' },
      });
      stockCreated++;
    }
  }

  console.log(`✅ Satuan jual dibuat/diverifikasi untuk ${products.length} produk (DUS=${DUS_FACTOR}, KARTON=${KTN_FACTOR})`);
  console.log(`✅ Stok awal dibuat untuk ${stockCreated} produk @ ${OPENING_QTY} (satuan dasar) di ${whMain.code}`);

  // 4. JURNAL SALDO PEMBUKA PERSEDIAAN -------------------------------------
  // Selaraskan saldo GL akun Persediaan dengan NILAI FISIK stok yang di-seed,
  // agar tidak ada "selisih" antara buku besar dan stok gudang.
  await reconcileOpeningInventory(company.id);

  console.log('🎉 Seed terarah selesai.');
}

/** Cari id akun COA berdasarkan kandidat kode (skema DB aktif / seed lama). */
async function findAccount(companyId: string, codes: string[]): Promise<string | null> {
  for (const code of codes) {
    const a = await prisma.chartOfAccount.findUnique({ where: { companyId_code: { companyId, code } }, select: { id: true } });
    if (a) return a.id;
  }
  return null;
}

async function reconcileOpeningInventory(companyId: string) {
  const persediaanId = await findAccount(companyId, ['1301', '1300', '1130']);
  const ekuitasId = await findAccount(companyId, ['3102', '3200', '3101']); // Laba Ditahan / Modal
  if (!persediaanId || !ekuitasId) { console.log('⚠️  Akun Persediaan/Ekuitas tidak ditemukan — lewati jurnal saldo pembuka.'); return; }

  // Idempoten: lewati bila jurnal saldo pembuka stok sudah ada.
  const existing = await prisma.journalEntry.findFirst({ where: { companyId, referenceType: 'OPENING_STOCK' } });
  if (existing) { console.log('ℹ️  Jurnal saldo pembuka stok sudah ada — dilewati.'); return; }

  // Nilai fisik persediaan = Σ(qty AVAILABLE × standardCost).
  const stocks = await prisma.stock.findMany({ where: { status: 'AVAILABLE' }, select: { quantity: true, product: { select: { standardCost: true } } } });
  const physicalValue = Math.round(stocks.reduce((s, x) => s + x.quantity * (x.product.standardCost || 0), 0));

  // Saldo GL Persediaan saat ini (dari jurnal ter-posting).
  const lines = await prisma.journalEntryLine.findMany({
    where: { coaId: persediaanId, journalEntry: { isPosted: true } },
    select: { debitAmount: true, creditAmount: true },
  });
  const glBalance = lines.reduce((s, l) => s + l.debitAmount - l.creditAmount, 0);

  const delta = physicalValue - glBalance;
  if (Math.abs(delta) < 1) { console.log(`ℹ️  GL Persediaan sudah sesuai fisik (Rp ${physicalValue.toLocaleString('id-ID')}).`); return; }

  const count = await prisma.journalEntry.count({ where: { companyId } });
  const journalNo = `JE/OPEN-STOCK/${String(count + 1).padStart(5, '0')}`;
  const val = Math.abs(delta);
  // delta > 0 → fisik > GL: Dr Persediaan / Cr Laba Ditahan. delta < 0 → kebalikannya.
  const lineData = delta > 0
    ? [{ coaId: persediaanId, debitAmount: val, creditAmount: 0 }, { coaId: ekuitasId, debitAmount: 0, creditAmount: val }]
    : [{ coaId: ekuitasId, debitAmount: val, creditAmount: 0 }, { coaId: persediaanId, debitAmount: 0, creditAmount: val }];

  await prisma.journalEntry.create({
    data: {
      companyId,
      journalNo,
      type: 'OPENING',
      referenceType: 'OPENING_STOCK',
      transactionDate: new Date('2026-01-01'),
      description: 'Saldo pembuka persediaan — penyelarasan GL ke nilai stok fisik',
      totalDebit: val, totalCredit: val,
      isPosted: true, postedAt: new Date('2026-01-01'),
      createdById: (await prisma.user.findFirst({ select: { id: true } }))!.id,
      JournalEntryLine: { create: lineData.map(l => ({ ...l, description: 'Penyelarasan saldo pembuka persediaan' })) },
    },
  });
  console.log(`✅ Jurnal saldo pembuka persediaan dibuat: fisik Rp ${physicalValue.toLocaleString('id-ID')} vs GL Rp ${glBalance.toLocaleString('id-ID')} → selisih Rp ${delta.toLocaleString('id-ID')} (${journalNo}).`);
}

main()
  .catch((e) => { console.error('❌ Seed gagal:', e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
