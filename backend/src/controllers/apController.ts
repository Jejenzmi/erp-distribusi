import { Response } from 'express';
import prisma from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { successResponse, errorResponse } from '../utils/helpers';
import { postJournal, getAccountId, ACC } from '../services/accountingService';

/**
 * HUTANG USAHA (Accounts Payable).
 * Alur akuntansi yang konsisten dengan penerimaan barang (GR):
 *  - GR sudah membukukan Dr Persediaan / Cr Utang Usaha (sebesar nilai barang).
 *  - Vendor Bill menambah komponen PPN: Dr PPN Masukan / Cr Utang Usaha (sebesar pajak),
 *    sehingga total Utang = nilai barang + PPN = total tagihan.
 *  - Pembayaran: Dr Utang Usaha / Cr Kas/Bank.
 */

export const listBills = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const { page = '1', limit = '20', status, vendorId } = req.query;
    const skip = (parseInt(String(page)) - 1) * parseInt(String(limit));
    const where: Record<string, unknown> = { companyId };
    if (status) where.status = String(status);
    if (vendorId) where.vendorId = String(vendorId);

    const [total, bills] = await Promise.all([
      prisma.vendorBill.count({ where }),
      prisma.vendorBill.findMany({
        where,
        include: { vendor: { select: { id: true, code: true, name: true } }, VendorPayment: { orderBy: { paymentDate: 'desc' } } },
        orderBy: { billDate: 'desc' }, skip, take: parseInt(String(limit)),
      }),
    ]);
    successResponse(res, { data: bills, meta: { total, page: parseInt(String(page)), limit: parseInt(String(limit)) } });
  } catch (e) { console.error(e); errorResponse(res, 'Gagal mengambil data tagihan vendor', 500); }
};

// POST /api/finance/vendor-bills
export const createBill = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const userId = req.user!.userId;
    const { vendorId, poId, vendorInvoiceNo, billDate, dueDate, subtotal, taxAmount, notes } = req.body;
    if (!vendorId || !dueDate || subtotal == null) { errorResponse(res, 'Vendor, jatuh tempo, dan subtotal wajib diisi', 400); return; }

    const sub = parseFloat(subtotal);
    const tax = parseFloat(taxAmount) || 0;
    const total = sub + tax;
    const bDate = billDate ? new Date(billDate) : new Date();
    const count = await prisma.vendorBill.count({ where: { companyId } });
    const billNo = `BILL/${bDate.getFullYear()}/${String(count + 1).padStart(6, '0')}`;

    const bill = await prisma.$transaction(async (tx) => {
      const created = await tx.vendorBill.create({
        data: {
          companyId, vendorId, poId: poId || null, billNo, vendorInvoiceNo: vendorInvoiceNo || null,
          billDate: bDate, dueDate: new Date(dueDate), subtotal: sub, taxAmount: tax, totalAmount: total,
          status: 'ISSUED', notes, createdById: userId,
        },
        include: { vendor: { select: { name: true, code: true } } },
      });
      // Komponen PPN Masukan → menambah Utang (nilai barang sudah dibukukan saat GR)
      if (tax > 0) {
        const [ppnMasukan, utang] = await Promise.all([
          getAccountId(tx, companyId, ACC.PPN_MASUKAN),
          getAccountId(tx, companyId, ACC.UTANG_USAHA),
        ]);
        await postJournal(tx, {
          companyId, createdById: userId, type: 'PURCHASE', transactionDate: bDate,
          description: `Tagihan vendor ${billNo} — PPN Masukan`,
          referenceType: 'VENDOR_BILL', referenceId: created.id,
          lines: [
            { coaId: ppnMasukan, debitAmount: tax, description: 'PPN Masukan' },
            { coaId: utang, creditAmount: tax, description: 'Utang usaha (PPN)' },
          ],
        });
      }
      return created;
    });
    successResponse(res, bill, `Tagihan ${billNo} berhasil dibuat`);
  } catch (e) { console.error(e); errorResponse(res, e instanceof Error ? e.message : 'Gagal membuat tagihan', 500); }
};

