import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { financeApi } from '../../api/client';
import { useCurrencyStore } from '../../store/currencyStore';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import ExportButtons from '../../components/ui/ExportButtons';
import { exportPdf, exportExcel, printReportArea } from '../../utils/export';

export default function IncomeStatementPage() {
  const now = new Date();
  const [startDate, setStartDate] = useState(`${now.getFullYear()}-01-01`);
  const [endDate, setEndDate] = useState(now.toISOString().split('T')[0]);
  const { format: fmt } = useCurrencyStore();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['income-statement', startDate, endDate],
    queryFn: () => financeApi.getIncomeStatement({ startDate, endDate }),
  });

  const is = data?.data?.data;

  const chartData = is ? [
    { name: 'Pendapatan', value: is.totalRevenue, fill: '#22c55e' },
    { name: 'HPP', value: is.totalCOGS, fill: '#f59e0b' },
    { name: 'Laba Kotor', value: is.grossProfit, fill: '#6366f1' },
    { name: 'Beban Ops', value: is.totalOpex, fill: '#f97316' },
    { name: 'Laba Bersih', value: is.netIncome, fill: is.netIncome >= 0 ? '#10b981' : '#ef4444' },
  ] : [];

  const pct = (val: number, of: number) => of > 0 ? `${((val / of) * 100).toFixed(1)}%` : '—';

  const handlePrint = () => printReportArea('is-report', 'Laporan Laba Rugi');

  const buildRows = () => {
    if (!is) return [];
    const rows: any[] = [];
    rows.push({ ket: 'A. PENDAPATAN USAHA', kode: '', nilai: '' });
    (is.revenueItems || []).forEach((i: any) => rows.push({ kode: i.code, ket: i.name, nilai: Number(i.amount).toLocaleString('id-ID') }));
    rows.push({ kode: '', ket: 'Total Pendapatan', nilai: Number(is.totalRevenue).toLocaleString('id-ID') });
    rows.push({ kode: '', ket: '', nilai: '' });
    rows.push({ ket: 'B. HARGA POKOK PENJUALAN (HPP)', kode: '', nilai: '' });
    (is.cogsItems || []).forEach((i: any) => rows.push({ kode: i.code, ket: i.name, nilai: `(${Number(i.amount).toLocaleString('id-ID')})` }));
    rows.push({ kode: '', ket: 'Total HPP', nilai: `(${Number(is.totalCOGS).toLocaleString('id-ID')})` });
    rows.push({ kode: '', ket: 'LABA KOTOR', nilai: Number(is.grossProfit).toLocaleString('id-ID') });
    rows.push({ kode: '', ket: '', nilai: '' });
    rows.push({ ket: 'C. BEBAN OPERASIONAL', kode: '', nilai: '' });
    (is.opexItems || []).forEach((i: any) => rows.push({ kode: i.code, ket: i.name, nilai: `(${Number(i.amount).toLocaleString('id-ID')})` }));
    rows.push({ kode: '', ket: 'Total Beban Operasional', nilai: `(${Number(is.totalOpex).toLocaleString('id-ID')})` });
    return rows;
  };

  const handlePdf = () => {
    exportPdf({
      title: 'LAPORAN LABA RUGI',
      subtitle: `Periode ${format(new Date(startDate), 'dd MMM yyyy', { locale: idLocale })} — ${format(new Date(endDate), 'dd MMM yyyy', { locale: idLocale })}`,
      psak: 'PSAK 1 — Income Statement & Penghasilan Komprehensif',
      filename: `laba-rugi-${startDate}-${endDate}.pdf`,
      columns: [
        { header: 'Kode', dataKey: 'kode', width: 20 },
        { header: 'Keterangan', dataKey: 'ket' },
        { header: 'Nilai (Rp)', dataKey: 'nilai', align: 'right', width: 45 },
      ],
      rows: buildRows(),
      summaryRows: is ? [
        { label: 'Total Pendapatan', value: `Rp ${Number(is.totalRevenue).toLocaleString('id-ID')}` },
        { label: 'Laba Kotor', value: `Rp ${Number(is.grossProfit).toLocaleString('id-ID')}` },
        { label: 'LABA / (RUGI) BERSIH', value: `Rp ${Number(is.netIncome).toLocaleString('id-ID')}` },
      ] : [],
    });
  };

  const handleExcel = () => {
    if (!is) return;
    const rows: (string | number)[][] = [];
    rows.push(['', 'A. PENDAPATAN USAHA', '']);
    (is.revenueItems || []).forEach((i: any) => rows.push([i.code, i.name, i.amount]));
    rows.push(['', 'Total Pendapatan', is.totalRevenue]);
    rows.push([]);
    rows.push(['', 'B. HARGA POKOK PENJUALAN (HPP)', '']);
    (is.cogsItems || []).forEach((i: any) => rows.push([i.code, i.name, -i.amount]));
    rows.push(['', 'Total HPP', -is.totalCOGS]);
    rows.push(['', 'LABA KOTOR', is.grossProfit]);
    rows.push([]);
    rows.push(['', 'C. BEBAN OPERASIONAL', '']);
    (is.opexItems || []).forEach((i: any) => rows.push([i.code, i.name, -i.amount]));
    rows.push(['', 'Total Beban Operasional', -is.totalOpex]);
    exportExcel({
      filename: `laba-rugi-${startDate}-${endDate}`,
      sheetName: 'Laba Rugi',
      title: 'LAPORAN LABA RUGI',
      subtitle: `Periode ${startDate} s/d ${endDate}`,
      headers: ['Kode Akun', 'Keterangan', 'Nilai (Rp)'],
      rows,
      summaryRows: [
        ['Total Pendapatan', is.totalRevenue],
        ['Laba Kotor', is.grossProfit],
        ['LABA / (RUGI) BERSIH', is.netIncome],
      ],
    });
  };

  return (
    <div>
      <div className="page-header" data-no-print>
        <div>
          <h1 className="page-title">Laporan Laba Rugi</h1>
          <p className="text-sm text-gray-500">PSAK 1 — Income Statement & Penghasilan Komprehensif</p>
        </div>
        <div className="flex gap-2 flex-wrap items-center">
          <input type="date" className="form-input w-40" value={startDate} onChange={e => setStartDate(e.target.value)} />
          <span className="self-center text-gray-400 text-sm">s/d</span>
          <input type="date" className="form-input w-40" value={endDate} onChange={e => setEndDate(e.target.value)} />
          <button className="btn btn-secondary" onClick={() => refetch()}>Tampilkan</button>
          <ExportButtons onPrint={handlePrint} onPdf={handlePdf} onExcel={handleExcel} disabled={!is} />
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full" /></div>
      ) : is ? (
        <div id="is-report">
          {/* Header */}
          <div className="card mb-4 text-center">
            <p className="text-xs text-gray-400 uppercase">PT Zen Multimedia Indonesia</p>
            <h2 className="text-xl font-bold text-gray-900 mt-1">LAPORAN LABA RUGI</h2>
            <p className="text-sm text-gray-600 mt-1">
              Periode {format(new Date(is.period.start), 'dd MMM yyyy', { locale: idLocale })} — {format(new Date(is.period.end), 'dd MMM yyyy', { locale: idLocale })}
            </p>
            <p className="text-xs text-gray-400 mt-0.5">Sesuai PSAK 1 & PSAK 23 (Pendapatan)</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
            {/* Summary cards */}
            <div className="card bg-green-50 border-green-200 text-center">
              <TrendingUp size={24} className="text-green-500 mx-auto mb-2" />
              <p className="text-2xl font-bold text-green-700">{fmt(is.totalRevenue)}</p>
              <p className="text-sm text-gray-600">Total Pendapatan</p>
            </div>
            <div className="card bg-yellow-50 border-yellow-200 text-center">
              <TrendingDown size={24} className="text-yellow-500 mx-auto mb-2" />
              <p className="text-2xl font-bold text-yellow-700">{fmt(is.totalExpense)}</p>
              <p className="text-sm text-gray-600">Total Beban</p>
            </div>
            <div className={`card text-center ${is.netIncome >= 0 ? 'bg-primary-50 border-primary-200' : 'bg-red-50 border-red-200'}`}>
              <div className={`text-2xl font-bold ${is.netIncome >= 0 ? 'text-primary-700' : 'text-red-600'} mb-1`}>
                {is.netIncome >= 0 ? <TrendingUp size={24} className="mx-auto mb-1" /> : <TrendingDown size={24} className="mx-auto mb-1" />}
                {fmt(Math.abs(is.netIncome))}
              </div>
              <p className="text-sm text-gray-600">{is.netIncome >= 0 ? 'Laba Bersih' : 'Rugi Bersih'}</p>
              <p className="text-xs text-gray-400">{pct(Math.abs(is.netIncome), is.totalRevenue)} dari pendapatan</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Detailed Report */}
            <div className="card p-0 overflow-hidden">
              <div className="px-4 py-3 bg-gray-50 border-b">
                <h3 className="font-semibold text-gray-800">Rincian Laporan</h3>
              </div>
              <div className="divide-y divide-gray-50">
                {/* Revenue */}
                <div className="px-4 py-2 bg-green-50">
                  <p className="text-xs font-bold text-green-800 uppercase">A. PENDAPATAN USAHA</p>
                </div>
                {is.revenueItems.map((item: any) => (
                  <div key={item.code} className="flex justify-between items-center px-4 py-2 hover:bg-gray-50">
                    <span className="text-sm text-gray-600">
                      <span className="font-mono text-xs text-gray-400 mr-2">{item.code}</span>
                      {item.name}
                    </span>
                    <span className="text-sm font-medium text-green-700">{fmt(item.amount)}</span>
                  </div>
                ))}
                <div className="flex justify-between items-center px-4 py-2 bg-green-100">
                  <span className="text-sm font-bold">Total Pendapatan</span>
                  <span className="font-bold text-green-700">{fmt(is.totalRevenue)}</span>
                </div>

                {/* COGS */}
                <div className="px-4 py-2 bg-yellow-50">
                  <p className="text-xs font-bold text-yellow-800 uppercase">B. HARGA POKOK PENJUALAN (HPP)</p>
                </div>
                {is.cogsItems.map((item: any) => (
                  <div key={item.code} className="flex justify-between items-center px-4 py-2 hover:bg-gray-50">
                    <span className="text-sm text-gray-600">
                      <span className="font-mono text-xs text-gray-400 mr-2">{item.code}</span>
                      {item.name}
                    </span>
                    <span className="text-sm font-medium text-yellow-700">({fmt(item.amount)})</span>
                  </div>
                ))}
                <div className="flex justify-between items-center px-4 py-2 bg-yellow-100">
                  <span className="text-sm font-bold">Total HPP</span>
                  <span className="font-bold text-yellow-700">({fmt(is.totalCOGS)})</span>
                </div>

                {/* Gross Profit */}
                <div className="flex justify-between items-center px-4 py-3 bg-primary-50 border-t-2 border-primary-200">
                  <span className="font-bold text-primary-800">LABA KOTOR</span>
                  <span className="font-bold text-primary-700 text-lg">{fmt(is.grossProfit)}</span>
                </div>
                <div className="px-4 py-1.5 text-xs text-right text-gray-400">
                  Margin Laba Kotor: {pct(is.grossProfit, is.totalRevenue)}
                </div>

                {/* OPEX */}
                <div className="px-4 py-2 bg-orange-50">
                  <p className="text-xs font-bold text-orange-800 uppercase">C. BEBAN OPERASIONAL</p>
                </div>
                {is.opexItems.map((item: any) => (
                  <div key={item.code} className="flex justify-between items-center px-4 py-2 hover:bg-gray-50">
                    <span className="text-sm text-gray-600">
                      <span className="font-mono text-xs text-gray-400 mr-2">{item.code}</span>
                      {item.name}
                    </span>
                    <span className="text-sm font-medium text-orange-700">({fmt(item.amount)})</span>
                  </div>
                ))}
                <div className="flex justify-between items-center px-4 py-2 bg-orange-100">
                  <span className="text-sm font-bold">Total Beban Operasional</span>
                  <span className="font-bold text-orange-700">({fmt(is.totalOpex)})</span>
                </div>

                {/* Net Income */}
                <div className={`flex justify-between items-center px-4 py-4 ${is.netIncome >= 0 ? 'bg-green-600' : 'bg-red-600'} text-white`}>
                  <div>
                    <p className="font-bold uppercase">LABA / (RUGI) BERSIH</p>
                    <p className="text-xs opacity-80">Setelah Pajak (Estimasi)</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-bold">{fmt(Math.abs(is.netIncome))}</p>
                    <p className="text-xs opacity-80">{pct(Math.abs(is.netIncome), is.totalRevenue)}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Chart */}
            <div className="card">
              <h3 className="font-semibold text-gray-800 mb-4">Visualisasi Laba Rugi</h3>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 5, right: 10, bottom: 5, left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tickFormatter={v => fmt(v, { compact: true })} tick={{ fontSize: 10 }} />
                    <Tooltip formatter={(v: any) => [fmt(Number(v)), '']} />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                      {chartData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <p className="text-xs text-gray-500">EBITDA</p>
                  <p className="font-bold text-gray-800">{fmt(is.ebitda)}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <p className="text-xs text-gray-500">Gross Margin</p>
                  <p className="font-bold text-gray-800">{pct(is.grossProfit, is.totalRevenue)}</p>
                </div>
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
