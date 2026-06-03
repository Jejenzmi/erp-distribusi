import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { salesApi, returnsApi, productApi, masterApi, purchasingApi } from '../../api/client';
import DataTable from '../../components/ui/DataTable';
import { RotateCcw, Plus, X, Package, AlertCircle, Trash2 } from 'lucide-react';
import Can from '../../components/ui/Can';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

const reasonLabels: Record<string, string> = {
  DEFECTIVE: 'Barang Cacat / Rusak', WRONG_ITEM: 'Barang Salah', WRONG_QTY: 'Kuantitas Tidak Sesuai',
  EXPIRED: 'Kadaluarsa', CUSTOMER_CANCEL: 'Pembatalan Pelanggan', OTHER: 'Lainnya',
};

const statusConfig: Record<string, { badge: string; label: string }> = {
  DRAFT:     { badge: 'badge-gray',   label: 'Draft' },
  APPROVED:  { badge: 'badge-blue',   label: 'Disetujui' },
  RECEIVED:  { badge: 'badge-green',  label: 'Diterima' },
  COMPLETED: { badge: 'badge-green',  label: 'Selesai' },
  REJECTED:  { badge: 'badge-red',    label: 'Ditolak' },
};

type Line = { productId: string; quantity: number; uomId: string; unitPrice: number };

