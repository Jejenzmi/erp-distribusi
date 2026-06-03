import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { financeApi, salesApi } from '../../api/client';
import DataTable from '../../components/ui/DataTable';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { Plus, Search, DollarSign, CreditCard, Ban, FileMinus } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { useCurrencyStore } from '../../store/currencyStore';
import { useForm } from 'react-hook-form';
import Can from '../../components/ui/Can';

const STATUS_CONFIG: Record<string, { label: string; badge: string }> = {
  DRAFT:        { label: 'Draft',          badge: 'badge-gray' },
  ISSUED:       { label: 'Diterbitkan',    badge: 'badge-blue' },
  PARTIAL_PAID: { label: 'Bayar Sebagian', badge: 'badge-yellow' },
  PAID:         { label: 'Lunas',          badge: 'badge-green' },
  OVERDUE:      { label: 'Jatuh Tempo',    badge: 'badge-red' },
  CANCELLED:    { label: 'Dibatalkan',     badge: 'badge-gray' },
};

const PAYMENT_TYPES = ['CASH', 'TRANSFER', 'CHEQUE', 'CREDIT_NOTE', 'GIRO'];

interface InvoiceForm {
  customerId: string; dueDate: string; subtotal: string;
  taxAmount: string; notes: string;
}
interface PaymentForm {
  amount: string; type: string; referenceNo: string; paymentDate: string; notes: string;
}

