import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { financeApi } from '../../api/client';
import { useCurrencyStore } from '../../store/currencyStore';
import { ArrowUpCircle, ArrowDownCircle, TrendingUp } from 'lucide-react';
import ExportButtons from '../../components/ui/ExportButtons';
import { exportPdf, exportExcel, printReportArea } from '../../utils/export';
import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

export default function CashFlowPage() {
  const now = new Date();
  const [startDate, setStartDate] = useState(`${now.getFullYear()}-01-01`);
  const [endDate, setEndDate] = useState(now.toISOString().split('T')[0]);
  const { format: fmt } = useCurrencyStore();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['cash-flow', startDate, endDate],
    queryFn: () => financeApi.getCashFlow({ startDate, endDate }),
  });

  const cf = data?.data?.data;

  const chartData = cf ? [
    { name: 'Operasi', value: cf.operating.net },
    { name: 'Investasi', value: cf.investing.net },
    { name: 'Pendanaan', value: cf.financing.net },
    { name: 'Net', value: cf.netCashFlow },
  ] : [];

  function FlowSection({ title, data: d, icon, color }: { title: string; data: any; icon: React.ReactNode; color: string }) {
    return (
      <div className="border border-gray-200 rounded-xl overflow-hidden mb-4">
        <div className={`flex items-center justify-between px-4 py-3 ${color}`}>
          <div className="flex items-center gap-2">
            {icon}
            <span className="font-semibold">{title}</span>
          </div>
          <span className={`font-bold text-lg ${d.net >= 0 ? 'text-green-700' : 'text-red-600'}`}>
            {d.net >= 0 ? '+' : ''}{fmt(d.net)}
          </span>
        </div>
        <div className="divide-y divide-gray-50">
          {d.inflow > 0 && (
            <div className="flex justify-between px-4 py-2 bg-green-50/50">
              <span className="text-sm text-gray-600">Arus Masuk</span>
              <span className="text-sm font-medium text-green-700">+{fmt(d.inflow)}</span>
            </div>
          )}
          {d.outflow > 0 && (
            <div className="flex justify-between px-4 py-2 bg-red-50/50">
              <span className="text-sm text-gray-600">Arus Keluar</span>
              <span className="text-sm font-medium text-red-600">({fmt(d.outflow)})</span>
            </div>
          )}
          {d.items?.map((item: any, i: number) => item.amount !== 0 && (
            <div key={i} className="flex justify-between px-4 py-2 pl-8 hover:bg-gray-50">
              <span className="text-sm text-gray-600">{item.label}</span>
              <span className={`text-sm ${item.amount >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                {item.amount >= 0 ? '+' : ''}{fmt(item.amount)}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header" data-no-print>
        <div>
          <h1 className="page-title">Laporan Arus Kas</h1>
          <p className="text-sm text-gray-500">PSAK 2 — Cash Flow Statement (Metode Tidak Langsung)</p>
        </div>
        <div className="flex gap-2 flex-wrap items-center">
          <input type="date" className="form-input w-40" value={startDate} onChange={e => setStartDate(e.target.value)} />
          <span className="self-center text-gray-400 text-sm">s/d</span>
          <input type="date" className="form-input w-40" value={endDate} onChange={e => setEndDate(e.target.value)} />
          <button className="btn btn-secondary" onClick={() => refetch()}>Tampilkan</button>
          <ExportButtons
            onPrint={() => printReportArea('cf-report', 'Laporan Arus Kas')}
            onPdf={() => cf && exportPdf({
              title: 'LAPORAN ARUS KAS', psak: 'PSAK 2 — Cash Flow Statement',
              subtitle: `Periode ${startDate} s/d ${endDate}`,
              filename: `arus-kas-${startDate}-${endDate}.pdf`,
              columns: [{ header: 'Keterangan', dataKey: 'ket' }, { header: 'Nilai (Rp)', dataKey: 'val', align: 'right', width: 50 }],
              rows: [
                { ket: 'A. ARUS KAS OPERASIONAL', val: '' },
                { ket: '  Laba Bersih', val: Number(cf?.operatingActivities?.netIncome || 0).toLocaleString('id-ID') },
                { ket: '  Penyesuaian Non-Kas', val: Number(cf?.operatingActivities?.adjustments || 0).toLocaleString('id-ID') },
                { ket: 'Total Arus Operasional', val: Number(cf?.operatingActivities?.total || 0).toLocaleString('id-ID') },
                { ket: '', val: '' },
                { ket: 'B. ARUS KAS INVESTASI', val: '' },
                { ket: 'Total Arus Investasi', val: Number(cf?.investingActivities?.total || 0).toLocaleString('id-ID') },
                { ket: '', val: '' },
                { ket: 'C. ARUS KAS PENDANAAN', val: '' },
                { ket: 'Total Arus Pendanaan', val: Number(cf?.financingActivities?.total || 0).toLocaleString('id-ID') },
              ],
              summaryRows: [
                { label: 'Kenaikan/(Penurunan) Kas Bersih', value: `Rp ${Number(cf?.netChange || 0).toLocaleString('id-ID')}` },
                { label: 'Saldo Kas Akhir', value: `Rp ${Number(cf?.closingBalance || 0).toLocaleString('id-ID')}` },
              ],
            })}
            onExcel={() => cf && exportExcel({
              filename: `arus-kas-${startDate}-${endDate}`, sheetName: 'Arus Kas',
              title: 'LAPORAN ARUS KAS', subtitle: `Periode ${startDate} s/d ${endDate}`,
              headers: ['Keterangan', 'Nilai (Rp)'],
              rows: [
                ['A. ARUS KAS OPERASIONAL', ''],
                ['  Laba Bersih', cf?.operatingActivities?.netIncome || 0],
                ['Total Operasional', cf?.operatingActivities?.total || 0],
                ['B. ARUS KAS INVESTASI', ''],
                ['Total Investasi', cf?.investingActivities?.total || 0],
                ['C. ARUS KAS PENDANAAN', ''],
                ['Total Pendanaan', cf?.financingActivities?.total || 0],
              ],
              summaryRows: [
                ['Kenaikan/(Penurunan) Kas Bersih', cf?.netChange || 0],
                ['Saldo Kas Akhir', cf?.closingBalance || 0],
              ],
            })}
            disabled={!cf}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full" /></div>
      ) : cf ? (
        <div id="cf-report">
          {/* Header */}
          <div className="card mb-4 text-center">
            <p className="text-xs text-gray-400 uppercase">PT Zen Multimedia Indonesia</p>
            <h2 className="text-xl font-bold text-gray-900 mt-1">LAPORAN ARUS KAS</h2>
            <p className="text-sm text-gray-600 mt-1">
              {format(new Date(cf.period.start), 'dd MMM yyyy', { locale: idLocale })} — {format(new Date(cf.period.end), 'dd MMM yyyy', { locale: idLocale })}
            </p>
            <p className="text-xs text-gray-400 mt-0.5">Sesuai PSAK 2 — Laporan Arus Kas (Metode Tidak Langsung)</p>
          </div>

          {/* KPI */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
            <div className="card text-center">
              <ArrowUpCircle size={20} className="text-green-500 mx-auto mb-1" />
              <p className="text-lg font-bold text-green-600">{fmt(cf.operating.inflow)}</p>
              <p className="text-xs text-gray-500">Arus Masuk Operasi</p>
            </div>
            <div className="card text-center">
              <ArrowDownCircle size={20} className="text-red-500 mx-auto mb-1" />
              <p className="text-lg font-bold text-red-500">{fmt(cf.operating.outflow)}</p>
              <p className="text-xs text-gray-500">Arus Keluar Operasi</p>
            </div>
            <div className="card text-center">
              <TrendingUp size={20} className={`mx-auto mb-1 ${cf.netCashFlow >= 0 ? 'text-primary-500' : 'text-red-500'}`} />
              <p className={`text-lg font-bold ${cf.netCashFlow >= 0 ? 'text-primary-600' : 'text-red-600'}`}>{fmt(Math.abs(cf.netCashFlow))}</p>
              <p className="text-xs text-gray-500">Net Cash Flow</p>
            </div>
            <div className="card text-center bg-gray-50">
              <p className="text-xs text-gray-500 mb-1">Operating Ratio</p>
              <p className="text-2xl font-bold text-gray-800">
                {cf.operating.inflow > 0 ? `${((cf.operating.net / cf.operating.inflow) * 100).toFixed(0)}%` : '—'}
              </p>
              <p className="text-xs text-gray-400">Efisiensi operasi</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Report sections */}
            <div>
              <FlowSection
                title="I. Arus Kas dari Aktivitas Operasi"
                data={cf.operating}
                icon={<TrendingUp size={16} className="text-green-700" />}
                color="bg-green-50 text-green-900"
              />
              <FlowSection
                title="II. Arus Kas dari Aktivitas Investasi"
                data={cf.investing}
                icon={<TrendingUp size={16} className="text-blue-700" />}
                color="bg-blue-50 text-blue-900"
              />
              <FlowSection
                title="III. Arus Kas dari Aktivitas Pendanaan"
                data={cf.financing}
                icon={<TrendingUp size={16} className="text-purple-700" />}
                color="bg-purple-50 text-purple-900"
              />

              {/* Net */}
              <div className={`flex items-center justify-between px-4 py-4 rounded-xl ${cf.netCashFlow >= 0 ? 'bg-green-600' : 'bg-red-600'} text-white`}>
                <div>
                  <p className="font-bold uppercase text-sm">NET KENAIKAN (PENURUNAN) KAS</p>
                  <p className="text-xs opacity-75">Jumlah I + II + III</p>
                </div>
                <p className="text-2xl font-bold">{cf.netCashFlow >= 0 ? '+' : ''}{fmt(cf.netCashFlow)}</p>
              </div>
            </div>

            {/* Chart */}
            <div className="card">
              <h3 className="font-semibold text-gray-800 mb-4">Visualisasi Arus Kas</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tickFormatter={v => fmt(v, { compact: true })} tick={{ fontSize: 10 }} />
                    <Tooltip formatter={(v: any) => [fmt(Number(v)), 'Jumlah']} />
                    <ReferenceLine y={0} stroke="#6b7280" strokeWidth={1.5} />
                    <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]}>
                      {chartData.map((entry, i) => (
                        <rect key={i} fill={entry.value >= 0 ? '#22c55e' : '#ef4444'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Note */}
              <div className="mt-4 bg-blue-50 border border-blue-100 rounded-lg p-3">
                <p className="text-xs font-semibold text-blue-800">Catatan PSAK 2:</p>
                <p className="text-xs text-blue-700 mt-1">
                  Laporan ini menggunakan metode tidak langsung. Arus kas dari aktivitas operasi dihitung
                  dari laba bersih yang disesuaikan dengan perubahan modal kerja dan item non-kas
                  (depresiasi, amortisasi, dll).
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="card text-center text-gray-400 py-12">Pilih periode dan klik Tampilkan</div>
      )}
    </div>
  );
}
