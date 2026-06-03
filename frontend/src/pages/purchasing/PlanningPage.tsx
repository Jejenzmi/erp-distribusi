import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { planningApi, masterApi } from '../../api/client';
import { ShoppingBag, AlertTriangle } from 'lucide-react';
import Can from '../../components/ui/Can';
import toast from 'react-hot-toast';

const statusCfg: Record<string, { badge: string; label: string }> = {
  OUT: { badge: 'badge-red', label: 'Habis' },
  REORDER: { badge: 'badge-yellow', label: 'Perlu Pesan' },
  OK: { badge: 'badge-green', label: 'Aman' },
};

export default function PlanningPage() {
  const [onlyLow, setOnlyLow] = useState(true);
  const [sel, setSel] = useState<Record<string, number>>({});
  const { data, isLoading, refetch } = useQuery({ queryKey: ['replenishment', onlyLow], queryFn: () => planningApi.getReplenishment({ onlyLow }) });
  const { data: whData } = useQuery({ queryKey: ['warehouses'], queryFn: () => masterApi.getWarehouses() });

  const rows = data?.data?.data?.rows || [];
  const summary = data?.data?.data?.summary;
  const warehouses = whData?.data?.data || whData?.data || [];
  const [warehouseId, setWarehouseId] = useState('');

  const genMut = useMutation({
    mutationFn: () => {
      const items = rows.filter((r: any) => (sel[r.productId] ?? r.suggestedQty) > 0 && sel[r.productId] !== 0)
        .map((r: any) => ({ productId: r.productId, uomId: r.baseUoMId, quantity: sel[r.productId] ?? r.suggestedQty }))
        .filter((i: any) => i.quantity > 0);
      return planningApi.generatePR({ warehouseId: warehouseId || warehouses[0]?.id, items });
    },
    onSuccess: (r: any) => { toast.success(r.data?.message || 'PR dibuat'); setSel({}); refetch(); },
  });

  const fmt = (n: number) => (n || 0).toLocaleString('id-ID');
  const toOrder = rows.filter((r: any) => r.status !== 'OK');

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Perencanaan & Replenishment</h1><p className="text-sm text-gray-500">Forecast permintaan & saran pengadaan otomatis</p></div>
        <Can module="purchasing" action="create"><button className="btn-primary flex items-center gap-2" disabled={genMut.isPending || toOrder.length === 0} onClick={() => genMut.mutate()}>
          <ShoppingBag size={16} /> Buat PR dari Saran
        </button></Can>
      </div>

      {summary && (
        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="card p-4 bg-red-50 border-red-200"><p className="text-xs text-gray-500">Habis (OUT)</p><p className="text-2xl font-bold text-red-600">{summary.out}</p></div>
          <div className="card p-4 bg-yellow-50 border-yellow-200"><p className="text-xs text-gray-500">Perlu Pesan</p><p className="text-2xl font-bold text-yellow-600">{summary.reorder}</p></div>
          <div className="card p-4 bg-green-50 border-green-200"><p className="text-xs text-gray-500">Stok Aman</p><p className="text-2xl font-bold text-green-600">{summary.ok}</p></div>
        </div>
      )}

      <div className="card mb-4 flex flex-wrap items-end gap-3">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="w-4 h-4 accent-primary-600" checked={onlyLow} onChange={e => setOnlyLow(e.target.checked)} /> Hanya tampilkan yang perlu dipesan</label>
        <div className="ml-auto"><label className="form-label">Gudang PR</label><select className="form-select w-56" value={warehouseId} onChange={e => setWarehouseId(e.target.value)}><option value="">Gudang utama</option>{warehouses.map((w: any) => <option key={w.id} value={w.id}>{w.code} — {w.name}</option>)}</select></div>
      </div>

      <div className="flex items-start gap-3 p-3 bg-blue-50 border border-blue-200 rounded-xl mb-4">
        <AlertTriangle size={16} className="text-blue-600 mt-0.5" />
        <p className="text-xs text-blue-700">Qty saran dihitung dari titik pesan ulang (ROP) atau rata-rata permintaan harian × lead time. Edit qty bila perlu, lalu “Buat PR dari Saran”.</p>
      </div>

      <div className="card p-0 overflow-x-auto">
        {isLoading ? <p className="p-8 text-center text-gray-400">Memuat...</p> : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs"><tr><th className="text-left p-3">Produk</th><th className="text-right p-3">Stok</th><th className="text-right p-3">Titik Pesan</th><th className="text-right p-3">Rata2/hari</th><th className="text-right p-3">Hari Cukup</th><th className="text-center p-3">Status</th><th className="text-right p-3 w-28">Qty Pesan</th></tr></thead>
            <tbody>{rows.map((r: any) => (
              <tr key={r.productId} className="border-t">
                <td className="p-3"><p className="font-medium">{r.name}</p><p className="text-xs text-gray-400 font-mono">{r.code}</p></td>
                <td className="p-3 text-right font-semibold">{fmt(r.current)}</td>
                <td className="p-3 text-right text-gray-500">{fmt(r.trigger)}</td>
                <td className="p-3 text-right text-gray-500">{r.avgDaily}</td>
                <td className="p-3 text-right">{r.daysCover != null ? `${r.daysCover} hari` : '—'}</td>
                <td className="p-3 text-center"><span className={`badge ${statusCfg[r.status]?.badge}`}>{statusCfg[r.status]?.label}</span></td>
                <td className="p-3 text-right"><input type="number" min={0} className="form-input text-right w-24" value={sel[r.productId] ?? r.suggestedQty} onChange={e => setSel(s => ({ ...s, [r.productId]: Number(e.target.value) }))} /></td>
              </tr>))}
              {rows.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-gray-400">Semua stok aman 👍</td></tr>}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