export default function ReturnOrderPage() {
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [selectedReturn, setSelectedReturn] = useState<any>(null);
  const [returnType, setReturnType] = useState<'SALES' | 'PURCHASE'>('SALES');
  const [soId, setSoId] = useState('');
  const [vendorId, setVendorId] = useState('');
  const [reason, setReason] = useState('DEFECTIVE');
  const [lines, setLines] = useState<Line[]>([{ productId: '', quantity: 1, uomId: '', unitPrice: 0 }]);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({ queryKey: ['returns', page], queryFn: () => returnsApi.list({ page, limit: 15 }) });
  const { data: ordersData } = useQuery({ queryKey: ['so-delivered'], queryFn: () => salesApi.getOrders({ status: 'DELIVERED', limit: 100 }), enabled: showForm });
  const { data: prodData } = useQuery({ queryKey: ['products-all'], queryFn: () => productApi.list({ limit: 500 }), enabled: showForm });
  const { data: uomData } = useQuery({ queryKey: ['uoms'], queryFn: () => masterApi.getUoMs(), enabled: showForm });
  const { data: vendorData } = useQuery({ queryKey: ['vendors-all'], queryFn: () => purchasingApi.getVendors({ limit: 500 }), enabled: showForm });

  const returns = data?.data?.data || [];
  const meta = data?.data?.meta;
  const deliveredOrders = ordersData?.data?.data || [];
  const products = prodData?.data?.data || [];
  const uoms = uomData?.data?.data || uomData?.data || [];
  const vendors = vendorData?.data?.data || [];

  const invalidate = () => qc.invalidateQueries({ queryKey: ['returns'] });

  const createMut = useMutation({
    mutationFn: (body: any) => returnsApi.create(body),
    onSuccess: (r: any) => { toast.success(`Retur ${r.data?.data?.returnNo || ''} dibuat`); invalidate(); closeForm(); },
  });
  const approveMut = useMutation({ mutationFn: (id: string) => returnsApi.approve(id), onSuccess: () => { toast.success('Retur disetujui'); invalidate(); setSelectedReturn(null); } });
  const rejectMut  = useMutation({ mutationFn: (id: string) => returnsApi.reject(id),  onSuccess: () => { toast.success('Retur ditolak'); invalidate(); setSelectedReturn(null); } });
  const receiveMut = useMutation({ mutationFn: (id: string) => returnsApi.receive(id), onSuccess: () => { toast.success('Barang diterima — stok & jurnal diperbarui'); invalidate(); setSelectedReturn(null); } });

  const closeForm = () => { setShowForm(false); setReturnType('SALES'); setSoId(''); setVendorId(''); setReason('DEFECTIVE'); setLines([{ productId: '', quantity: 1, uomId: '', unitPrice: 0 }]); };
  const setLine = (i: number, patch: Partial<Line>) => setLines(prev => prev.map((l, idx) => idx === i ? { ...l, ...patch } : l));

  const submit = () => {
    const items = lines.filter(l => l.productId && l.quantity > 0).map(l => ({
      productId: l.productId, quantity: Number(l.quantity),
      uomId: l.uomId || products.find((p: any) => p.id === l.productId)?.baseUoMId,
      unitPrice: Number(l.unitPrice) || 0,
    }));
    if (!items.length) { toast.error('Tambahkan minimal 1 item'); return; }
    if (returnType === 'PURCHASE' && !vendorId) { toast.error('Pilih vendor tujuan retur'); return; }
    createMut.mutate({
      returnType, reason, items,
      soId: returnType === 'SALES' ? (soId || undefined) : undefined,
      vendorId: returnType === 'PURCHASE' ? vendorId : undefined,
    });
  };

  const columns = [
    { key: 'returnNo', header: 'No. RMA', render: (r: any) => <span className="font-mono font-semibold text-primary-600">{r.returnNo}</span> },
    { key: 'type', header: 'Tipe', render: (r: any) => r.returnType === 'PURCHASE'
        ? <span className="badge badge-purple">Ke Vendor</span>
        : <span className="badge badge-blue">Pelanggan</span> },
    { key: 'party', header: 'Pelanggan / Vendor', render: (r: any) => <p className="font-medium">{r.customer?.name || (r.returnType === 'PURCHASE' ? 'Vendor' : '-')}</p> },
    { key: 'reason', header: 'Alasan', render: (r: any) => <span className="text-sm text-gray-600">{reasonLabels[r.reason] || r.reason}</span> },
    { key: 'items', header: 'Item', render: (r: any) => <span className="badge badge-gray">{r._count?.ReturnOrderItem || 0} item</span> },
    { key: 'totalAmount', header: 'Nilai', render: (r: any) => <span className="font-semibold">Rp {(r.totalAmount || 0).toLocaleString('id-ID')}</span>, className: 'text-right' },
    { key: 'createdAt', header: 'Tgl', render: (r: any) => format(new Date(r.createdAt), 'dd MMM yyyy', { locale: id }) },
    { key: 'status', header: 'Status', render: (r: any) => { const c = statusConfig[r.status] || { badge: 'badge-gray', label: r.status }; return <span className={`badge ${c.badge}`}>{c.label}</span>; } },
    {
      key: 'actions', header: '',
      render: (r: any) => (
        <div className="flex gap-1">
          <button onClick={() => setSelectedReturn(r)} className="p-1.5 rounded-lg hover:bg-primary-50 text-primary-600 text-xs">Detail</button>
          {r.status === 'DRAFT' && <button onClick={() => approveMut.mutate(r.id)} className="p-1.5 rounded-lg hover:bg-green-50 text-green-600 text-xs">Setujui</button>}
          {r.status === 'APPROVED' && <button onClick={() => receiveMut.mutate(r.id)} className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600 text-xs">Terima</button>}
        </div>
      ),
    },
  ];

  const pendingCount = returns.filter((r: any) => r.status === 'DRAFT').length;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Return Order (RMA)</h1>
          <p className="text-sm text-gray-500">Retur pelanggan — saat diterima: stok masuk kembali + balik HPP + nota kredit</p>
        </div>
        <Can module="returns" action="create"><button className="btn-primary" onClick={() => setShowForm(true)}><Plus size={16} /> Buat RMA</button></Can>
      </div>

      <div className="grid grid-cols-5 gap-4 mb-4">
        {Object.entries(statusConfig).map(([key, cfg]) => (
          <div key={key} className="card p-4">
            <p className="text-xs text-gray-500 mb-1">{cfg.label}</p>
            <p className="text-2xl font-bold text-gray-800">{returns.filter((r: any) => r.status === key).length}</p>
          </div>
        ))}
      </div>

      {pendingCount > 0 && (
        <div className="flex items-center gap-3 p-4 bg-yellow-50 border border-yellow-200 rounded-xl mb-4">
          <AlertCircle size={18} className="text-yellow-600 flex-shrink-0" />
          <p className="text-sm font-medium text-yellow-800">{pendingCount} RMA menunggu persetujuan</p>
        </div>
      )}

      <div className="card p-0">
        <DataTable columns={columns} data={returns} loading={isLoading} meta={meta} onPageChange={setPage} emptyText="Belum ada return order" />
      </div>

      {/* Create RMA Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b sticky top-0 bg-white">
              <h3 className="flex items-center gap-2 font-semibold"><RotateCcw size={18} className="text-primary-600" /> Buat Return Order</h3>
              <button onClick={closeForm}><X size={18} /></button>
            </div>
            <div className="p-5 space-y-4">
              {/* Toggle tipe retur */}
              <div className="flex gap-2 p-1 bg-gray-100 rounded-xl w-fit">
                <button type="button" onClick={() => setReturnType('SALES')}
                  className={`px-4 py-1.5 rounded-lg text-sm font-medium transition ${returnType === 'SALES' ? 'bg-white shadow text-primary-700' : 'text-gray-500'}`}>
                  Retur Pelanggan
                </button>
                <button type="button" onClick={() => setReturnType('PURCHASE')}
                  className={`px-4 py-1.5 rounded-lg text-sm font-medium transition ${returnType === 'PURCHASE' ? 'bg-white shadow text-primary-700' : 'text-gray-500'}`}>
                  Retur ke Vendor
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {returnType === 'SALES' ? (
                  <div>
                    <label className="form-label">Sales Order (opsional)</label>
                    <select className="form-select" value={soId} onChange={e => setSoId(e.target.value)}>
                      <option value="">— Tanpa referensi SO —</option>
                      {deliveredOrders.map((o: any) => <option key={o.id} value={o.id}>{o.soNo} — {o.customer?.name}</option>)}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="form-label">Vendor Tujuan *</label>
                    <select className="form-select" value={vendorId} onChange={e => setVendorId(e.target.value)}>
                      <option value="">— Pilih vendor —</option>
                      {vendors.map((v: any) => <option key={v.id} value={v.id}>{v.code} — {v.name}</option>)}
                    </select>
                  </div>
                )}
                <div>
                  <label className="form-label">Alasan Retur *</label>
                  <select className="form-select" value={reason} onChange={e => setReason(e.target.value)}>
                    {Object.entries(reasonLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </div>
              </div>

              <div className="border rounded-xl overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-gray-500 text-xs">
                    <tr><th className="text-left p-2">Produk</th><th className="text-right p-2 w-20">Qty</th><th className="text-left p-2 w-24">Satuan</th><th className="text-right p-2 w-32">Harga/Satuan</th><th className="w-8"></th></tr>
                  </thead>
                  <tbody>
                    {lines.map((l, i) => (
                      <tr key={i} className="border-t">
                        <td className="p-2">
                          <select className="form-select" value={l.productId} onChange={e => { const p = products.find((x: any) => x.id === e.target.value); setLine(i, { productId: e.target.value, uomId: p?.baseUoMId || '', unitPrice: p?.listPrice || 0 }); }}>
                            <option value="">— Pilih produk —</option>
                            {products.map((p: any) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}
                          </select>
                        </td>
                        <td className="p-2"><input type="number" min={1} className="form-input text-right" value={l.quantity} onChange={e => setLine(i, { quantity: Number(e.target.value) })} /></td>
                        <td className="p-2">
                          <select className="form-select" value={l.uomId} onChange={e => setLine(i, { uomId: e.target.value })}>
                            {uoms.map((u: any) => <option key={u.id} value={u.id}>{u.code}</option>)}
                          </select>
                        </td>
                        <td className="p-2"><input type="number" min={0} className="form-input text-right" value={l.unitPrice} onChange={e => setLine(i, { unitPrice: Number(e.target.value) })} /></td>
                        <td className="p-2 text-center">{lines.length > 1 && <button onClick={() => setLines(prev => prev.filter((_, idx) => idx !== i))} className="text-red-500 p-1"><Trash2 size={14} /></button>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button onClick={() => setLines(prev => [...prev, { productId: '', quantity: 1, uomId: '', unitPrice: 0 }])} className="btn btn-secondary btn-sm flex items-center gap-1"><Plus size={14} /> Tambah item</button>

              <p className="text-xs text-gray-400 bg-gray-50 p-3 rounded-lg">💡 Saat status <b>Terima/Proses</b>: {returnType === 'SALES'
                ? 'stok masuk kembali + jurnal balik HPP + nota kredit penjualan (Dr Retur Penjualan/Dr PPN / Cr Piutang).'
                : 'stok keluar dikirim ke vendor + jurnal Dr Utang Usaha / Cr Persediaan.'}</p>

              <div className="flex gap-3 pt-2 border-t">
                <button type="button" className="btn btn-secondary flex-1" onClick={closeForm}>Batal</button>
                <button type="button" className="btn-primary flex-1" disabled={createMut.isPending} onClick={submit}>{createMut.isPending ? 'Menyimpan...' : 'Buat RMA'}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Detail Panel */}
      {selectedReturn && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/30" onClick={() => setSelectedReturn(null)} />
          <div className="w-full max-w-sm bg-white shadow-2xl overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b"><h3 className="font-semibold">Detail RMA</h3><button onClick={() => setSelectedReturn(null)}><X size={18} /></button></div>
            <div className="p-5 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-orange-50 rounded-xl flex items-center justify-center"><Package size={22} className="text-orange-500" /></div>
                <div>
                  <p className="font-semibold">{selectedReturn.returnNo}</p>
                  <span className={`badge ${statusConfig[selectedReturn.status]?.badge || 'badge-gray'}`}>{statusConfig[selectedReturn.status]?.label || selectedReturn.status}</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                {[
                  ['Pelanggan', selectedReturn.customer?.name || '-'],
                  ['Alasan', reasonLabels[selectedReturn.reason] || selectedReturn.reason],
                  ['Nilai', `Rp ${(selectedReturn.totalAmount || 0).toLocaleString('id-ID')}`],
                  ['Tgl', format(new Date(selectedReturn.createdAt), 'dd MMM yyyy', { locale: id })],
                ].map(([k, v]) => (
                  <div key={k} className="bg-gray-50 rounded-lg p-2.5"><p className="text-xs text-gray-400">{k}</p><p className="font-medium text-gray-800 mt-0.5 text-sm">{v}</p></div>
                ))}
              </div>
              <div className="flex gap-2 pt-2">
                {selectedReturn.status === 'DRAFT' && <>
                  <button onClick={() => approveMut.mutate(selectedReturn.id)} className="btn btn-success flex-1 text-sm">Setujui</button>
                  <button onClick={() => rejectMut.mutate(selectedReturn.id)} className="btn btn-secondary flex-1 text-sm">Tolak</button>
                </>}
                {selectedReturn.status === 'APPROVED' && <button onClick={() => receiveMut.mutate(selectedReturn.id)} className="btn btn-primary flex-1 text-sm">Terima Barang (stok + jurnal)</button>}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
