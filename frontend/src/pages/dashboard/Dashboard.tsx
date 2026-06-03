import { useQuery } from '@tanstack/react-query';
import { reportApi } from '../../api/client';
import {
  Package, ShoppingCart, Users, Building2,
  AlertTriangle, TrendingUp, Receipt, Truck,
  ArrowUpRight, ArrowDownRight, ChevronRight,
  Zap, Activity,
} from 'lucide-react';
import GettingStartedWidget from '../../components/dashboard/GettingStartedWidget';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, BarChart, Bar,
} from 'recharts';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

function formatRupiah(val: number) {
  if (val >= 1_000_000_000) return `Rp ${(val / 1_000_000_000).toFixed(1)}M`;
  if (val >= 1_000_000) return `Rp ${(val / 1_000_000).toFixed(1)} Jt`;
  return `Rp ${val.toLocaleString('id-ID')}`;
}

interface GradientCardProps {
  title: string;
  value: string | number;
  sub?: string;
  icon: React.ElementType;
  gradient: string;
  trend?: 'up' | 'down' | 'neutral';
  trendLabel?: string;
}

function GradientCard({ title, value, sub, icon: Icon, gradient, trend, trendLabel }: GradientCardProps) {
  return (
    <div className={`relative overflow-hidden rounded-2xl p-5 ${gradient} text-white shadow-lg`}>
      {/* Background orb */}
      <div className="absolute -right-4 -top-4 w-24 h-24 rounded-full bg-white/10" />
      <div className="absolute -right-1 -top-1 w-14 h-14 rounded-full bg-white/10" />

      <div className="relative z-10">
        <div className="flex items-start justify-between mb-3">
          <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-sm">
            <Icon size={18} className="text-white" />
          </div>
          {trend && trendLabel && (
            <div className={`flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full ${
              trend === 'up' ? 'bg-white/20 text-white' :
              trend === 'down' ? 'bg-red-300/30 text-red-100' : 'bg-white/15 text-white/80'
            }`}>
              {trend === 'up' ? <ArrowUpRight size={11} /> : trend === 'down' ? <ArrowDownRight size={11} /> : null}
              {trendLabel}
            </div>
          )}
        </div>
        <p className="text-white/75 text-xs font-medium mb-1">{title}</p>
        <p className="text-2xl font-bold leading-tight tracking-tight">{value}</p>
        {sub && <p className="text-white/60 text-xs mt-1">{sub}</p>}
      </div>
    </div>
  );
}

