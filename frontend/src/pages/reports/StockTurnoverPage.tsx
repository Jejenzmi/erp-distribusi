import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportApi } from '../../api/client';
import DataTable from '../../components/ui/DataTable';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Download, ArrowUpRight, RotateCcw } from 'lucide-react';
import { useCurrencyStore } from '../../store/currencyStore';

export default function StockTurnoverPage() {
  const [period, setPeriod] = useState(12);
  const { format, currency } = useCurrencyStore();

  const { data, isLoading } = useQuery({
    queryKey: ['stock-turnover', period],
    queryFn: () => reportApi.getStockTurnover({ months: period }),
  });

  // API returns array directly in data.data
  const items: any[] = data?.data?.data || [];

  const avgTurnover = items.length > 0
    ? items.reduce((s, r) => s + (r.turnoverRatio || 0), 0) / items.length
    : 0;

  const highTurnover = items.filter(r => r.turnoverRatio >= 6);
  const medTurnover  = items.filter(r => r.turnoverRatio >= 2 && r.turnoverRatio < 6);
  const lowTurnover  = items.filter(r => r.turnoverRatio < 2);

  const getTurnoverBadge = (ratio: number) => {
    if (ratio >= 6) return <span className="badge badge-green">Tinggi</span>;
    if (ratio >= 2) return <span className="badge badge-yellow">Sedang</span>;
    return <span className="badge badge-red">Rendah</span>;
  };

  const getTurnoverColor = (ratio: number) => {
    if (ratio >= 6) return '#22c55e';
    if (ratio >= 2) return '#f59e0b';
    return '#ef4444';
  };

  const chartData = [...items]
    .sort((a, b) => (b.turnoverRatio || 0) - (a.turnoverRatio || 0))
    .slice(0, 8)
    .map(r => ({
      name: r.product?.name?.substring(0, 16) || '-',
      ratio: parseFloat((r.turnoverRatio || 0).toFixed(1)),
    }));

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
      key: 'soldQty', header: `Qty Terjual (${period}bln)`,
      render: (r: any) => <span className="font-semibold">{(r.soldQty || 0).toLocaleString('id-ID')}</span>,
      className: 'text-right',
    },
    {
      key: 'avgStock', header: 'Rata-rata Stok',
      render: (r: any) => <span>{(r.avgStock || 0).toLocaleString('id-ID')}</span>,
      className: 'text-right',
    },
    {
      key: 'turnoverRatio', header: 'Rasio Turnover',
      render: (r: any) => (
        <div className="text-right">
          <p className="font-bold text-lg" style={{ color: getTurnoverColor(r.turnoverRatio || 0) }}>
            {(r.turnoverRatio || 0).toFixed(1)}x
          </p>
        </div>
      ),
      className: 'text-right',
    },
    {
      key: 'daysSalesInventory', header: 'DSI (hari)',
      render: (r: any) => (
        <div className="text-right">
          <p className="text-sm font-medium">{r.daysSalesInventory ? Math.round(r.daysSalesInventory) : '-'}</p>
          <p className="text-xs text-gray-400">hari/siklus</p>
        </div>
      ),
      className: 'text-right',
    },
    { key: 'grade', header: 'Grade', render: (r: any) => getTurnoverBadge(r.turnoverRatio || 0) },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Stock Turnover Analysis</h1>
          <p className="text-sm text-gray-500">Analisis perputaran stok — efisiensi pengelolaan inventori ({currency})</p>
        </div>
        <button className="btn btn-secondary"><Download size={14} /> Export Excel</button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="card p-5">
          <p className="text-xs text-gray-500 uppercase tracking-wide">Avg. Turnover Ratio</p>
          <p className="text-3xl font-bold text-primary-700 mt-1">{avgTurnover.toFixed(1)}x</p>
          <div className="flex items-center gap-1 mt-2 text-green-600 text-xs">
            <ArrowUpRight size={12} /><span>Per {period} bulan</span>
          </div>
        </div>
        <div className="card p-5 border-l-4 border-green-400">
          <p className="text-xs text-gray-500 uppercase tracking-wide">Tinggi (≥6x)</p>
          <p className="text-2xl font-bold text-green-700 mt-1">{highTurnover.length}</p>
          <p className="text-xs text-gray-400 mt-1">produk cepat laku</p>
        </div>
        <div className="card p-5 border-l-4 border-yellow-400">
          <p className="text-xs text-gray-500 uppercase tracking-wide">Sedang (2–6x)</p>
          <p className="text-2xl font-bold text-yellow-700 mt-1">{medTurnover.length}</p>
          <p className="text-xs text-gray-400 mt-1">perlu optimasi</p>
        </div>
        <div className="card p-5 border-l-4 border-red-400">
          <p className="text-xs text-gray-500 uppercase tracking-wide">Rendah (&lt;2x)</p>
          <p className="text-2xl font-bold text-red-700 mt-1">{lowTurnover.length}</p>
          <p className="text-xs text-gray-400 mt-1">strategi promo</p>
        </div>
      </div>

      {/* Chart + Period */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="card col-span-2">
          <h3 className="font-semibold text-sm mb-4">Top 8 Produk — Turnover Tertinggi</h3>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData} margin={{ top: 5, right: 10, bottom: 45 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-30} textAnchor="end" interval={0} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: number) => [`${v}x`, 'Rasio']} />
                <Bar dataKey="ratio" radius={[4, 4, 0, 0]}>
                  {chartData.map((entry, i) => <Cell key={i} fill={getTurnoverColor(entry.ratio)} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-52 flex items-center justify-center text-gray-300 text-sm">
              {isLoading ? 'Memuat data...' : 'Belum ada data turnover'}
            </div>
          )}
        </div>

        <div className="card">
          <h3 className="font-semibold text-sm mb-4">Periode Analisis</h3>
          <div className="space-y-2">
            {[3, 6, 12, 24].map(m => (
              <button
                key={m}
                onClick={() => setPeriod(m)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                  period === m ? 'bg-primary-600 text-white' : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                }`}
              >
                <span>{m} bulan terakhir</span>
                {period === m && <RotateCcw size={14} />}
              </button>
            ))}
          </div>
          <div className="mt-4 pt-4 border-t">
            <p className="text-xs text-gray-400">
              <strong>DSI</strong> = Days Sales of Inventory<br />
              = (Avg. Stok / COGS) × 365<br />
              Semakin rendah = semakin efisien
            </p>
          </div>
        </div>
      </div>

      <div className="card p-0">
        <DataTable columns={columns} data={items} loading={isLoading} emptyText="Tidak ada data turnover" />
      </div>
    </div>
  );
}
