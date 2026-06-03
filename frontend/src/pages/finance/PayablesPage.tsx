import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { financeApi, purchasingApi } from '../../api/client';
import DataTable from '../../components/ui/DataTable';
import { Plus, Banknote, FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { useCurrencyStore } from '../../store/currencyStore';
import Can from '../../components/ui/Can';

const STATUS: Record<string, { label: string; badge: string }> = {
  DRAFT: { label: 'Draft', badge: 'badge-gray' },
  ISSUED: { label: 'Terbit', badge: 'badge-blue' },
  PARTIAL_PAID: { label: 'Bayar Sebagian', badge: 'badge-yellow' },
  PAID: { label: 'Lunas', badge: 'badge-green' },
  OVERDUE: { label: 'Jatuh Tempo', badge: 'badge-red' },
  CANCELLED: { label: 'Batal', badge: 'badge-gray' },
};

export default function PayablesPage() {
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [payTarget, setPayTarget] = useState<any>(null);
  const [form, setForm] = useState({ vendorId: '', vendorInvoiceNo: '', dueDate: '', subtotal: '', taxAmount: '', notes: '' });
  const [pay, setPay] = useState({ amount: '', type: 'TRANSFER', referenceNo: '' });
  const qc = useQueryClient();
  const { format: fmt } = useCurrencyStore();

  const { data, isLoading } = useQuery({ queryKey: ['vendor-bills', page], queryFn: () => financeApi.getVendorBills({ page, limit: 20 }) });
  const { data: agingData } = useQuery({ queryKey: ['ap-aging'], queryFn: () => financeApi.getApAging() });
  const { data: vendorData } = useQuery({ queryKey: ['vendors-all'], queryFn: () => purchasingApi.getVendors({ limit: 500 }), enabled: showCreate });

  const bills = data?.data?.data?.data || [];
  const meta = data?.data?.data?.meta;
  const aging = agingData?.data?.data?.summary;
  const vendors = vendorData?.data?.data || [];

  const invalidate = () => { qc.invalidateQueries({ queryKey: ['vendor-bills'] }); qc.invalidateQueries({ queryKey: ['ap-aging'] }); };

  const createMut = useMutation({
    mutationFn: () => financeApi.createVendorBill({ ...form, subtotal: Number(form.subtotal), taxAmount: Number(form.taxAmount) || 0 }),
    onSuccess: () => { toast.success('Tagihan vendor dibuat ✓'); invalidate(); setShowCreate(false); setForm({ vendorId: '', vendorInvoiceNo: '', dueDate: '', subtotal: '', taxAmount: '', notes: '' }); },
  });
  const payMut = useMutation({
    mutationFn: () => financeApi.payVendorBill(payTarget.id, { amount: Number(pay.amount), type: pay.type, referenceNo: pay.referenceNo }),
    onSuccess: () => { toast.success('Pembayaran dicatat ✓'); invalidate(); setPayTarget(null); setPay({ amount: '', type: 'TRANSFER', referenceNo: '' }); },
  });

  const columns = [
    { key: 'billNo', header: 'No. Tagihan', render: (r: any) => <div><span className="font-mono font-semibold text-primary-600">{r.billNo}</span>{r.vendorInvoiceNo && <p className="text-xs text-gray-400">Faktur: {r.vendorInvoiceNo}</p>}</div> },
    { key: 'vendor', header: 'Vendor', render: (r: any) => <div><p className="font-medium">{r.vendor?.name}</p><p className="text-xs text-gray-400">{r.vendor?.code}</p></div> },
    { key: 'billDate', header: 'Tgl', render: (r: any) => format(new Date(r.billDate), 'dd MMM yyyy', { locale: idLocale }) },
    { key: 'dueDate', header: 'Jatuh Tempo', render: (r: any) => { const od = new Date(r.dueDate) < new Date() && !['PAID', 'CANCELLED'].includes(r.status); return <span className={od ? 'text-red-600 font-semibold' : ''}>{format(new Date(r.dueDate), 'dd MMM yyyy', { locale: idLocale })}</span>; } },
    { key: 'totalAmount', header: 'Total', render: (r: any) => <span className="font-semibold">{fmt(r.totalAmount)}</span>, className: 'text-right' },
    { key: 'outstanding', header: 'Sisa', render: (r: any) => { const o = r.totalAmount - r.paidAmount; return <span className={o > 0 ? 'font-semibold text-orange-600' : 'text-green-600'}>{fmt(o)}</span>; }, className: 'text-right' },
    { key: 'status', header: 'Status', render: (r: any) => { const c = STATUS[r.status] || { label: r.status, badge: 'badge-gray' }; return <span className={`badge ${c.badge}`}>{c.label}</span>; } },
    { key: 'actions', header: '', render: (r: any) => (!['PAID', 'CANCELLED'].includes(r.status) ? <button className="p-1.5 rounded hover:bg-green-50 text-green-600" title="Bayar" onClick={() => { setPayTarget(r); setPay({ amount: String(r.totalAmount - r.paidAmount), type: 'TRANSFER', referenceNo: '' }); }}><Banknote size={14} /></button> : null) },
  ];

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Hutang Usaha (AP)</h1><p className="text-sm text-gray-500">Tagihan vendor & pembayaran — jurnal otomatis</p></div>
        <Can module="finance" action="create"><button className="btn-primary" onClick={() => setShowCreate(true)}><Plus size={16} /> Buat Tagihan</button></Can>
      </div>

      {/* Ringkasan umur hutang */}
      {aging && (
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3 mb-4">
          {[['Belum jatuh tempo', aging.current], ['1-30 hari', aging.d1_30], ['31-60 hari', aging.d31_60], ['61-90 hari', aging.d61_90], ['> 90 hari', aging.d90plus], ['Total Hutang', aging.total]].map(([label, val], i) => (
            <div key={i} className={`card p-3 ${i === 5 ? 'bg-orange-50 border-orange-200' : ''}`}>
              <p className="text-xs text-gray-500 mb-1">{label}</p>
              <p className={`text-sm font-bold ${i === 5 ? 'text-orange-700' : 'text-gray-800'}`}>{fmt(val as number)}</p>
            </div>
          ))}
        </div>
      )}

      <div className="card p-0"><DataTable columns={columns} data={bills} loading={isLoading} meta={meta} onPageChange={setPage} emptyText="Belum ada tagihan vendor" /></div>

      {/* Create modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg">
            <div className="p-6 border-b"><h2 className="text-lg font-bold flex items-center gap-2"><FileText size={18} /> Buat Tagihan Vendor</h2></div>
            <div className="p-6 space-y-4">
              <div>
                <label className="form-label">Vendor *</label>
                <select className="form-select" value={form.vendorId} onChange={e => setForm(f => ({ ...f, vendorId: e.target.value }))}>
                  <option value="">— Pilih vendor —</option>
                  {vendors.map((v: any) => <option key={v.id} value={v.id}>{v.code} — {v.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="form-label">No. Faktur Vendor</label><input className="form-input" value={form.vendorInvoiceNo} onChange={e => setForm(f => ({ ...f, vendorInvoiceNo: e.target.value }))} /></div>
                <div><label className="form-label">Jatuh Tempo *</label><input type="date" className="form-input" value={form.dueDate} onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))} /></div>
                <div><label className="form-label">Subtotal (nilai barang) *</label><input type="number" className="form-input" value={form.subtotal} onChange={e => setForm(f => ({ ...f, subtotal: e.target.value }))} /></div>
                <div><label className="form-label">PPN</label><input type="number" className="form-input" value={form.taxAmount} onChange={e => setForm(f => ({ ...f, taxAmount: e.target.value }))} /></div>
              </div>
              <p className="text-xs text-gray-400 bg-gray-50 p-3 rounded-lg">💡 Nilai barang sudah dibukukan ke Utang saat penerimaan (GR). Tagihan ini menambah komponen <b>PPN Masukan</b> ke Utang & menjadi dasar jatuh tempo + pembayaran.</p>
              <div className="flex justify-end gap-3">
                <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Batal</button>
                <button className="btn-primary" disabled={createMut.isPending || !form.vendorId || !form.dueDate || !form.subtotal} onClick={() => createMut.mutate()}>{createMut.isPending ? 'Menyimpan...' : 'Buat Tagihan'}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pay modal */}
      {payTarget && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="p-6 border-b"><h2 className="text-lg font-bold">Bayar Tagihan</h2><p className="text-sm text-gray-500 mt-1">{payTarget.billNo} — sisa {fmt(payTarget.totalAmount - payTarget.paidAmount)}</p></div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="form-label">Jumlah Bayar *</label><input type="number" className="form-input" value={pay.amount} onChange={e => setPay(p => ({ ...p, amount: e.target.value }))} /></div>
                <div><label className="form-label">Metode</label><select className="form-select" value={pay.type} onChange={e => setPay(p => ({ ...p, type: e.target.value }))}>{['TRANSFER', 'CASH', 'CHEQUE', 'GIRO'].map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              </div>
              <div><label className="form-label">No. Referensi</label><input className="form-input" value={pay.referenceNo} onChange={e => setPay(p => ({ ...p, referenceNo: e.target.value }))} /></div>
              <div className="flex justify-end gap-3">
                <button className="btn btn-secondary" onClick={() => setPayTarget(null)}>Batal</button>
                <button className="btn-primary" disabled={payMut.isPending || !Number(pay.amount)} onClick={() => payMut.mutate()}>{payMut.isPending ? 'Memproses...' : 'Catat Pembayaran'}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