export default function InvoicePage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [payTarget, setPayTarget] = useState<any>(null);
  const [cancelTarget, setCancelTarget] = useState<any>(null);
  const [cnTarget, setCnTarget] = useState<any>(null);
  const [cnAmount, setCnAmount] = useState('');
  const [cnReason, setCnReason] = useState('');
  const qc = useQueryClient();
  const { format: fmt } = useCurrencyStore();

  const { register: regInv, handleSubmit: hsInv, reset: resetInv } = useForm<InvoiceForm>();
  const { register: regPay, handleSubmit: hsPay, reset: resetPay } = useForm<PaymentForm>({
    defaultValues: { type: 'TRANSFER', paymentDate: new Date().toISOString().split('T')[0] },
  });

  const { data, isLoading } = useQuery({
    queryKey: ['invoices', page, search, status],
    queryFn: () => financeApi.getInvoices({ page, limit: 20, search, status }),
  });

  const customersQuery = useQuery({
    queryKey: ['customers-all'],
    queryFn: () => salesApi.getCustomers({ limit: 500 }),
    enabled: showCreateModal,
  });

  const createMutation = useMutation({
    mutationFn: (d: InvoiceForm) => financeApi.createInvoice(d),
    onSuccess: () => {
      toast.success('Invoice berhasil dibuat ✓');
      qc.invalidateQueries({ queryKey: ['invoices'] });
      setShowCreateModal(false);
      resetInv();
    },
  });

  const payMutation = useMutation({
    mutationFn: (d: PaymentForm) => financeApi.recordPayment(payTarget.id, d),
    onSuccess: () => {
      toast.success('Pembayaran dicatat ✓');
      qc.invalidateQueries({ queryKey: ['invoices'] });
      setPayTarget(null);
      resetPay();
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (d: { reason: string }) => financeApi.cancelInvoice(cancelTarget.id, d),
    onSuccess: () => {
      toast.success('Faktur dibatalkan & dijurnal balik ✓');
      qc.invalidateQueries({ queryKey: ['invoices'] });
      setCancelTarget(null);
    },
  });

  const cnMutation = useMutation({
    mutationFn: (d: { amount?: number; reason: string }) => financeApi.createCreditNote(cnTarget.id, d),
    onSuccess: () => {
      toast.success('Nota kredit diterbitkan di periode berjalan ✓');
      qc.invalidateQueries({ queryKey: ['invoices'] });
      setCnTarget(null); setCnAmount(''); setCnReason('');
    },
  });

  const invoices: any[] = data?.data?.data?.data || [];
  const meta = data?.data?.data?.meta;
  const customers: any[] = customersQuery.data?.data?.data?.data || [];

  const columns = [
    { key: 'invoiceNo', header: 'No. Invoice', render: (r: any) => <span className="font-mono font-semibold text-primary-600">{r.invoiceNo}</span> },
    {
      key: 'customer', header: 'Pelanggan',
      render: (r: any) => <div><p className="font-medium">{r.customer?.name}</p><p className="text-xs text-gray-400">{r.customer?.code}</p></div>,
    },
    { key: 'invoiceDate', header: 'Tgl Invoice', render: (r: any) => format(new Date(r.invoiceDate), 'dd MMM yyyy', { locale: idLocale }) },
    { key: 'dueDate', header: 'Jatuh Tempo', render: (r: any) => {
      const isOverdue = new Date(r.dueDate) < new Date() && !['PAID', 'CANCELLED'].includes(r.status);
      return <span className={isOverdue ? 'text-red-600 font-semibold' : ''}>{format(new Date(r.dueDate), 'dd MMM yyyy', { locale: idLocale })}</span>;
    }},
    { key: 'totalAmount', header: 'Total', render: (r: any) => <span className="font-semibold">{fmt(r.totalAmount)}</span>, className: 'text-right' },
    { key: 'paidAmount', header: 'Terbayar', render: (r: any) => <span className="text-green-600">{fmt(r.paidAmount)}</span>, className: 'text-right' },
    { key: 'outstanding', header: 'Sisa', render: (r: any) => {
      const outs = r.totalAmount - r.paidAmount;
      return <span className={outs > 0 ? 'font-semibold text-orange-600' : 'text-green-600'}>{fmt(outs)}</span>;
    }, className: 'text-right' },
    { key: 'status', header: 'Status', render: (r: any) => {
      const cfg = STATUS_CONFIG[r.status] || { label: r.status, badge: 'badge-gray' };
      return <span className={`badge ${cfg.badge}`}>{cfg.label}</span>;
    }},
    { key: 'actions', header: 'Aksi', render: (r: any) => (
      <div className="flex gap-1">
        {!['PAID', 'CANCELLED'].includes(r.status) && (
          <button className="p-1.5 rounded hover:bg-green-50 text-green-600" title="Catat Bayar" onClick={() => setPayTarget(r)}>
            <CreditCard size={14} />
          </button>
        )}
        <Can module="finance" action="edit">
          {r.status !== 'CANCELLED' && r.paidAmount === 0 && (
            <button className="p-1.5 rounded hover:bg-red-50 text-red-600" title="Batalkan faktur (periode terbuka)" onClick={() => setCancelTarget(r)}>
              <Ban size={14} />
            </button>
          )}
          {!['DRAFT', 'CANCELLED'].includes(r.status) && (
            <button className="p-1.5 rounded hover:bg-amber-50 text-amber-600" title="Nota Kredit (periode tertutup / sudah dibayar)" onClick={() => { setCnTarget(r); setCnAmount(String(r.totalAmount - r.paidAmount)); }}>
              <FileMinus size={14} />
            </button>
          )}
        </Can>
      </div>
    )},
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Invoice & Piutang</h1>
          <p className="text-sm text-gray-500">Pengelolaan tagihan dan penerimaan pembayaran</p>
        </div>
        <Can module="finance" action="create">
          <button className="btn-primary" onClick={() => setShowCreateModal(true)}>
            <Plus size={16} /> Buat Invoice
          </button>
        </Can>
      </div>

      <div className="card mb-4">
        <div className="flex flex-wrap gap-3">
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 flex-1 min-w-[200px]">
            <Search size={16} className="text-gray-400" />
            <input type="text" placeholder="Cari no. invoice atau pelanggan..." className="bg-transparent text-sm outline-none w-full"
              value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <select className="form-select w-44" value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
            <option value="">Semua Status</option>
            {Object.entries(STATUS_CONFIG).map(([v, c]) => <option key={v} value={v}>{c.label}</option>)}
          </select>
        </div>
      </div>

      <div className="card p-0">
        <DataTable columns={columns} data={invoices} loading={isLoading} meta={meta} onPageChange={setPage} emptyText="Belum ada invoice" />
      </div>

      {/* Create Invoice Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg">
            <div className="p-6 border-b"><h2 className="text-lg font-bold">Buat Invoice Baru</h2></div>
            <form onSubmit={hsInv(d => createMutation.mutate(d))} className="p-6 space-y-4">
              <div>
                <label className="form-label">Pelanggan *</label>
                <select className="form-select" {...regInv('customerId', { required: true })}>
                  <option value="">Pilih pelanggan...</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{c.name} ({c.code})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Jatuh Tempo *</label>
                  <input type="date" className="form-input" {...regInv('dueDate', { required: true })} />
                </div>
                <div>
                  <label className="form-label">Subtotal (IDR) *</label>
                  <input type="number" className="form-input" placeholder="0" {...regInv('subtotal', { required: true })} />
                </div>
              </div>
              <div>
                <label className="form-label">PPN / Pajak (IDR)</label>
                <input type="number" className="form-input" placeholder="0" {...regInv('taxAmount')} />
              </div>
              <div>
                <label className="form-label">Catatan</label>
                <input className="form-input" placeholder="Keterangan invoice" {...regInv('notes')} />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" className="btn btn-secondary" onClick={() => { setShowCreateModal(false); resetInv(); }}>Batal</button>
                <button type="submit" className="btn-primary" disabled={createMutation.isPending}>
                  {createMutation.isPending ? 'Menyimpan...' : 'Buat Invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {payTarget && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="p-6 border-b">
              <h2 className="text-lg font-bold">Catat Pembayaran</h2>
              <p className="text-sm text-gray-500 mt-1">Invoice: {payTarget.invoiceNo}</p>
            </div>
            <div className="px-6 py-3 bg-gray-50 border-b">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Total Invoice</span>
                <span className="font-semibold">{fmt(payTarget.totalAmount)}</span>
              </div>
              <div className="flex justify-between text-sm mt-1">
                <span className="text-gray-600">Sudah Dibayar</span>
                <span className="font-semibold text-green-600">{fmt(payTarget.paidAmount)}</span>
              </div>
              <div className="flex justify-between text-sm mt-1 pt-1 border-t">
                <span className="font-semibold text-gray-700">Sisa Tagihan</span>
                <span className="font-bold text-orange-600">{fmt(payTarget.totalAmount - payTarget.paidAmount)}</span>
              </div>
            </div>
            <form onSubmit={hsPay(d => payMutation.mutate(d))} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Jumlah Bayar *</label>
                  <input type="number" className="form-input" placeholder="0" {...regPay('amount', { required: true })} />
                </div>
                <div>
                  <label className="form-label">Metode *</label>
                  <select className="form-select" {...regPay('type')}>
                    {PAYMENT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Tanggal Bayar</label>
                  <input type="date" className="form-input" {...regPay('paymentDate')} />
                </div>
                <div>
                  <label className="form-label">No. Referensi</label>
                  <input className="form-input" placeholder="No. transfer/cek" {...regPay('referenceNo')} />
                </div>
              </div>
              <div>
                <label className="form-label">Catatan</label>
                <input className="form-input" {...regPay('notes')} />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" className="btn btn-secondary" onClick={() => { setPayTarget(null); resetPay(); }}>Batal</button>
                <button type="submit" className="btn-primary" disabled={payMutation.isPending}>
                  <DollarSign size={14} /> {payMutation.isPending ? 'Memproses...' : 'Catat Pembayaran'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cancel Invoice Confirm */}
      {cancelTarget && (
        <ConfirmDialog
          open={!!cancelTarget}
          title="Batalkan Faktur?"
          message={`Faktur ${cancelTarget.invoiceNo} akan dibatalkan dan jurnal penjualannya dibalik. Hanya berlaku jika periode masih terbuka. Lanjutkan?`}
          confirmText="Ya, Batalkan"
          variant="danger"
          loading={cancelMutation.isPending}
          onCancel={() => setCancelTarget(null)}
          onConfirm={() => cancelMutation.mutate({ reason: 'Dibatalkan dari daftar faktur' })}
        />
      )}

      {/* Credit Note Modal */}
      {cnTarget && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="p-6 border-b">
              <h2 className="text-lg font-bold flex items-center gap-2"><FileMinus size={18} className="text-amber-600" /> Terbitkan Nota Kredit</h2>
              <p className="text-sm text-gray-500 mt-1">Faktur: {cnTarget.invoiceNo} — {cnTarget.customer?.name}</p>
            </div>
            <div className="px-6 py-3 bg-amber-50 border-b text-xs text-amber-700">
              Jurnal pembalik (Dr Retur Penjualan / Dr PPN / Cr Piutang) dicatat pada <strong>periode berjalan</strong>, tidak menyentuh periode yang sudah ditutup.
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="form-label">Nilai Nota Kredit (IDR) *</label>
                <input type="number" className="form-input" value={cnAmount} onChange={e => setCnAmount(e.target.value)} />
                <p className="text-xs text-gray-400 mt-1">Maks. {fmt(cnTarget.totalAmount)}. Komponen PPN dipisah proporsional otomatis.</p>
              </div>
              <div>
                <label className="form-label">Alasan *</label>
                <input className="form-input" placeholder="mis. Retur barang / koreksi tagihan" value={cnReason} onChange={e => setCnReason(e.target.value)} />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" className="btn btn-secondary" onClick={() => { setCnTarget(null); setCnAmount(''); setCnReason(''); }}>Batal</button>
                <button type="button" className="btn-primary" disabled={cnMutation.isPending || !cnReason.trim() || !Number(cnAmount)}
                  onClick={() => cnMutation.mutate({ amount: Number(cnAmount), reason: cnReason })}>
                  {cnMutation.isPending ? 'Memproses...' : 'Terbitkan Nota Kredit'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
