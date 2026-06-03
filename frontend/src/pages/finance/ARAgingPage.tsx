import { useQuery } from '@tanstack/react-query';
import { financeApi } from '../../api/client';
import { useCurrencyStore } from '../../store/currencyStore';
import { AlertTriangle } from 'lucide-react';
import ExportButtons from '../../components/ui/ExportButtons';
import { exportPdf, exportExcel, printReportArea } from '../../utils/export';
import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const BUCKET_CONFIG: Record<string, { label: string; color: string; barColor: string }> = {
  CURRENT: { label: 'Belum Jatuh Tempo', color: 'text-green-700 bg-green-50', barColor: '#22c55e' },
  '1-30':  { label: '1–30 Hari',         color: 'text-yellow-700 bg-yellow-50', barColor: '#f59e0b' },
  '31-60': { label: '31–60 Hari',        color: 'text-orange-700 bg-orange-50', barColor: '#f97316' },
  '61-90': { label: '61–90 Hari',        color: 'text-red-600 bg-red-50', barColor: '#ef4444' },
  '91+':   { label: '> 90 Hari',         color: 'text-red-900 bg-red-100', barColor: '#7f1d1d' },
};

export default function ARAgingPage() {
  const { format: fmt } = useCurrencyStore();
  const { data, isLoading } = useQuery({
    queryKey: ['ar-aging-report'],
    queryFn: () => financeApi.getARAgingReport(),
  });

  const ar = data?.data?.data;
  const rows: any[] = ar?.rows || [];
  const summary = ar?.summary;

  const chartData = summary ? Object.entries(BUCKET_CONFIG).map(([key, cfg]) => ({
    name: cfg.label.split(' ')[0],
    amount: summary[key] || 0,
    color: cfg.barColor,
  })) : [];

  const handlePdf = () => {
    exportPdf({
      title: 'LAPORAN UMUR PIUTANG (AR AGING)',
      subtitle: `Per ${new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}`,
      psak: 'Analisis Piutang Berdasarkan Umur Keterlambatan',
      orientation: 'landscape',
      filename: `ar-aging-${new Date().toISOString().split('T')[0]}.pdf`,
      columns: [
        { header: 'No. Invoice', dataKey: 'inv', width: 30 },
        { header: 'Pelanggan', dataKey: 'cust' },
        { header: 'Tgl Jatuh Tempo', dataKey: 'due', width: 30 },
        { header: 'Hari Telat', dataKey: 'days', align: 'right', width: 20 },
        { header: 'Bucket', dataKey: 'bucket', width: 28 },
        { header: 'Nilai (Rp)', dataKey: 'amount', align: 'right', width: 38 },
      ],
      rows: rows.map((r: any) => ({
        inv: r.invoiceNo, cust: r.customerName,
        due: r.dueDate ? format(new Date(r.dueDate), 'dd/MM/yyyy', { locale: idLocale }) : '—',
        days: r.daysOverdue || 0,
        bucket: BUCKET_CONFIG[r.bucket]?.label || r.bucket,
        amount: Number(r.amount || 0).toLocaleString('id-ID'),
      })),
      summaryRows: summary ? Object.entries(BUCKET_CONFIG).map(([key, cfg]) => ({
        label: cfg.label, value: `Rp ${Number(summary[key] || 0).toLocaleString('id-ID')}`,
      })) : [],
    });
  };

  const handleExcel = () => {
    exportExcel({
      filename: `ar-aging-${new Date().toISOString().split('T')[0]}`,
      sheetName: 'AR Aging',
      title: 'LAPORAN UMUR PIUTANG (AR AGING)',
      subtitle: `Per ${new Date().toLocaleDateString('id-ID')}`,
      headers: ['No. Invoice', 'Pelanggan', 'Tgl Jatuh Tempo', 'Hari Telat', 'Bucket', 'Nilai (Rp)'],
      rows: rows.map((r: any) => [
        r.invoiceNo, r.customerName,
        r.dueDate ? format(new Date(r.dueDate), 'dd/MM/yyyy', { locale: idLocale }) : '—',
        r.daysOverdue || 0,
        BUCKET_CONFIG[r.bucket]?.label || r.bucket,
        r.amount || 0,
      ]),
      summaryRows: summary ? Object.entries(BUCKET_CONFIG).map(([key, cfg]) => [cfg.label, summary[key] || 0]) : [],
    });
  };

  return (
    <div>
      <div className="page-header" data-no-print>
        <div>
          <h1 className="page-title">Umur Piutang (AR Aging)</h1>
          <p className="text-sm text-gray-500">Analisis piutang berdasarkan umur keterlambatan</p>
        </div>
        <ExportButtons
          onPrint={() => printReportArea('ar-report', 'AR Aging')}
          onPdf={handlePdf}
          onExcel={handleExcel}
          disabled={!ar || rows.length === 0}
        />
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full" /></div>
      ) : ar ? (
        <div id="ar-report">
          {/* Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
            {Object.entries(BUCKET_CONFIG).map(([key, cfg]) => (
              <div key={key} className={`card text-center ${cfg.color}`}>
                <p className="text-xs font-semibold uppercase tracking-wide mb-1 opacity-70">{cfg.label}</p>
                <p className="text-lg font-bold">{fmt(summary?.[key] || 0)}</p>
              </div>
            ))}
          </div>

          {/* Total */}
          <div className="card mb-4 flex items-center justify-between bg-gray-800 text-white">
            <div>
              <p className="font-bold uppercase">Total Piutang Beredar</p>
              <p className="text-xs opacity-70 mt-0.5">{rows.length} invoice aktif</p>
            </div>
            <p className="text-2xl font-bold">{fmt(summary?.total || 0)}</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
            {/* Chart */}
            <div className="card lg:col-span-1">
              <h3 className="font-semibold text-gray-800 mb-3">Distribusi Umur Piutang</h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" tickFormatter={v => fmt(v, { compact: true })} tick={{ fontSize: 10 }} />
                    <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={50} />
                    <Tooltip formatter={(v: any) => [fmt(Number(v)), 'Jumlah']} />
                    <Bar dataKey="amount" radius={[0, 4, 4, 0]}>
                      {chartData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Over 30 days warning */}
            <div className="card lg:col-span-2">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle size={16} className="text-red-500" />
                <h3 className="font-semibold text-gray-800">Perhatian — Piutang Berisiko Tinggi</h3>
              </div>
              <div className="overflow-hidden rounded-lg border border-red-100">
                <table className="w-full text-sm">
                  <thead className="bg-red-50 text-xs">
                    <tr>
                      <th className="text-left py-2 px-3 text-red-700">No. Invoice</th>
                      <th className="text-left py-2 px-3 text-red-700">Pelanggan</th>
                      <th className="text-right py-2 px-3 text-red-700">Outstanding</th>
                      <th className="text-right py-2 px-3 text-red-700">Hari Lewat</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.filter(r => r.daysOverdue > 30).slice(0, 8).map(r => (
                      <tr key={r.invoiceNo} className="border-t border-red-50 hover:bg-red-50/50">
                        <td className="py-1.5 px-3 font-mono text-xs text-red-700">{r.invoiceNo}</td>
                        <td className="py-1.5 px-3 font-medium">{r.customer?.name}</td>
                        <td className="py-1.5 px-3 text-right font-semibold text-red-600">{fmt(r.outstanding)}</td>
                        <td className="py-1.5 px-3 text-right">
                          <span className={`badge ${r.daysOverdue > 90 ? 'badge-red' : 'badge-yellow'}`}>
                            {r.daysOverdue} hari
                          </span>
                        </td>
                      </tr>
                    ))}
                    {rows.filter(r => r.daysOverdue > 30).length === 0 && (
                      <tr><td colSpan={4} className="py-3 text-center text-gray-400">Tidak ada piutang overdue {'>'} 30 hari</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Full Table */}
          <div className="card p-0 overflow-hidden">
            <div className="px-4 py-3 bg-gray-50 border-b">
              <h3 className="font-semibold text-gray-800">Detail Semua Piutang</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b text-xs text-gray-500 uppercase">
                  <tr>
                    <th className="py-2.5 px-4 text-left">No. Invoice</th>
                    <th className="py-2.5 px-4 text-left">Pelanggan</th>
                    <th className="py-2.5 px-4 text-center">Tgl Invoice</th>
                    <th className="py-2.5 px-4 text-center">Jatuh Tempo</th>
                    <th className="py-2.5 px-4 text-right">Total</th>
                    <th className="py-2.5 px-4 text-right">Terbayar</th>
                    <th className="py-2.5 px-4 text-right">Sisa</th>
                    <th className="py-2.5 px-4 text-center">Umur</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(r => {
                    const bucket = BUCKET_CONFIG[r.bucket] || BUCKET_CONFIG['91+'];
                    return (
                      <tr key={r.invoiceNo} className="border-b border-gray-50 hover:bg-gray-50">
                        <td className="py-2 px-4 font-mono text-xs text-primary-600 font-semibold">{r.invoiceNo}</td>
                        <td className="py-2 px-4">
                          <p className="font-medium">{r.customer?.name}</p>
                          <p className="text-xs text-gray-400">{r.customer?.code}</p>
                        </td>
                        <td className="py-2 px-4 text-center text-gray-500 text-xs">
                          {format(new Date(r.invoiceDate), 'dd MMM yy', { locale: idLocale })}
                        </td>
                        <td className="py-2 px-4 text-center text-xs">
                          {format(new Date(r.dueDate), 'dd MMM yy', { locale: idLocale })}
                        </td>
                        <td className="py-2 px-4 text-right">{fmt(r.totalAmount)}</td>
                        <td className="py-2 px-4 text-right text-green-600">{fmt(r.paidAmount)}</td>
                        <td className="py-2 px-4 text-right font-semibold text-orange-600">{fmt(r.outstanding)}</td>
                        <td className="py-2 px-4 text-center">
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${bucket.color}`}>
                            {r.daysOverdue === 0 ? 'Current' : `${r.daysOverdue}h`}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {rows.length === 0 && (
                    <tr><td colSpan={8} className="py-8 text-center text-gray-400">Tidak ada piutang beredar</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="card text-center text-gray-400 py-12">Memuat data...</div>
      )}
    </div>
  );
}
