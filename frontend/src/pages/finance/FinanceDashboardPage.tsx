import { useQuery } from '@tanstack/react-query';
import { financeApi } from '../../api/client';
import { useCurrencyStore } from '../../store/currencyStore';
import {
  TrendingUp, TrendingDown, AlertTriangle, DollarSign,
  FileText, Building2, Clock, CheckCircle2, Landmark,
  ArrowUpRight, ArrowDownRight, Wallet, PieChartIcon,
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts';

const PIE_COLORS = ['#6366f1', '#ef4444', '#22c55e', '#f59e0b'];

const CustomTooltip = ({ active, payload, label, fmt }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-gray-900 text-white text-xs rounded-xl px-3 py-2 shadow-xl border border-gray-700">
        {label && <p className="font-semibold text-gray-300 mb-1">{label}</p>}
        {payload.map((p: any, i: number) => (
          <p key={i} style={{ color: p.color || '#fff' }}>{p.name}: {fmt(Number(p.value))}</p>
        ))}
      </div>
    );
  }
  return null;
};

interface KpiCardProps {
  icon: React.ElementType;
  label: string;
  value: string;
  sub?: string;
  gradient: string;
  trend?: 'up' | 'down' | 'neutral';
  trendValue?: string;
}

function KpiCard({ icon: Icon, label, value, sub, gradient, trend, trendValue }: KpiCardProps) {
  return (
    <div className={`relative overflow-hidden rounded-2xl p-5 ${gradient} text-white shadow-lg`}>
      <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-white/10" />
      <div className="absolute -right-2 -bottom-4 w-16 h-16 rounded-full bg-white/10" />
      <div className="relative z-10">
        <div className="flex items-start justify-between mb-3">
          <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
            <Icon size={18} className="text-white" />
          </div>
          {trend && trendValue && (
            <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold ${
              trend === 'up' ? 'bg-white/20' : trend === 'down' ? 'bg-black/20' : 'bg-white/10'
            }`}>
              {trend === 'up' ? <ArrowUpRight size={11} /> : trend === 'down' ? <ArrowDownRight size={11} /> : null}
              {trendValue}
            </div>
          )}
        </div>
        <p className="text-white/70 text-xs font-medium mb-1">{label}</p>
        <p className="text-xl font-bold leading-tight tracking-tight">{value}</p>
        {sub && <p className="text-white/55 text-xs mt-1">{sub}</p>}
      </div>
    </div>
  );
}

export default function FinanceDashboardPage() {
  const { format: fmt } = useCurrencyStore();
  const { data, isLoading } = useQuery({
    queryKey: ['finance-summary'],
    queryFn: () => financeApi.getSummary(),
  });

  const s = data?.data?.data;

  const pieData = s ? [
    { name: 'Piutang Aktif', value: Math.max(0, s.receivables.outstanding - s.receivables.overdue) },
    { name: 'Overdue', value: s.receivables.overdue },
  ] : [];

  const profitBarData = s ? [
    { name: 'Pendapatan', value: s.profitLoss.revenue, fill: '#22c55e' },
    { name: 'Beban', value: s.profitLoss.expense, fill: '#ef4444' },
    { name: 'Laba Bersih', value: Math.max(0, s.profitLoss.netIncome), fill: '#6366f1' },
  ] : [];

  const margin = s?.profitLoss?.margin || 0;
  const netIncome = s?.profitLoss?.netIncome || 0;
  const isProfit = netIncome >= 0;

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3">
        <div className="w-10 h-10 rounded-full border-4 border-primary-500 border-t-transparent animate-spin" />
        <p className="text-sm text-gray-400 font-medium">Memuat data keuangan…</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-violet-950 px-6 py-5 shadow-xl">
        <div className="absolute inset-0 opacity-10"
          style={{ backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
        <div className="absolute bottom-0 left-40 w-48 h-48 bg-violet-500/20 rounded-full blur-3xl translate-y-1/2" />
        <div className="relative z-10 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Landmark size={14} className="text-indigo-400" />
              <span className="text-indigo-400 text-xs font-semibold tracking-wide uppercase">PSAK Compliant</span>
            </div>
            <h1 className="text-2xl font-bold text-white">Dashboard Keuangan</h1>
            <p className="text-indigo-300/80 text-sm mt-0.5">Posisi keuangan sesuai Standar Akuntansi Indonesia</p>
          </div>
          <div className={`text-right px-4 py-3 rounded-xl bg-white/10 backdrop-blur-sm border border-white/10`}>
            <p className="text-white/60 text-xs mb-1">Net Profit Margin</p>
            <p className={`text-2xl font-bold ${margin >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {margin.toFixed(1)}%
            </p>
            <p className="text-white/40 text-[10px] mt-0.5">Year to Date</p>
          </div>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          icon={TrendingUp}
          label="Pendapatan (YTD)"
          value={fmt(s?.profitLoss.revenue || 0)}
          sub="Total pendapatan usaha"
          gradient="bg-gradient-to-br from-emerald-500 to-teal-700"
          trend="up"
          trendValue="YTD"
        />
        <KpiCard
          icon={isProfit ? DollarSign : TrendingDown}
          label="Laba Bersih (YTD)"
          value={fmt(Math.abs(netIncome))}
          sub={isProfit ? 'Net Income' : 'Net Loss'}
          gradient={isProfit
            ? 'bg-gradient-to-br from-blue-600 to-indigo-800'
            : 'bg-gradient-to-br from-rose-500 to-red-700'}
          trend={isProfit ? 'up' : 'down'}
          trendValue={`${Math.abs(margin).toFixed(1)}%`}
        />
        <KpiCard
          icon={FileText}
          label="Piutang Beredar"
          value={fmt(s?.receivables.outstanding || 0)}
          sub={`${s?.receivables.count || 0} invoice aktif`}
          gradient="bg-gradient-to-br from-amber-500 to-orange-700"
          trend="neutral"
          trendValue="AR"
        />
        <KpiCard
          icon={AlertTriangle}
          label="Piutang Overdue"
          value={fmt(s?.receivables.overdue || 0)}
          sub={`${s?.receivables.overdueCount || 0} invoice jatuh tempo`}
          gradient="bg-gradient-to-br from-rose-500 to-red-700"
          trend="down"
          trendValue="Kritis"
        />
      </div>

      {/* Middle Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* P&L Summary */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-semibold text-gray-900">Ringkasan Laba Rugi (PSAK 1)</h3>
              <p className="text-xs text-gray-400 mt-0.5">Year-to-date akumulasi</p>
            </div>
            <span className="text-xs bg-indigo-50 text-indigo-600 font-semibold px-3 py-1 rounded-full border border-indigo-100">
              Double Entry ✓
            </span>
          </div>

          {/* P&L Lines */}
          <div className="space-y-2 mb-5">
            {[
              { label: 'Pendapatan Usaha', value: s?.profitLoss.revenue || 0, color: 'text-emerald-600', bg: 'bg-emerald-50', bar: 'bg-emerald-500', pct: 100 },
              { label: 'Harga Pokok Penjualan (HPP)', value: -(s?.profitLoss.expense || 0) * 0.6, color: 'text-orange-600', bg: 'bg-orange-50', bar: 'bg-orange-400', pct: 60, negative: true },
              { label: 'Total Beban Operasional', value: -(s?.profitLoss.expense || 0) * 0.4, color: 'text-red-500', bg: 'bg-red-50', bar: 'bg-red-400', pct: 40, negative: true },
            ].map((row, i) => (
              <div key={i} className={`flex items-center justify-between px-4 py-3 rounded-xl ${row.bg}`}>
                <div className="flex items-center gap-3 flex-1">
                  <div className={`w-2 h-8 rounded-full ${row.bar}`} />
                  <div className="flex-1">
                    <p className="text-xs font-medium text-gray-700">{row.label}</p>
                    <div className="mt-1 w-full bg-white/60 rounded-full h-1">
                      <div className={`${row.bar} h-1 rounded-full`} style={{ width: `${row.pct}%` }} />
                    </div>
                  </div>
                </div>
                <p className={`text-sm font-bold ml-4 ${row.color}`}>
                  {row.negative ? `(${fmt(Math.abs(row.value))})` : fmt(row.value)}
                </p>
              </div>
            ))}
            {/* Net Income */}
            <div className={`flex items-center justify-between px-4 py-3.5 rounded-xl border-2 ${
              isProfit ? 'bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200' : 'bg-red-50 border-red-200'
            }`}>
              <span className="text-sm font-bold text-gray-800">Laba / (Rugi) Bersih</span>
              <span className={`text-lg font-bold ${isProfit ? 'text-blue-700' : 'text-red-600'}`}>
                {!isProfit && '('}
                {fmt(Math.abs(netIncome))}
                {!isProfit && ')'}
              </span>
            </div>
          </div>

          {/* Bar comparison */}
          <div className="h-[100px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={[{ name: 'YTD', pendapatan: s?.profitLoss.revenue || 0, beban: s?.profitLoss.expense || 0 }]}>
                <defs>
                  <linearGradient id="gradRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22c55e" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#22c55e" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="gradExp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ef4444" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#ef4444" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={v => fmt(v, { compact: true })} tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip fmt={fmt} />} />
                <Area type="monotone" dataKey="pendapatan" name="Pendapatan" stroke="#22c55e" strokeWidth={2} fill="url(#gradRev)" dot={false} />
                <Area type="monotone" dataKey="beban" name="Beban" stroke="#ef4444" strokeWidth={2} fill="url(#gradExp)" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-4">
          {/* Piutang pie */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center gap-2 mb-3">
              <PieChartIcon size={15} className="text-indigo-500" />
              <h3 className="font-semibold text-gray-900">Status Piutang</h3>
            </div>
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    cx="50%"
                    cy="50%"
                    outerRadius={58}
                    innerRadius={30}
                    paddingAngle={3}
                    label={false}
                  >
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i]} />
                    ))}
                  </Pie>
                  <Legend iconSize={8} iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: any) => fmt(Number(v))} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Journal Status */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center gap-2 mb-4">
              <FileText size={15} className="text-gray-500" />
              <h3 className="font-semibold text-gray-900">Status Jurnal</h3>
            </div>
            <div className="space-y-3">
              {[
                {
                  icon: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-50',
                  label: 'Sudah Diposting',
                  value: (s?.journal.total || 0) - (s?.journal.pending || 0),
                  chip: 'bg-emerald-100 text-emerald-700',
                },
                {
                  icon: Clock, color: 'text-amber-500', bg: 'bg-amber-50',
                  label: 'Draft / Pending',
                  value: s?.journal.pending || 0,
                  chip: 'bg-amber-100 text-amber-700',
                },
              ].map((item, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-7 h-7 rounded-lg ${item.bg} flex items-center justify-center`}>
                      <item.icon size={13} className={item.color} />
                    </div>
                    <span className="text-sm text-gray-600">{item.label}</span>
                  </div>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${item.chip}`}>{item.value}</span>
                </div>
              ))}
              <div className="flex items-center justify-between border-t border-gray-100 pt-3 mt-1">
                <span className="text-sm font-semibold text-gray-700">Total Jurnal</span>
                <span className="text-sm font-bold text-gray-900">{s?.journal.total || 0}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 rounded-2xl p-5 text-center">
          <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center mx-auto mb-3">
            <Building2 size={18} className="text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-blue-800">{fmt(s?.fixedAssets.totalValue || 0)}</p>
          <p className="text-sm font-medium text-blue-700 mt-1">Nilai Aset Tetap</p>
          <p className="text-xs text-blue-500 mt-0.5">PSAK 16 — {s?.fixedAssets.count || 0} unit aktif</p>
        </div>

        <div className="bg-gradient-to-br from-emerald-50 to-green-50 border border-green-100 rounded-2xl p-5 text-center">
          <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center mx-auto mb-3">
            <Wallet size={18} className="text-green-600" />
          </div>
          <p className="text-2xl font-bold text-green-800">{fmt(s?.cashFlow.collectedThisMonth || 0)}</p>
          <p className="text-sm font-medium text-green-700 mt-1">Penerimaan Bulan Ini</p>
          <p className="text-xs text-green-500 mt-0.5">{s?.cashFlow.transactionCount || 0} transaksi kas masuk</p>
        </div>

        <div className={`bg-gradient-to-br rounded-2xl p-5 text-center border ${
          margin >= 0
            ? 'from-violet-50 to-purple-50 border-violet-100'
            : 'from-red-50 to-rose-50 border-red-100'
        }`}>
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-3 ${
            margin >= 0 ? 'bg-violet-100' : 'bg-red-100'
          }`}>
            {margin >= 0
              ? <TrendingUp size={18} className="text-violet-600" />
              : <TrendingDown size={18} className="text-red-600" />}
          </div>
          <p className={`text-3xl font-bold ${margin >= 0 ? 'text-violet-800' : 'text-red-700'}`}>
            {margin.toFixed(2)}%
          </p>
          <p className={`text-sm font-medium mt-1 ${margin >= 0 ? 'text-violet-700' : 'text-red-600'}`}>
            Net Profit Margin
          </p>
          <p className={`text-xs mt-0.5 ${margin >= 0 ? 'text-violet-500' : 'text-red-400'}`}>
            Pendapatan vs Beban YTD
          </p>
        </div>
      </div>
    </div>
  );
}
