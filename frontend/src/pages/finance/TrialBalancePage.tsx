import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { financeApi } from '../../api/client';
import { useCurrencyStore } from '../../store/currencyStore';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import ExportButtons from '../../components/ui/ExportButtons';
import { exportPdf, exportExcel, printReportArea } from '../../utils/export';

const TYPE_COLORS: Record<string, string> = {
  ASSET: 'text-blue-700',
  LIABILITY: 'text-red-700',
  EQUITY: 'text-purple-700',
  REVENUE: 'text-green-700',
  EXPENSE: 'text-orange-700',
};

const TYPE_LABELS: Record<string, string> = {
  ASSET: 'Aset', LIABILITY: 'Liabilitas', EQUITY: 'Ekuitas',
  REVENUE: 'Pendapatan', EXPENSE: 'Beban',
};

export default function TrialBalancePage() {
  const today = new Date().toISOString().split('T')[0];
  const [endDate, setEndDate] = useState(today);
  const { format: fmt } = useCurrencyStore();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['trial-balance', endDate],
    queryFn: () => financeApi.getTrialBalance({ endDate }),
  });

  const tb = data?.data?.data;
  const rows: any[] = tb?.rows || [];

  // Group by accountType
  const grouped: Record<string, any[]> = {};
  for (const row of rows) {
    if (!grouped[row.accountType]) grouped[row.accountType] = [];
    grouped[row.accountType].push(row);
  }

  const handlePrint = () => printReportArea('tb-report', 'Neraca Saldo');

  const handlePdf = () => {
    exportPdf({
      title: 'NERACA SALDO (TRIAL BALANCE)',
      subtitle: `Per ${format(new Date(endDate), 'dd MMMM yyyy', { locale: idLocale })}`,
      psak: 'Trial Balance — ERP Distribution System',
      filename: `neraca-saldo-${endDate}.pdf`,
      orientation: 'landscape',
      columns: [
        { header: 'Kode', dataKey: 'code', width: 20 },
        { header: 'Nama Akun', dataKey: 'name' },
        { header: 'Tipe', dataKey: 'type', width: 20 },
        { header: 'Total Debit', dataKey: 'debit', align: 'right', width: 35 },
        { header: 'Total Kredit', dataKey: 'credit', align: 'right', width: 35 },
        { header: 'Saldo', dataKey: 'balance', align: 'right', width: 35 },
      ],
      rows: rows.map((r: any) => ({
        code: r.code, name: r.name, type: r.normalBalance,
        debit: r.totalDebit > 0 ? Number(r.totalDebit).toLocaleString('id-ID') : '—',
        credit: r.totalCredit > 0 ? Number(r.totalCredit).toLocaleString('id-ID') : '—',
        balance: Number(r.balance).toLocaleString('id-ID'),
      })),
      summaryRows: tb ? [
        { label: 'Grand Total Debit', value: `Rp ${Number(tb.grandDebit).toLocaleString('id-ID')}` },
        { label: 'Grand Total Kredit', value: `Rp ${Number(tb.grandCredit).toLocaleString('id-ID')}` },
        { label: 'Status', value: tb.isBalanced ? 'BALANCE ✓' : 'TIDAK BALANCE !' },
      ] : [],
    });
  };

  const handleExcel = () => {
    if (!tb) return;
    exportExcel({
      filename: `neraca-saldo-${endDate}`,
      sheetName: 'Neraca Saldo',
      title: 'NERACA SALDO (TRIAL BALANCE)',
      subtitle: `Per ${endDate}`,
      headers: ['Kode Akun', 'Nama Akun', 'Tipe', 'Total Debit', 'Total Kredit', 'Saldo'],
      rows: rows.map((r: any) => [r.code, r.name, r.normalBalance, r.totalDebit, r.totalCredit, r.balance]),
      summaryRows: [
        ['Grand Total Debit', tb.grandDebit],
        ['Grand Total Kredit', tb.grandCredit],
      ],
    });
  };

  return (
    <div>
      <div className="page-header" data-no-print>
        <div>
          <h1 className="page-title">Neraca Saldo (Trial Balance)</h1>
          <p className="text-sm text-gray-500">Saldo seluruh akun per tanggal tertentu</p>
        </div>
        <div className="flex gap-2 items-center">
          <input type="date" className="form-input w-44" value={endDate} onChange={e => setEndDate(e.target.value)} />
          <button className="btn btn-secondary" onClick={() => refetch()}>Tampilkan</button>
          <ExportButtons onPrint={handlePrint} onPdf={handlePdf} onExcel={handleExcel} disabled={!tb || rows.length === 0} />
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full" /></div>
      ) : tb ? (
        <div id="tb-report">
          {/* Header */}
          <div className="card mb-4 text-center">
            <p className="text-xs text-gray-400 uppercase">PT Zen Multimedia Indonesia</p>
            <h2 className="text-xl font-bold text-gray-900 mt-1">NERACA SALDO</h2>
            <p className="text-sm text-gray-600 mt-1">Per {format(new Date(endDate), 'dd MMMM yyyy', { locale: idLocale })}</p>
            <div className="flex items-center justify-center gap-2 mt-3">
              {tb.isBalanced ? (
                <span className="flex items-center gap-1 text-xs text-green-600 bg-green-50 px-3 py-1 rounded-full">
                  <CheckCircle2 size={12} /> Total Debit = Total Kredit ✓
                </span>
              ) : (
                <span className="flex items-center gap-1 text-xs text-red-500 bg-red-50 px-3 py-1 rounded-full">
                  <AlertCircle size={12} /> Tidak Balance! Periksa jurnal
                </span>
              )}
            </div>
          </div>

          {/* Table */}
          <div className="card p-0 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left py-3 px-4 font-semibold text-gray-600 w-24">Kode</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-600">Nama Akun</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-600 w-32">Tipe</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-600 w-36">Total Debit</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-600 w-36">Total Kredit</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-600 w-36">Saldo</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(grouped).map(([type, accs]) => (
                  <>
                    <tr key={`group-${type}`} className="bg-gray-100">
                      <td colSpan={6} className={`py-1.5 px-4 text-xs font-bold uppercase tracking-wide ${TYPE_COLORS[type] || 'text-gray-600'}`}>
                        {TYPE_LABELS[type] || type}
                      </td>
                    </tr>
                    {accs.map((row: any) => (
                      <tr key={row.code} className="border-b border-gray-50 hover:bg-gray-50">
                        <td className="py-2 px-4 font-mono text-xs text-gray-500">{row.code}</td>
                        <td className="py-2 px-4 font-medium text-gray-700">{row.name}</td>
                        <td className="py-2 px-4">
                          <span className={`text-xs ${row.normalBalance === 'DEBIT' ? 'text-blue-600' : 'text-purple-600'}`}>
                            {row.normalBalance}
                          </span>
                        </td>
                        <td className="py-2 px-4 text-right text-blue-700">{row.totalDebit > 0 ? fmt(row.totalDebit) : '—'}</td>
                        <td className="py-2 px-4 text-right text-purple-700">{row.totalCredit > 0 ? fmt(row.totalCredit) : '—'}</td>
                        <td className={`py-2 px-4 text-right font-semibold ${row.balance >= 0 ? 'text-gray-800' : 'text-red-500'}`}>
                          {row.balance < 0 ? `(${fmt(Math.abs(row.balance))})` : fmt(row.balance)}
                        </td>
                      </tr>
                    ))}
                    <tr key={`subtotal-${type}`} className="bg-gray-50 border-t border-gray-200">
                      <td colSpan={3} className="py-2 px-4 text-right text-xs text-gray-500 font-semibold">Subtotal {TYPE_LABELS[type]}</td>
                      <td className="py-2 px-4 text-right font-bold text-blue-700">
                        {fmt(accs.reduce((s: number, r: any) => s + r.totalDebit, 0))}
                      </td>
                      <td className="py-2 px-4 text-right font-bold text-purple-700">
                        {fmt(accs.reduce((s: number, r: any) => s + r.totalCredit, 0))}
                      </td>
                      <td className="py-2 px-4 text-right font-bold">
                        {fmt(accs.reduce((s: number, r: any) => s + r.balance, 0))}
                      </td>
                    </tr>
                  </>
                ))}
              </tbody>
              <tfoot className="bg-gray-800 text-white">
                <tr>
                  <td colSpan={3} className="py-3 px-4 font-bold text-sm uppercase text-right">GRAND TOTAL</td>
                  <td className="py-3 px-4 text-right font-bold text-lg">{fmt(tb.grandDebit)}</td>
                  <td className="py-3 px-4 text-right font-bold text-lg">{fmt(tb.grandCredit)}</td>
                  <td className={`py-3 px-4 text-right font-bold text-sm ${tb.isBalanced ? 'text-green-400' : 'text-red-400'}`}>
                    {tb.isBalanced ? '✓ Balance' : `Selisih ${fmt(Math.abs(tb.grandDebit - tb.grandCredit))}`}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {rows.length === 0 && (
            <div className="card text-center text-gray-400 py-12 mt-4">
              Belum ada transaksi yang diposting. Buat dan posting jurnal terlebih dahulu.
            </div>
          )}
        </div>
      ) : (
        <div className="card text-center text-gray-400 py-12">Pilih tanggal dan klik Tampilkan</div>
      )}
    </div>
  );
}
