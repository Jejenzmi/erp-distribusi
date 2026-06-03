import { Response } from 'express';
import prisma from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { successResponse, errorResponse } from '../utils/helpers';

/** Rentang periode dari query (default: bulan berjalan). */
function periodRange(q: any): { start: Date; end: Date } {
  if (q.startDate || q.endDate) {
    return {
      start: q.startDate ? new Date(String(q.startDate)) : new Date('2000-01-01'),
      end: q.endDate ? new Date(String(q.endDate)) : new Date('2999-12-31'),
    };
  }
  const now = new Date();
  const y = q.year ? Number(q.year) : now.getFullYear();
  const m = q.month ? Number(q.month) - 1 : now.getMonth();
  return { start: new Date(y, m, 1), end: new Date(y, m + 1, 0, 23, 59, 59) };
}

// GET /api/finance/ppn-report?year=&month=  (atau startDate/endDate)
export const getPpnReport = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const { start, end } = periodRange(req.query);

    const invoices = await prisma.invoice.findMany({
      where: { companyId, taxAmount: { gt: 0 }, status: { not: 'CANCELLED' }, invoiceDate: { gte: start, lte: end } },
      include: { customer: { select: { code: true, name: true, taxId: true } } },
      orderBy: { invoiceDate: 'asc' },
    });
    const bills = await prisma.vendorBill.findMany({
      where: { companyId, taxAmount: { gt: 0 }, status: { not: 'CANCELLED' }, billDate: { gte: start, lte: end } },
      include: { vendor: { select: { code: true, name: true } } },
      orderBy: { billDate: 'asc' },
    });

    const output = invoices.map((i) => ({
      id: i.id, no: i.invoiceNo, taxInvoiceNo: i.taxInvoiceNo, date: i.invoiceDate,
      party: i.customer?.name, npwp: i.customer?.taxId, dpp: i.subtotal, ppn: i.taxAmount,
    }));
    const input = bills.map((b) => ({
      id: b.id, no: b.billNo, vendorInvoiceNo: b.vendorInvoiceNo, date: b.billDate,
      party: b.vendor?.name, dpp: b.subtotal, ppn: b.taxAmount,
    }));

    const outputTotal = output.reduce((s, x) => s + x.ppn, 0);
    const inputTotal = input.reduce((s, x) => s + x.ppn, 0);
    const net = outputTotal - inputTotal;

    successResponse(res, {
      period: { start, end },
      output, input,
      summary: {
        outputDpp: output.reduce((s, x) => s + x.dpp, 0), outputTotal,
        inputDpp: input.reduce((s, x) => s + x.dpp, 0), inputTotal,
        net, status: net >= 0 ? 'KURANG_BAYAR' : 'LEBIH_BAYAR',
      },
    });
  } catch (e) { console.error(e); errorResponse(res, 'Gagal membuat laporan PPN', 500); }
};

// POST /api/finance/invoices/:invoiceId/tax-number — terbitkan Nomor Seri Faktur Pajak
export const assignTaxInvoiceNo = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const invoiceId = String(req.params.invoiceId);
    const inv = await prisma.invoice.findUnique({ where: { id: invoiceId } });
    if (!inv) { errorResponse(res, 'Invoice tidak ditemukan', 404); return; }
    if (inv.taxInvoiceNo) { successResponse(res, inv, 'Faktur pajak sudah memiliki nomor'); return; }

    const yy = String(inv.invoiceDate.getFullYear()).slice(-2);
    const count = await prisma.invoice.count({ where: { companyId, taxInvoiceNo: { not: null } } });
    const seq = String(count + 1).padStart(8, '0');
    const taxInvoiceNo = `010.000-${yy}.${seq}`;

    const updated = await prisma.invoice.update({ where: { id: invoiceId }, data: { taxInvoiceNo } });
    successResponse(res, updated, `Nomor Faktur Pajak ${taxInvoiceNo} diterbitkan`);
  } catch (e) { console.error(e); errorResponse(res, e instanceof Error ? e.message : 'Gagal menerbitkan nomor faktur pajak', 500); }
};

// GET /api/finance/efaktur-export — CSV faktur pajak keluaran untuk periode
export const exportEfaktur = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const companyId = req.user!.companyId;
    const { start, end } = periodRange(req.query);
    const invoices = await prisma.invoice.findMany({
      where: { companyId, taxAmount: { gt: 0 }, status: { not: 'CANCELLED' }, invoiceDate: { gte: start, lte: end } },
      include: { customer: { select: { name: true, taxId: true, address: true } } },
      orderBy: { invoiceDate: 'asc' },
    });
    const header = ['NO_FAKTUR', 'TANGGAL', 'NPWP', 'NAMA', 'DPP', 'PPN', 'REF_INVOICE'];
    const rows = invoices.map((i) => [
      i.taxInvoiceNo || '(belum terbit)',
      i.invoiceDate.toISOString().slice(0, 10),
      i.customer?.taxId || '000000000000000',
      (i.customer?.name || '').replace(/,/g, ' '),
      Math.round(i.subtotal), Math.round(i.taxAmount), i.invoiceNo,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="efaktur_${start.toISOString().slice(0, 7)}.csv"`);
    res.send(csv);
  } catch (e) { console.error(e); errorResponse(res, 'Gagal mengekspor e-Faktur', 500); }
};