// POST /api/finance/vendor-bills/:billId/payments
export const payBill = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const userId = req.user!.userId;
    const billId = String(req.params.billId);
    const { amount, type, referenceNo, paymentDate, notes } = req.body;

    const bill = await prisma.vendorBill.findUnique({ where: { id: billId } });
    if (!bill) { errorResponse(res, 'Tagihan tidak ditemukan', 404); return; }
    const payAmount = parseFloat(amount);
    if (!(payAmount > 0)) { errorResponse(res, 'Jumlah bayar tidak valid', 400); return; }
    const newPaid = bill.paidAmount + payAmount;
    const remaining = bill.totalAmount - newPaid;
    const payDate = paymentDate ? new Date(paymentDate) : new Date();
    let newStatus: string = bill.status;
    if (remaining <= 0.01) newStatus = 'PAID';
    else if (newPaid > 0) newStatus = 'PARTIAL_PAID';

    const payment = await prisma.$transaction(async (tx) => {
      const pay = await tx.vendorPayment.create({
        data: { billId, amount: payAmount, type: type || 'TRANSFER', referenceNo: referenceNo || null, paymentDate: payDate, notes },
      });
      await tx.vendorBill.update({ where: { id: billId }, data: { paidAmount: newPaid, status: newStatus as any } });
      // Dr Utang Usaha / Cr Kas/Bank
      const cashCode = (type === 'CASH') ? ['1101', ...ACC.KAS_BANK] : ACC.KAS_BANK;
      const [utang, kas] = await Promise.all([
        getAccountId(tx, companyId, ACC.UTANG_USAHA),
        getAccountId(tx, companyId, cashCode),
      ]);
      await postJournal(tx, {
        companyId, createdById: userId, type: 'PAYMENT', transactionDate: payDate,
        description: `Pembayaran tagihan ${bill.billNo}`,
        referenceType: 'VENDOR_PAYMENT', referenceId: pay.id,
        lines: [
          { coaId: utang, debitAmount: payAmount, description: 'Pelunasan utang' },
          { coaId: kas, creditAmount: payAmount, description: 'Kas/bank keluar' },
        ],
      });
      return pay;
    });
    successResponse(res, payment, `Pembayaran Rp ${payAmount.toLocaleString('id-ID')} dicatat & dijurnal`);
  } catch (e) { console.error(e); errorResponse(res, e instanceof Error ? e.message : 'Gagal mencatat pembayaran', 500); }
};

// GET /api/finance/ap-aging — umur hutang per vendor
export const getApAging = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const bills = await prisma.vendorBill.findMany({
      where: { companyId, status: { in: ['ISSUED', 'PARTIAL_PAID', 'OVERDUE'] } },
      include: { vendor: { select: { id: true, code: true, name: true } } },
    });
    const now = Date.now();
    const bucketOf = (due: Date) => {
      const days = Math.floor((now - new Date(due).getTime()) / 86400000);
      if (days <= 0) return 'current';
      if (days <= 30) return 'd1_30';
      if (days <= 60) return 'd31_60';
      if (days <= 90) return 'd61_90';
      return 'd90plus';
    };
    const byVendor: Record<string, any> = {};
    let grand = { current: 0, d1_30: 0, d31_60: 0, d61_90: 0, d90plus: 0, total: 0 };
    for (const b of bills) {
      const outstanding = b.totalAmount - b.paidAmount;
      if (outstanding <= 0.01) continue;
      const key = b.vendorId;
      byVendor[key] ||= { vendor: b.vendor, current: 0, d1_30: 0, d31_60: 0, d61_90: 0, d90plus: 0, total: 0 };
      const bkt = bucketOf(b.dueDate);
      byVendor[key][bkt] += outstanding;
      byVendor[key].total += outstanding;
      grand[bkt as keyof typeof grand] += outstanding;
      grand.total += outstanding;
    }
    successResponse(res, { rows: Object.values(byVendor), summary: grand });
  } catch (e) { console.error(e); errorResponse(res, 'Gagal menghitung umur hutang', 500); }
};
