import { useQuery } from '@tanstack/react-query';
import { biApi } from '../../api/client';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { TrendingUp, Wallet, ShoppingCart, Package } from 'lucide-react';
import { useCurrencyStore } from '../../store/currencyStore';

export default function BiDashboardPage() {
  const { data, isLoading } = useQuery({ queryKey: ['bi-dashboard'], queryFn: () => biApi.getDashboard() });
  const { format: fmt } = useCurrencyStore();
  const d = data?.data?.data;
  const kpi = d?.kpi;
  const series = (d?.salesSeries || []).map((s: any) => ({ month: s.month.slice(2), total: s.total }));
  const top = d?.topCustomers || [];

  const cards = [
    { label: 'Penjualan Bulan Ini', value: kpi?.salesThisMonth, icon: TrendingUp, color: 'text-blue-600 bg-blue-50' },
    { label: 'Piutang Berjalan (AR)', value: kpi?.arOutstanding, icon: ShoppingCart, color: 'text-orange-600 bg-orange-50' },
    { label: 'Hutang Berjalan (AP)', value: kpi?.apOutstanding, icon: Wallet, color: 'text-red-600 bg-red-50' },
    { label: 'Nilai Persediaan', value: kpi?.inventoryValue, icon: Package, color: 'text-green-600 bg-green-50' },
  ];

  return (
    <div>
      <div className="page-header"><div><h1 className="page-title">Dashboard BI</h1><p className="text-sm text-gray-500">Ringkasan kinerja bisnis</p></div></div>
      {isLoading ? <p className="p-8 text-center text-gray-400">Memuat...</p> : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
            {cards.map((c, i) => (
              <div key={i} className="card p-4 flex items-center gap-3">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${c.color}`}><c.icon size={20} /></div>
                <div><p className="text-xs text-gray-500">{c.label}</p><p className="text-lg font-bold text-gray-800">{fmt(c.value || 0)}</p></div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="card lg:col-span-2">
              <h3 className="font-semibold text-sm mb-3">Tren Penjualan 6 Bulan</h3>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={series}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" fontSize={12} /><YAxis fontSize={11} tickFormatter={(v) => `${(v / 1e6).toFixed(0)}jt`} />
                  <Tooltip formatter={(v: any) => fmt(v)} />
                  <Bar dataKey="total" fill="#6366f1" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="card">
              <h3 className="font-semibold text-sm mb-3">Top 5 Pelanggan</h3>
              <div className="space-y-2">
                {top.map((t: any, i: number) => (
                  <div key={i} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2"><span className="w-5 h-5 rounded-full bg-primary-100 text-primary-700 text-xs flex items-center justify-center font-bold">{i + 1}</span>{t.name}</span>
                    <span className="font-semibold">{fmt(t.total)}</span>
                  </div>
                ))}
                {top.length === 0 && <p className="text-gray-400 text-sm">Belum ada data</p>}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
