import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { purchasingApi, masterApi } from '../../api/client';
import DataTable from '../../components/ui/DataTable';
import Can from '../../components/ui/Can';
import { Warehouse, CheckCircle2, PackageCheck, X } from 'lucide-react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import toast from 'react-hot-toast';

type GRLine = { poItemId: string; productId: string; code: string; name: string; quantity: number; uomId: string; unitCost: number; batchNumber: string; expiryDate: string };

export default function GoodsReceiptPage() {
  const [page, setPage] = useState(1);
  const [grPoId, setGrPoId] = useState<string | null>(null);
  const [warehouseId, setWarehouseId] = useState('');
  const [lines, setLines] = useState<GRLine[]>([]);
  const qc = useQueryClient();

  const { data: posData, isLoading } = useQuery({
    queryKey: ['purchase-orders-all', page],
    queryFn: () => purchasingApi.getPOs({ page, limit: 20, status: 'SENT' }),
  });
  const { data: uomData } = useQuery({ queryKey: ['uoms'], queryFn: () => masterApi.getUoMs() });
  const { data: whData } = useQuery({ queryKey: ['warehouses'], queryFn: () => masterApi.getWarehouses() });

  const pos = posData?.data?.data || [];
  const meta = posData?.data?.meta;
  const uoms = uomData?.data?.data || uomData?.data || [];
  const warehouses = whData?.data?.data || whData?.data || [];

  // Buka modal: ambil detail PO untuk daftar item
  const openReceive = async (poId: string) => {
    try {
      const res = await purchasingApi.getPOById(poId);
      const po = res.data?.data;
      const items = (po?.PurchaseOrderItem || []).map((it: any) => ({
        poItemId: it.id,
        productId: it.productId,
        code: it.product?.code,
        name: it.product?.name,
        quantity: it.quantity - (it.receivedQty || 0),
        uomId: it.uomId,
        unitCost: it.unitPrice,
        batchNumber: '',
        expiryDate: '',
      }));
      setLines(items);
      setWarehouseId(warehouses[0]?.id || '');
      setGrPoId(poId);
    } catch {
      toast.error('Gagal memuat detail PO');
    }
  };

  const grMutation = useMutation({
    mutationFn: (data: any) => purchasingApi.createGR(data),
    onSuccess: () => {
      toast.success('Penerimaan barang tersimpan — stok & jurnal diperbarui');
      qc.invalidateQueries({ queryKey: ['purchase-orders-all'] });
      setGrPoId(null); setLines([]);
    },
  });

  const submit = () => {
    if (!warehouseId) { toast.error('Pilih gudang penerimaan'); return; }
    const items = lines.filter(l => l.quantity > 0).map(l => ({
      poItemId: l.poItemId, productId: l.productId, quantity: Number(l.quantity),
      uomId: l.uomId, unitCost: Number(l.unitCost),
      batchNumber: l.batchNumber || undefined, expiryDate: l.expiryDate || undefined,
    }));
    if (!items.length) { toast.error('Tidak ada item untuk diterima'); return; }
    grMutation.mutate({ poId: grPoId, warehouseId, items });
  };

  const setLine = (i: number, patch: Partial<GRLine>) =>
    setLines(prev => prev.map((l, idx) => idx === i ? { ...l, ...patch } : l));

  const columns = [
    { key: 'poNo', header: 'No. PO Referensi', render: (r: any) => <span className="font-mono font-semibold text-primary-600">{r.poNo}</span> },
    { key: 'vendor', header: 'Vendor', render: (r: any) => <div><p className="font-medium">{r.vendor?.name}</p><p className="text-xs text-gray-400">{r.vendor?.code}</p></div> },
    { key: 'orderDate', header: 'Tgl PO', render: (r: any) => format(new Date(r.orderDate), 'dd MMM yyyy', { locale: id }) },
    { key: 'items', header: 'Item', render: (r: any) => <span className="badge badge-gray">{r._count?.PurchaseOrderItem || 0} item</span> },
    { key: 'gr', header: 'GR', render: (r: any) => <span className="badge badge-green">{r._count?.GoodsReceipt || 0} GR</span> },
    { key: 'totalAmount', header: 'Nilai', render: (r: any) => <span className="font-semibold">Rp {(r.totalAmount || 0).toLocaleString('id-ID')}</span>, className: 'text-right' },
    {
      key: 'actions', header: '',
      render: (r: any) => (
        <Can module="purchasing" action="create">
          <button onClick={() => openReceive(r.id)} className="btn btn-sm btn-success flex items-center gap-1">
            <PackageCheck size={14} /> Terima
          </button>
        </Can>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Penerimaan Barang (GR)</h1>
          <p className="text-sm text-gray-500">Goods Receipt — barang masuk menambah stok & jurnal persediaan otomatis</p>
        </div>
      </div>

      <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-200 rounded-xl mb-6">
        <CheckCircle2 size={18} className="text-blue-600 mt-0.5 flex-shrink-0" />
        <div>
          <p className="font-medium text-blue-800 text-sm">Alur Penerimaan Barang</p>
          <p className="text-xs text-blue-600 mt-0.5">PO Dikirim → Barang Tiba → <strong>Terima (GR)</strong> → Stok bertambah (konversi satuan otomatis) + Jurnal Dr Persediaan / Cr Utang Usaha</p>
        </div>
      </div>

      <div className="card mb-4">
        <div className="flex items-center gap-2 mb-3">
          <Warehouse size={16} className="text-gray-500" />
          <h3 className="text-sm font-semibold">PO Status SENT — Menunggu Penerimaan</h3>
        </div>
        <DataTable columns={columns} data={pos} loading={isLoading} meta={meta} onPageChange={setPage} emptyText="Tidak ada PO yang menunggu penerimaan" />
      </div>

      {/* Modal Terima Barang */}
      {grPoId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b sticky top-0 bg-white">
              <h3 className="flex items-center gap-2 font-semibold"><PackageCheck size={18} className="text-green-600" /> Terima Barang</h3>
              <button onClick={() => { setGrPoId(null); setLines([]); }}><X size={18} /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="form-label">Gudang Penerimaan *</label>
                <select className="form-select" value={warehouseId} onChange={e => setWarehouseId(e.target.value)}>
                  <option value="">— Pilih gudang —</option>
                  {warehouses.map((w: any) => <option key={w.id} value={w.id}>{w.code} — {w.name}</option>)}
                </select>
              </div>

              <div className="border rounded-xl overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-gray-500 text-xs">
                    <tr>
                      <th className="text-left p-2">Produk</th>
                      <th className="text-right p-2 w-24">Qty Terima</th>
                      <th className="text-left p-2 w-28">Satuan</th>
                      <th className="text-right p-2 w-32">Biaya/Satuan</th>
                      <th className="text-left p-2 w-32">No. Batch</th>
                      <th className="text-left p-2 w-36">Kadaluarsa</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lines.map((l, i) => (
                      <tr key={l.poItemId} className="border-t">
                        <td className="p-2"><p className="font-medium">{l.name}</p><p className="text-xs text-gray-400 font-mono">{l.code}</p></td>
                        <td className="p-2"><input type="number" min={0} className="form-input text-right" value={l.quantity} onChange={e => setLine(i, { quantity: Number(e.target.value) })} /></td>
                        <td className="p-2">
                          <select className="form-select" value={l.uomId} onChange={e => setLine(i, { uomId: e.target.value })}>
                            {uoms.map((u: any) => <option key={u.id} value={u.id}>{u.code}</option>)}
                          </select>
                        </td>
                        <td className="p-2"><input type="number" min={0} className="form-input text-right" value={l.unitCost} onChange={e => setLine(i, { unitCost: Number(e.target.value) })} /></td>
                        <td className="p-2"><input className="form-input" placeholder="opsional" value={l.batchNumber} onChange={e => setLine(i, { batchNumber: e.target.value })} /></td>
                        <td className="p-2"><input type="date" className="form-input" value={l.expiryDate} onChange={e => setLine(i, { expiryDate: e.target.value })} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-gray-400 bg-gray-50 p-3 rounded-lg">
                💡 Qty dalam satuan jual (mis. DUS) otomatis dikonversi ke satuan dasar saat stok dicatat. Biaya/satuan memperbarui harga rata-rata (moving average).
              </p>

              <div className="flex gap-3 pt-2">
                <button type="button" className="btn btn-secondary flex-1" onClick={() => { setGrPoId(null); setLines([]); }}>Batal</button>
                <button type="button" className="btn-success flex-1" disabled={grMutation.isPending} onClick={submit}>
                  {grMutation.isPending ? 'Menyimpan...' : '✓ Konfirmasi Penerimaan'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
