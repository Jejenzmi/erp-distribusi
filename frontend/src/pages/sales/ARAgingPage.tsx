import { useQuery } from '@tanstack/react-query';
import { salesApi } from '../../api/client';
import { AlertTriangle, TrendingDown, RefreshCw } from 'lucide-react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const bucketColors: Record<string, string> = {
  'CURRENT': '#22c55e', '1-30': '#f59e0b', '31-60': '#f97316', '61-90': '#ef4444', '91+': '#7f1d1d',
};

const rp = (v: number) => `Rp ${v >= 1_000_000 ? (v / 1_000_000).toFixed(1) + ' Jt' : v.toLocaleString('id-ID')}`;

export default function ARAgingPage() {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['ar-aging'],
    queryFn: salesApi.getARAging,
  });

  const result = data?.data?.data || {};
  const items = result.items || [];
  const summary = result.summary || {};

  const chartData = Object.entries(summary).map(([bucket, amount]) => ({
    bucket: bucket === 'CURRENT' ? 'Belum JT' : `${bucket} hari`,
    amount: amount as number,
    fill: bucketColors[bucket] || '#94a3b8',
  }));

  const totalOutstanding = Object.values(summary).reduce((s: number, v) => s + (v as number), 0);

  // Group by customer
  const byCustomer: Record<string, { name: string; buckets: Record<string, number>; total: number }> = {};
  items.forEach((item: any) => {
    const cid = item.customer?.id;
    if (!cid) return;
    if (!byCustomer[cid]) byCustomer[cid] = { name: item.customer?.name, buckets: {}, total: 0 };
    byCustomer[cid].buckets[item.bucket] = (byCustomer[cid].buckets[item.bucket] || 0) + item.outstanding;
    byCustomer[cid].total += item.outstanding;
  });
  const customerList = Object.values(byCustomer).sort((a, b) => b.total - a.total);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">AR Aging — Umur Piutang</h1>
          <p className="text-sm text-gray-500">Analisis aging piutang pelanggan</p>
        </div>
        <button className="btn btn-secondary" onClick={() => refetch()} disabled={isLoading}>
          <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-5 gap-3 mb-6">
        {Object.entries(summary).map(([bucket, amount]) => (
          <div key={bucket} className="card p-4">
            <p className="text-xs font-semibold text-gray-400 mb-1">{bucket === 'CURRENT' ? 'Belum Jatuh Tempo' : `${bucket} Hari`}</p>
            <p className="text-lg font-bold" style={{ color: bucketColors[bucket] }}>{rp(amount as number)}</p>
          </div>
        ))}
      </div>

      {/* Total & Chart */}
      <div className="grid grid-cols-3 gap-6 mb-6">
        <div className="card col-span-1 flex flex-col justify-center">
          <p className="text-sm text-gray-500 mb-1">Total Piutang Beredar</p>
          <p className="text-3xl font-bold text-gray-900">{rp(totalOutstanding)}</p>
          <div className="mt-4 p-3 bg-red-50 rounded-xl">
            <p className="text-xs text-red-600 font-medium flex items-center gap-1">
              <AlertTriangle size={12} /> Jatuh tempo (31+ hari):
            </p>
            <p className="font-bold text-red-700 mt-0.5">
              {rp(((summary['31-60'] as number) || 0) + ((summary['61-90'] as number) || 0) + ((summary['91+'] as number) || 0))}
            </p>
          </div>
        </div>
        <div className="card col-span-2">
          <h3 className="mb-4">Distribusi Aging</h3>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={chartData} barSize={36}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="bucket" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={v => `${(v / 1_000_000).toFixed(0)}Jt`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => [rp(v), 'Outstanding']} />
              <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                {chartData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Per Customer Table */}
      <div className="card p-0">
        <div className="p-4 border-b border-gray-100">
          <h3>Aging Per Pelanggan</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Pelanggan</th>
                <th className="text-right">Belum JT</th>
                <th className="text-right">1-30 Hari</th>
                <th className="text-right">31-60 Hari</th>
                <th className="text-right">61-90 Hari</th>
                <th className="text-right">91+ Hari</th>
                <th className="text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {customerList.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-8 text-gray-400">Tidak ada piutang beredar</td></tr>
              ) : customerList.map((c, i) => (
                <tr key={i}>
                  <td className="font-medium">{c.name}</td>
                  {['CURRENT', '1-30', '31-60', '61-90', '91+'].map(b => (
                    <td key={b} className="text-right text-sm">
                      {c.buckets[b] ? (
                        <span className={`font-medium ${b !== 'CURRENT' && c.buckets[b] > 0 ? 'text-red-600' : ''}`}>
                          Rp {(c.buckets[b] || 0).toLocaleString('id-ID')}
                        </span>
                      ) : <span className="text-gray-300">-</span>}
                    </td>
                  ))}
                  <td className="text-right font-bold">Rp {c.total.toLocaleString('id-ID')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
