import { Prisma, JournalType } from '@prisma/client';

/**
 * Layanan akuntansi: pencarian akun (COA) berdasarkan kode standar, penjagaan
 * periode tutup buku, dan pembuatan jurnal yang langsung ter-posting.
 */

type Tx = Prisma.TransactionClient;

/**
 * Kode COA per fungsi. Tiap entri berisi daftar KANDIDAT kode (urut prioritas)
 * agar tahan terhadap dua skema penomoran yang ada di lingkungan berbeda:
 *  - skema basis data aktif (1301 Persediaan, 4101 Penjualan, dst.)
 *  - skema prisma/seed.ts (1130, 4110, dst.)
 */
export const ACC = {
  KAS_BANK: ['1102', '1112'],                 // Bank BCA
  PIUTANG: ['1201', '1200', '1120'],          // Piutang Usaha (pelanggan)
  PERSEDIAAN: ['1301', '1300', '1130'],       // Persediaan Barang Dagangan
  PPN_MASUKAN: ['1402', '1150'],              // PPN Masukan
  UTANG_USAHA: ['2101', '2100', '2110'],      // Utang Usaha (pemasok)
  PPN_KELUARAN: ['2103', '2120'],             // PPN Keluaran
  PENJUALAN: ['4101', '4110'],                // Penjualan Barang
  RETUR_PENJUALAN: ['4102', '4120'],          // Retur Penjualan
  HPP: ['5101', '5110'],                      // HPP Barang Dagangan
} as const;

/**
 * Ambil id akun COA berdasarkan kode (atau daftar kandidat kode) untuk
 * perusahaan tertentu. Kandidat dicoba berurutan; yang pertama ada dipakai.
 */
export async function getAccountId(
  tx: Tx,
  companyId: string,
  code: string | readonly string[],
): Promise<string> {
  const candidates = Array.isArray(code) ? code : [code as string];
  for (const c of candidates) {
    const acc = await tx.chartOfAccount.findUnique({
      where: { companyId_code: { companyId, code: c } },
      select: { id: true },
    });
    if (acc) return acc.id;
  }
  throw new Error(`Akun COA (${candidates.join('/')}) belum ada untuk perusahaan ini`);
}

/**
 * Pastikan periode (bulan transaksi) belum ditutup. Jika tidak ada baris
 * periode, dianggap TERBUKA (implisit). Hanya menolak bila ada baris CLOSED.
 */
export async function assertPeriodOpen(tx: Tx, companyId: string, date: Date): Promise<void> {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const period = await tx.accountingPeriod.findUnique({
    where: { companyId_year_month: { companyId, year, month } },
    select: { status: true },
  });
  if (period && period.status === 'CLOSED') {
    throw new Error(
      `Periode ${String(month).padStart(2, '0')}/${year} sudah ditutup (closing). ` +
      `Transaksi pada periode terkunci tidak diperbolehkan — gunakan credit note / jurnal pembalik di periode berjalan.`,
    );
  }
}

export interface JournalLineInput {
  coaId: string;
  description?: string;
  debitAmount?: number;
  creditAmount?: number;
}

export interface PostJournalInput {
  companyId: string;
  createdById: string;
  type: JournalType;
  transactionDate: Date;
  description: string;
  lines: JournalLineInput[];
  referenceType?: string;
  referenceId?: string;
  /** Set false untuk membuat jurnal DRAFT (belum diposting). Default true. */
  autoPost?: boolean;
}

/**
 * Buat jurnal seimbang dan (default) langsung posting. Menolak bila periode
 * sudah ditutup atau debit ≠ kredit.
 */
export async function postJournal(tx: Tx, input: PostJournalInput) {
  const {
    companyId, createdById, type, transactionDate, description,
    lines, referenceType, referenceId, autoPost = true,
  } = input;

  if (!lines || lines.length < 2) throw new Error('Minimal 2 baris jurnal diperlukan');

  await assertPeriodOpen(tx, companyId, transactionDate);

  const totalDebit = lines.reduce((s, l) => s + (l.debitAmount || 0), 0);
  const totalCredit = lines.reduce((s, l) => s + (l.creditAmount || 0), 0);
  if (Math.abs(totalDebit - totalCredit) > 0.01) {
    throw new Error(`Jurnal tidak balance: Debit ${totalDebit} ≠ Kredit ${totalCredit}`);
  }

  const count = await tx.journalEntry.count({ where: { companyId } });
  const journalNo = `JE/${transactionDate.getFullYear()}/${String(count + 1).padStart(5, '0')}`;

  return tx.journalEntry.create({
    data: {
      companyId,
      createdById,
      journalNo,
      type,
      transactionDate,
      description,
      referenceType,
      referenceId,
      totalDebit,
      totalCredit,
      isPosted: autoPost,
      postedAt: autoPost ? new Date() : null,
      JournalEntryLine: {
        create: lines.map((l) => ({
          coaId: l.coaId,
          description: l.description || null,
          debitAmount: l.debitAmount || 0,
          creditAmount: l.creditAmount || 0,
        })),
      },
    },
    include: { JournalEntryLine: true },
  });
}
