import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportApi } from '../../api/client';
import DataTable from '../../components/ui/DataTable';
import { TrendingDown, AlertTriangle, Download, Package } from 'lucide-react';
import { useCurrencyStore } from '../../store/currencyStore';

export default function SlowMovingPage() {
  const [days, setDays] = useState(90);
  const { format, currency } = useCurrencyStore();

  const { data, isLoading } = useQuery({
    queryKey: ['slow-moving', days],
    queryFn: () => reportApi.getSlowMoving({ days }),
  });

  // API returns array directly in data.data
  const items: any[] = data?.data?.data || [];

  const criticalItems = items.filter(r => (r.daysSinceLastMove ?? 999) >= 180);
  const warningItems = items.filter(r => (r.daysSinceLastMove ?? 0) >= 90 && (r.daysSinceLastMove ?? 0) < 180);
  const watchItems = items.filter(r => (r.daysSinceLastMove ?? 0) < 90);
  const totalDeadStockValue = criticalItems.reduce((s, r) => s + (r.stockValue || 0), 0);

  const getBadge = (d: number | null) => {
    const days = d ?? 999;
    if (days >= 180) return <span className="badge badge-red flex items-center gap-1 w-fit"><AlertTriangle size={10} /> Dead Stock</span>;
    if (days >= 90)  return <span className="badge badge-yellow">Lambat</span>;
    return <span className="badge badge-blue">Perhatian</span>;
  };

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
      key: 'currentQty', header: 'Stok',
      render: (r: any) => <span className="font-semibold">{(r.currentQty || 0).toLocaleString('id-ID')}</span>,
      className: 'text-right',
    },
    {
      key: 'daysSinceLastMove', header: 'Tidak Bergerak',
      render: (r: any) => {
        const d = r.daysSinceLastMove ?? 999;
        return (
          <div className="text-right">
            <p className={`font-bold text-sm ${d >= 180 ? 'text-red-600' : d >= 90 ? 'text-yellow-600' : 'text-blue-600'}`}>
              {d >= 999 ? '∞' : d} hari
            </p>
          </div>
        );
      },
      className: 'text-right',
    },
    {
      key: 'lastMovement', header: 'Terakhir Bergerak',
      render: (r: any) => (
        <span className="text-xs text-gray-500">
          {r.lastMovement ? new Date(r.lastMovement).toLocaleDateString('id-ID') : 'Tidak ada'}
        </span>
      ),
    },
    {
      key: 'stockValue', header: `Nilai Stok (${currency})`,
      render: (r: any) => <span className="font-medium">{format(r.stockValue || 0)}</span>,
      className: 'text-right',
    },
    { key: 'status', header: 'Kategori', render: (r: any) => getBadge(r.daysSinceLastMove) },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Slow Moving Report</h1>
          <p className="text-sm text-gray-500">Identifikasi barang tidak bergerak yang mengikat modal ({currency})</p>
        </div>
        <button className="btn btn-secondary"><Download size={14} /> Export Excel</button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="card p-4 border-l-4 border-red-400">
          <div className="flex items-center gap-2 mb-1">
            <TrendingDown size={14} className="text-red-500" />
            <p className="text-xs font-semibold text-red-600 uppercase">Dead Stock (≥180 hari)</p>
          </div>
          <p className="text-2xl font-bold text-gray-800">{criticalItems.length}</p>
          <p className="text-xs text-red-500 mt-1">Nilai: {format(totalDeadStockValue)}</p>
        </div>
        <div className="card p-4 border-l-4 border-yellow-400">
          <div className="flex items-center gap-2 mb-1">
            <AlertTriangle size={14} className="text-yellow-500" />
            <p className="text-xs font-semibold text-yellow-600 uppercase">Lambat (90–179 hari)</p>
          </div>
          <p className="text-2xl font-bold text-gray-800">{warningItems.length}</p>
          <p className="text-xs text-gray-400 mt-1">Perlu perhatian</p>
        </div>
        <div className="card p-4 border-l-4 border-blue-400">
          <div className="flex items-center gap-2 mb-1">
            <Package size={14} className="text-blue-500" />
            <p className="text-xs font-semibold text-blue-600 uppercase">Perhatian (&lt;90 hari)</p>
          </div>
          <p className="text-2xl font-bold text-gray-800">{watchItems.length}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold text-gray-500 uppercase">Total Item</p>
          <p className="text-2xl font-bold text-gray-800 mt-1">{items.length}</p>
          <p className="text-xs text-gray-400 mt-1">Dari semua gudang</p>
        </div>
      </div>

      {/* Filter */}
      <div className="card mb-4">
        <div className="flex items-center gap-4">
          <label className="text-sm font-medium text-gray-600">Tampilkan tidak bergerak lebih dari:</label>
          <div className="flex gap-2">
            {[30, 60, 90, 180, 365].map(d => (
              <button
                key={d}
                onClick={() => setDays(d)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${days === d ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
              >
                {d} hari
              </button>
            ))}
          </div>
        </div>
      </div>

      {criticalItems.length > 0 && (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl mb-4">
          <TrendingDown size={18} className="text-red-500 flex-shrink-0" />
          <div>
            <p className="font-semibold text-red-700">{criticalItems.length} item dead stock terdeteksi</p>
            <p className="text-sm text-red-500">Total nilai: <strong>{format(totalDeadStockValue)}</strong> — pertimbangkan diskon atau penghapusan.</p>
          </div>
        </div>
      )}

      <div className="card p-0">
        <DataTable columns={columns} data={items} loading={isLoading} emptyText={`Tidak ada item slow moving dalam ${days} hari terakhir`} />
      </div>
    </div>
  );
}