function MiniStatCard({ title, value, icon: Icon, color }: { title: string; value: string | number; icon: React.ElementType; color: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-4 flex items-center gap-3 shadow-sm hover:shadow-md transition-shadow">
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${color}`}>
        <Icon size={16} className="text-white" />
      </div>
      <div>
        <p className="text-xs text-gray-500 font-medium">{title}</p>
        <p className="text-sm font-bold text-gray-900">{value}</p>
      </div>
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-gray-900 text-white text-xs rounded-xl px-3 py-2 shadow-xl border border-gray-700">
        <p className="font-semibold text-gray-300 mb-1">{label}</p>
        {payload.map((p: any, i: number) => (
          <p key={i} style={{ color: p.color }}>{formatRupiah(p.value)}</p>
        ))}
      </div>
    );
  }
  return null;
};

export default function Dashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => reportApi.getDashboard(),
    refetchInterval: 300000,
  });

  const stats = data?.data?.data?.summary;
  const topProducts = data?.data?.data?.topProducts || [];
  const salesTrend = (data?.data?.data?.salesTrend || []).map((t: { orderDate: string; _sum: { totalAmount: number }; _count: number }) => ({
    date: format(new Date(t.orderDate), 'dd MMM', { locale: id }),
    penjualan: t._sum.totalAmount || 0,
    order: t._count,
  }));

  const today = format(new Date(), "EEEE, dd MMMM yyyy", { locale: id });
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Selamat Pagi' : hour < 15 ? 'Selamat Siang' : hour < 18 ? 'Selamat Sore' : 'Selamat Malam';

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-900 px-6 py-5 shadow-xl">
        {/* Decorative dots grid */}
        <div className="absolute inset-0 opacity-10"
          style={{ backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
        {/* Glow blobs */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
        <div className="absolute bottom-0 left-32 w-48 h-48 bg-indigo-500/20 rounded-full blur-3xl translate-y-1/2" />

        <div className="relative z-10 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Zap size={14} className="text-yellow-400" />
              <span className="text-yellow-400 text-xs font-semibold tracking-wide uppercase">{greeting}</span>
            </div>
            <h1 className="text-2xl font-bold text-white leading-tight">Dashboard Eksekutif</h1>
            <p className="text-blue-300/80 text-sm mt-0.5">Ringkasan performa distribusi real-time</p>
          </div>
          <div className="text-right">
            <div className="flex items-center gap-2 justify-end mb-1">
              <Activity size={12} className="text-green-400 animate-pulse" />
              <span className="text-green-400 text-xs font-medium">Live</span>
            </div>
            <p className="text-white/60 text-xs">{today}</p>
            <p className="text-white/40 text-[10px] mt-0.5">Auto-refresh setiap 5 menit</p>
          </div>
        </div>
      </div>

      {/* Primary KPI — Gradient Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <GradientCard
          title="Nilai SO Bulan Ini"
          value={isLoading ? '—' : formatRupiah(stats?.soThisMonth?.amount || 0)}
          sub={`${stats?.soThisMonth?.count || 0} order aktif`}
          icon={TrendingUp}
          gradient="bg-gradient-to-br from-blue-600 to-blue-800"
          trend="up"
          trendLabel="+12%"
        />
        <GradientCard
          title="Total Produk Aktif"
          value={isLoading ? '—' : stats?.activeProducts || 0}
          sub="SKU tersedia"
          icon={Package}
          gradient="bg-gradient-to-br from-violet-600 to-purple-800"
          trend="up"
          trendLabel="+3"
        />
        <GradientCard
          title="SO Bulan Ini"
          value={isLoading ? '—' : stats?.soThisMonth?.count || 0}
          sub="Sales Order diproses"
          icon={ShoppingCart}
          gradient="bg-gradient-to-br from-emerald-500 to-teal-700"
          trend="up"
          trendLabel="+8%"
        />
        <GradientCard
          title="Faktur Jatuh Tempo"
          value={isLoading ? '—' : stats?.overdueInvoices?.count || 0}
          sub={formatRupiah(stats?.overdueInvoices?.amount || 0)}
          icon={Receipt}
          gradient="bg-gradient-to-br from-rose-500 to-red-700"
          trend="down"
          trendLabel="Perlu tindakan"
        />
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MiniStatCard title="Total Pelanggan" value={isLoading ? '—' : stats?.totalCustomers || 0} icon={Users} color="bg-orange-500" />
        <MiniStatCard title="Total Vendor" value={isLoading ? '—' : stats?.totalVendors || 0} icon={Building2} color="bg-teal-500" />
        <MiniStatCard title="Alert Expiry Kritis" value={isLoading ? '—' : stats?.expiryAlerts || 0} icon={AlertTriangle} color="bg-amber-500" />
        <MiniStatCard title="Transfer Pending" value={isLoading ? '—' : stats?.pendingTransfers || 0} icon={Truck} color="bg-indigo-500" />
      </div>

      {/* Getting Started Onboarding Widget */}
      <GettingStartedWidget />

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Sales Trend */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-semibold text-gray-900">Tren Penjualan</h3>
              <p className="text-xs text-gray-400 mt-0.5">Realisasi bulan berjalan</p>
            </div>
            <span className="inline-flex items-center gap-1.5 bg-green-50 text-green-700 text-xs font-semibold px-3 py-1 rounded-full border border-green-100">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
              Real-time
            </span>
          </div>
          {salesTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={salesTrend} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(v) => formatRupiah(v)} tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={80} />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="penjualan"
                  stroke="#3b82f6"
                  strokeWidth={2.5}
                  fill="url(#gradSales)"
                  dot={false}
                  activeDot={{ r: 5, fill: '#3b82f6', strokeWidth: 2, stroke: '#fff' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[220px] flex flex-col items-center justify-center text-gray-300">
              <TrendingUp size={32} className="mb-2" />
              <p className="text-sm">Belum ada data penjualan</p>
            </div>
          )}
        </div>

        {/* Top Products */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-gray-900">Top Produk</h3>
              <p className="text-xs text-gray-400 mt-0.5">Berdasarkan nilai penjualan</p>
            </div>
            <span className="text-xs text-gray-400">Bulan ini</span>
          </div>
          <div className="space-y-3.5">
            {topProducts.length > 0 ? topProducts.slice(0, 7).map((tp: { product: { code: string; name: string }; _sum: { lineTotal: number; quantity: number } }, idx: number) => {
              const pct = Math.min(100, ((tp._sum.lineTotal || 0) / (topProducts[0]?._sum?.lineTotal || 1)) * 100);
              const colors = ['bg-blue-500', 'bg-violet-500', 'bg-emerald-500', 'bg-amber-500', 'bg-rose-500', 'bg-teal-500', 'bg-indigo-500'];
              return (
                <div key={idx} className="flex items-center gap-3">
                  <span className={`w-5 h-5 rounded-md text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0 ${colors[idx % colors.length]}`}>
                    {idx + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-gray-800 truncate leading-tight">{tp.product?.name || '—'}</p>
                    <div className="w-full bg-gray-100 rounded-full h-1.5 mt-1.5">
                      <div className={`${colors[idx % colors.length]} h-1.5 rounded-full transition-all`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-gray-600 flex-shrink-0">{formatRupiah(tp._sum.lineTotal || 0)}</span>
                </div>
              );
            }) : (
              <div className="flex flex-col items-center justify-center py-8 text-gray-300">
                <Package size={28} className="mb-2" />
                <p className="text-sm">Belum ada data produk</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* AR Alert */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Piutang Jatuh Tempo</h3>
            <button className="flex items-center gap-1 text-xs text-primary-600 font-medium hover:underline">
              Detail <ChevronRight size={12} />
            </button>
          </div>
          <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-rose-50 to-red-50 border border-red-100 p-4">
            <div className="absolute right-0 top-0 bottom-0 w-1 bg-gradient-to-b from-rose-400 to-red-500 rounded-r-xl" />
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
                <AlertTriangle size={18} className="text-red-500" />
              </div>
              <div>
                <p className="text-xl font-bold text-red-700">{formatRupiah(stats?.overdueInvoices?.amount || 0)}</p>
                <p className="text-xs text-red-500 mt-0.5">
                  {stats?.overdueInvoices?.count || 0} faktur melewati jatuh tempo
                </p>
              </div>
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-3 flex items-center gap-1">
            <AlertTriangle size={10} className="text-amber-400" />
            Segera tindak lanjuti agar tidak mengganggu arus kas
          </p>
        </div>

        {/* PO Summary */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Purchase Order Bulan Ini</h3>
            <button className="flex items-center gap-1 text-xs text-primary-600 font-medium hover:underline">
              Detail <ChevronRight size={12} />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 rounded-xl p-4 text-center">
              <p className="text-3xl font-bold text-blue-700">{stats?.poThisMonth?.count || 0}</p>
              <p className="text-xs text-blue-500 mt-1 font-medium">Total PO</p>
            </div>
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-100 rounded-xl p-4 text-center">
              <p className="text-lg font-bold text-green-700 leading-tight">{formatRupiah(stats?.poThisMonth?.amount || 0)}</p>
              <p className="text-xs text-green-500 mt-1 font-medium">Total Nilai</p>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <div className="flex-1 bg-gray-100 rounded-full h-2">
              <div
                className="bg-gradient-to-r from-blue-500 to-indigo-600 h-2 rounded-full"
                style={{ width: `${Math.min(100, ((stats?.poThisMonth?.count || 0) / 50) * 100)}%` }}
              />
            </div>
            <span className="text-xs text-gray-400 font-medium">{stats?.poThisMonth?.count || 0}/50</span>
          </div>
        </div>
      </div>
    </div>
  );
}
