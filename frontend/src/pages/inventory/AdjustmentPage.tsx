import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { inventoryApi, masterApi, productApi } from '../../api/client';
import { SlidersHorizontal, Plus, Trash2, AlertTriangle } from 'lucide-react';
import Can from '../../components/ui/Can';
import toast from 'react-hot-toast';

type AdjLine = { productId: string; adjustmentQty: number; reason: string };

export default function AdjustmentPage() {
  const [warehouseId, setWarehouseId] = useState('');
  const [reason, setReason] = useState('');
  const [lines, setLines] = useState<AdjLine[]>([{ productId: '', adjustmentQty: 0, reason: '' }]);
  const qc = useQueryClient();

  const { data: whData } = useQuery({ queryKey: ['warehouses'], queryFn: () => masterApi.getWarehouses() });
  const { data: prodData } = useQuery({ queryKey: ['products-all'], queryFn: () => productApi.list({ limit: 500 }) });

  const warehouses = whData?.data?.data || whData?.data || [];
  const products = prodData?.data?.data || prodData?.data || [];

  const mutation = useMutation({
    mutationFn: (data: any) => inventoryApi.createAdjustment(data),
    onSuccess: () => {
      toast.success('Penyesuaian stok diterapkan — stok & jurnal selisih diperbarui');
      qc.invalidateQueries({ queryKey: ['stocks'] });
      setLines([{ productId: '', adjustmentQty: 0, reason: '' }]); setReason('');
    },
  });

  const setLine = (i: number, patch: Partial<AdjLine>) =>
    setLines(prev => prev.map((l, idx) => idx === i ? { ...l, ...patch } : l));
  const addLine = () => setLines(prev => [...prev, { productId: '', adjustmentQty: 0, reason: '' }]);
  const removeLine = (i: number) => setLines(prev => prev.filter((_, idx) => idx !== i));

  const submit = () => {
    if (!warehouseId) { toast.error('Pilih gudang'); return; }
    if (!reason.trim()) { toast.error('Isi alasan penyesuaian'); return; }
    const items = lines.filter(l => l.productId && l.adjustmentQty !== 0);
    if (!items.length) { toast.error('Tambahkan minimal 1 item dengan qty ≠ 0'); return; }
    mutation.mutate({ warehouseId, reason, items });
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Penyesuaian Stok</h1>
          <p className="text-sm text-gray-500">Stock Adjustment / Opname — koreksi selisih stok fisik vs sistem</p>
        </div>
      </div>

      <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl mb-6">
        <AlertTriangle size={18} className="text-amber-600 mt-0.5 flex-shrink-0" />
        <div>
          <p className="font-medium text-amber-800 text-sm">Qty dalam satuan dasar (PCS)</p>
          <p className="text-xs text-amber-600 mt-0.5">Qty <strong>positif</strong> = stok lebih (Dr Persediaan / Cr HPP). Qty <strong>negatif</strong> = stok kurang (Dr HPP / Cr Persediaan). Setiap perubahan tercatat di kartu stok & jurnal.</p>
        </div>
      </div>

      <div className="card space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="form-label">Gudang *</label>
            <select className="form-select" value={warehouseId} onChange={e => setWarehouseId(e.target.value)}>
              <option value="">— Pilih gudang —</option>
              {warehouses.map((w: any) => <option key={w.id} value={w.id}>{w.code} — {w.name}</option>)}
            </select>
          </div>
          <div>
            <label className="form-label">Alasan Penyesuaian *</label>
            <input className="form-input" placeholder="mis. Hasil stock opname Juni 2026" value={reason} onChange={e => setReason(e.target.value)} />
          </div>
        </div>

        <div className="border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs">
              <tr>
                <th className="text-left p-2">Produk</th>
                <th className="text-right p-2 w-32">Qty (+/-)</th>
                <th className="text-left p-2 w-48">Keterangan</th>
                <th className="w-10"></th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l, i) => (
                <tr key={i} className="border-t">
                  <td className="p-2">
                    <select className="form-select" value={l.productId} onChange={e => setLine(i, { productId: e.target.value })}>
                      <option value="">— Pilih produk —</option>
                      {products.map((p: any) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}
                    </select>
                  </td>
                  <td className="p-2"><input type="number" className="form-input text-right" value={l.adjustmentQty} onChange={e => setLine(i, { adjustmentQty: Number(e.target.value) })} /></td>
                  <td className="p-2"><input className="form-input" placeholder="opsional" value={l.reason} onChange={e => setLine(i, { reason: e.target.value })} /></td>
                  <td className="p-2 text-center">
                    {lines.length > 1 && <button onClick={() => removeLine(i)} className="text-red-500 hover:bg-red-50 p-1 rounded"><Trash2 size={14} /></button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <button onClick={addLine} className="btn btn-secondary btn-sm flex items-center gap-1"><Plus size={14} /> Tambah Baris</button>

        <div className="flex justify-end pt-2 border-t">
          <Can module="inventory" action="create">
            <button onClick={submit} disabled={mutation.isPending} className="btn btn-primary flex items-center gap-2">
              <SlidersHorizontal size={16} /> {mutation.isPending ? 'Menerapkan...' : 'Terapkan Penyesuaian'}
            </button>
          </Can>
        </div>
      </div>
    </div>
  );
}
