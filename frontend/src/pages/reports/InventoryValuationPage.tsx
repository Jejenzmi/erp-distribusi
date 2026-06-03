import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportApi, masterApi } from '../../api/client';
import DataTable from '../../components/ui/DataTable';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Download, TrendingUp, Package } from 'lucide-react';
import { useCurrencyStore } from '../../store/currencyStore';

export default function InventoryValuationPage() {
  const [warehouseId, setWarehouseId] = useState('');
  const { format, currency } = useCurrencyStore();

  const { data, isLoading } = useQuery({
    queryKey: ['inventory-valuation', warehouseId],
    queryFn: () => reportApi.getInventoryValuation({ warehouseId: warehouseId || undefined }),
  });

  const { data: warehousesData } = useQuery({
    queryKey: ['warehouses-list'],
    queryFn: () => masterApi.getWarehouses(),
  });

  // API returns array directly in data.data
  const valuation: any[] = data?.data?.data || [];
  const warehouses = warehousesData?.data?.data || [];

  const totalValue = valuation.reduce((sum, r) => sum + (r.totalValue || 0), 0);
  const totalQty = valuation.reduce((sum, r) => sum + (r.totalQty || 0), 0);

  // Aggregate by category for chart
  const categoryMap: Record<string, number> = {};
  for (const r of valuation) {
    const cat = r.product?.category?.name || 'Lainnya';
    categoryMap[cat] = (categoryMap[cat] || 0) + (r.totalValue || 0);
  }
  const chartData = Object.entries(categoryMap)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);

  const COLORS = ['#6366f1', '#8b5cf6', '#a78bfa', '#c4b5fd', '#3b82f6', '#60a5fa', '#22d3ee', '#34d399'];

  const columns = [
    {
      key: 'product', header: 'Produk',
      render: (r: any) => (
        <div>
          <p className="font-medium text-sm">{r.product?.name}</p>
          <p className="text-xs font-mono text-gray-400">{r.product?.code}</p>
        </div>
      ),
    },
    {
      key: 'category', header: 'Kategori',
      render: (r: any) => <span className="text-sm text-gray-600">{r.product?.category?.name || '-'}</span>,
    },
    {
      key: 'warehouse', header: 'Gudang',
      render: (r: any) => <span className="text-sm">{r.warehouse?.name || '-'}</span>,
    },
    {
      key: 'totalQty', header: 'Total Qty',
      render: (r: any) => <span className="font-semibold">{(r.totalQty || 0).toLocaleString('id-ID')}</span>,
      className: 'text-right',
    },
    {
      key: 'avgCost', header: 'HPP / Unit',
      render: (r: any) => <span className="text-sm">{format(r.avgCost || 0)}</span>,
      className: 'text-right',
    },
    {
      key: 'totalValue', header: 'Nilai Total',
      render: (r: any) => <span className="font-bold text-primary-700">{format(r.totalValue || 0)}</span>,
      className: 'text-right',
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Valuasi Inventori</h1>
          <p className="text-sm text-gray-500">Laporan nilai total persediaan barang berdasarkan HPP ({currency})</p>
        </div>
        <button className="btn btn-secondary"><Download size={14} /> Export Excel</button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="card p-5">
          <p className="text-xs text-gray-500 uppercase tracking-wide">Total Nilai Inventori</p>
          <p className="text-2xl font-bold text-primary-700 mt-1">{format(totalValue)}</p>
          <div className="flex items-center gap-1 mt-2 text-green-600 text-xs">
            <TrendingUp size={12} /><span>HPP weighted average · {currency}</span>
          </div>
        </div>
        <div className="card p-5">
          <p className="text-xs text-gray-500 uppercase tracking-wide">Total SKU</p>
          <p className="text-2xl font-bold text-gray-800 mt-1">{valuation.length.toLocaleString('id-ID')}</p>
          <p className="text-xs text-gray-400 mt-2">{Object.keys(categoryMap).length} kategori</p>
        </div>
        <div className="card p-5">
          <p className="text-xs text-gray-500 uppercase tracking-wide">Total Unit</p>
          <p className="text-2xl font-bold text-gray-800 mt-1">{totalQty.toLocaleString('id-ID')}</p>
          <p className="text-xs text-gray-400 mt-2">Semua gudang</p>
        </div>
      </div>

      {/* Chart + Filter */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="card col-span-2">
          <h3 className="font-semibold text-sm mb-4">Distribusi Nilai per Kategori ({currency})</h3>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" tickFormatter={v => format(v, { compact: true })} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={110} />
                <Tooltip formatter={(v: number) => [format(v), 'Nilai']} />
                <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                  {chartData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-52 flex flex-col items-center justify-center text-gray-300">
              <Package size={32} className="mb-2" />
              <span className="text-sm">Memuat data...</span>
            </div>
          )}
        </div>

        <div className="card">
          <h3 className="font-semibold text-sm mb-4">Filter</h3>
          <div className="space-y-3">
            <div>
              <label className="form-label">Gudang</label>
              <select className="form-select" value={warehouseId} onChange={e => setWarehouseId(e.target.value)}>
                <option value="">Semua Gudang</option>
                {warehouses.map((w: any) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </div>
            <div className="pt-2 border-t">
              <p className="text-xs text-gray-500 mb-2">Catatan:</p>
              <ul className="text-xs text-gray-400 space-y-1">
                <li>• Metode Weighted Average Cost (WAC)</li>
                <li>• Nilai = Qty × HPP per unit</li>
                <li>• Mata uang: <strong>{currency}</strong></li>
                <li>• Update real-time setiap mutasi stok</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <div className="card p-0">
        <DataTable
          columns={columns}
          data={valuation}
          loading={isLoading}
          emptyText="Tidak ada data valuasi stok"
        />
      </div>
    </div>
  );
}
