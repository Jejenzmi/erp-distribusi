import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { purchasingApi, inventoryApi } from '../../api/client';
import DataTable from '../../components/ui/DataTable';
import { RefreshCw, AlertTriangle, TrendingDown, Settings } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ROPPage() {
  const [page] = useState(1);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['reorder-points'],
    queryFn: purchasingApi.getROPs,
  });

  const checkMutation = useMutation({
    mutationFn: purchasingApi.checkROPs,
    onSuccess: (res) => {
      const count = res.data.data?.triggered || 0;
      if (count > 0) toast.success(`${count} PR otomatis berhasil dibuat!`);
      else toast(`Semua stok masih di atas ROP`, { icon: '✅' });
      qc.invalidateQueries({ queryKey: ['reorder-points'] });
    },
  });

  const { data: stocksData } = useQuery({
    queryKey: ['stocks-summary'],
    queryFn: () => inventoryApi.getStocks({ limit: 200, status: 'AVAILABLE' }),
  });

  const rops = data?.data?.data || [];
  const stocks = stocksData?.data?.data || [];

  // Join stok saat ini ke setiap ROP
  const enriched = rops.map((rop: any) => {
    const currentStock = stocks
      .filter((s: any) => s.productId === rop.productId && s.warehouseId === rop.warehouseId)
      .reduce((sum: number, s: any) => sum + s.quantity, 0);
    const pct = rop.minStock > 0 ? (currentStock / rop.minStock) * 100 : 100;
    return { ...rop, currentStock, pct };
  });

  const belowROP = enriched.filter((r: any) => r.currentStock <= r.minStock);

  const columns = [
    {
      key: 'product', header: 'Produk',
      render: (r: any) => <div><p className="font-medium">{r.product?.name}</p><p className="text-xs font-mono text-gray-400">{r.product?.code}</p></div>,
    },
    {
      key: 'stockBar', header: 'Stok vs ROP',
      render: (r: any) => (
        <div className="w-32">
          <div className="flex justify-between text-xs mb-1">
            <span className="text-gray-500">Stok: <b>{r.currentStock?.toFixed(0)}</b></span>
            <span className={r.currentStock <= r.minStock ? 'text-red-600 font-bold' : 'text-gray-400'}>Min: {r.minStock}</span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-2">
            <div className={`h-2 rounded-full transition-all ${r.pct < 50 ? 'bg-red-500' : r.pct < 100 ? 'bg-yellow-400' : 'bg-green-500'}`}
              style={{ width: `${Math.min(100, r.pct)}%` }} />
          </div>
        </div>
      ),
    },
    { key: 'reorderQty', header: 'Qty Reorder', render: (r: any) => <span className="font-semibold">{r.reorderQty?.toLocaleString('id-ID')}</span>, className: 'text-right' },
    { key: 'safetyStock', header: 'Safety Stock', render: (r: any) => r.safetyStock?.toLocaleString('id-ID'), className: 'text-right' },
    { key: 'leadTimeDays', header: 'Lead Time', render: (r: any) => `${r.leadTimeDays} hari` },
    {
      key: 'status', header: 'Status',
      render: (r: any) => r.currentStock <= r.minStock
        ? <span className="badge badge-red flex items-center gap-1 w-fit"><AlertTriangle size={11} /> Perlu Reorder</span>
        : <span className="badge badge-green">Aman</span>,
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Reorder Point (ROP)</h1>
          <p className="text-sm text-gray-500">Pantau batas minimum stok & trigger PR otomatis</p>
        </div>
        <button className="btn-primary" onClick={() => checkMutation.mutate()} disabled={checkMutation.isPending}>
          <RefreshCw size={14} className={checkMutation.isPending ? 'animate-spin' : ''} />
          {checkMutation.isPending ? 'Memeriksa...' : 'Cek & Buat PR Otomatis'}
        </button>
      </div>

      {/* Alert */}
      {belowROP.length > 0 && (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl mb-4">
          <TrendingDown size={18} className="text-red-500 flex-shrink-0" />
          <div>
            <p className="font-semibold text-red-700">{belowROP.length} produk di bawah batas minimum!</p>
            <p className="text-sm text-red-500">Klik "Cek & Buat PR Otomatis" untuk membuat Purchase Requisition sekarang.</p>
          </div>
        </div>
      )}

      <div className="card p-0">
        <DataTable columns={columns} data={enriched} loading={isLoading} emptyText="Belum ada konfigurasi ROP" />
      </div>
    </div>
  );
}
