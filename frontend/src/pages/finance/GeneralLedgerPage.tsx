import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { financeApi } from '../../api/client';
import { useCurrencyStore } from '../../store/currencyStore';
import {
  BookOpen, Printer, ChevronDown, ChevronUp,
  Filter, AlertCircle, TrendingUp, TrendingDown,
  ArrowRight, Loader2, FileSpreadsheet, FileText,
} from 'lucide-react';
import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { exportPdf, exportExcel, printReportArea } from '../../utils/export';

const TYPE_COLORS: Record<string, { text: string; bg: string; badge: string }> = {
  ASSET:     { text: 'text-blue-700',   bg: 'bg-blue-50/70',   badge: 'bg-blue-100 text-blue-700' },
  LIABILITY: { text: 'text-red-700',    bg: 'bg-red-50/70',    badge: 'bg-red-100 text-red-700' },
  EQUITY:    { text: 'text-purple-700', bg: 'bg-purple-50/70', badge: 'bg-purple-100 text-purple-700' },
  REVENUE:   { text: 'text-green-700',  bg: 'bg-green-50/70',  badge: 'bg-green-100 text-green-700' },
  EXPENSE:   { text: 'text-orange-700', bg: 'bg-orange-50/70', badge: 'bg-orange-100 text-orange-700' },
};

const TYPE_LABELS: Record<string, string> = {
  ASSET: 'Aset', LIABILITY: 'Liabilitas', EQUITY: 'Ekuitas',
  REVENUE: 'Pendapatan', EXPENSE: 'Beban',
};

export default function GeneralLedgerPage() {
  const today = new Date().toISOString().split('T')[0];
  const firstOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
    .toISOString().split('T')[0];

  const [coaId, setCoaId] = useState('');
  const [startDate, setStartDate] = useState(firstOfMonth);
  const [endDate, setEndDate] = useState(today);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const { format: fmt } = useCurrencyStore();

  // COA list untuk selector
  const { data: coaData } = useQuery({
    queryKey: ['coa-list'],
    queryFn: () => financeApi.getCOA({ limit: 300 }),
  });

  // Ledger data — backend menerima coaId (bukan accountId)
  const { data: ledgerData, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['general-ledger', coaId, startDate, endDate],
    queryFn: () => financeApi.getGeneralLedger({
      coaId: coaId || undefined,
      startDate,
      endDate,
    }),
  });

  const coa = coaData?.data?.data || [];

  // Backend returns: Array<{ coa, lines, totalDebit, totalCredit, balance }>
  const rawLedger: any[] = ledgerData?.data?.data || [];

  // Hitung running balance per akun
  const accounts = rawLedger.map((acct: any) => {
    let running = 0;
    const linesWithBalance = (acct.lines || []).map((line: any) => {
      running += (line.debit || 0) - (line.credit || 0);
      return { ...line, runningBalance: running };
    });
    return { ...acct, linesWithBalance };
  });

  // Summary
  const totalDebit  = accounts.reduce((s, a) => s + (a.totalDebit || 0), 0);
  const totalCredit = accounts.reduce((s, a) => s + (a.totalCredit || 0), 0);
  const isBalanced  = Math.abs(totalDebit - totalCredit) < 0.01;

  // ── Export PDF ──
  const handleExportPdf = () => {
    const rows: any[] = [];
    accounts.forEach(acct => {
      rows.push({
        tanggal: `── ${acct.coa?.code} ${acct.coa?.name} ──`,
        jurnal: '', keterangan: '', debit: '', kredit: '', saldo: '',
      });
      (acct.linesWithBalance || []).forEach((line: any) => {
        rows.push({
          tanggal: line.date ? format(new Date(line.date), 'dd/MM/yyyy') : '—',
          jurnal: line.journalNo || '—',
          keterangan: line.description || '—',
          debit: line.debit > 0 ? Number(line.debit).toLocaleString('id-ID') : '',
          kredit: line.credit > 0 ? Number(line.credit).toLocaleString('id-ID') : '',
          saldo: Number(line.runningBalance).toLocaleString('id-ID'),
        });
      });
    });

    exportPdf({
      title: 'BUKU BESAR (GENERAL LEDGER)',
      subtitle: `Periode ${format(new Date(startDate), 'dd MMMM', { locale: idLocale })} – ${format(new Date(endDate), 'dd MMMM yyyy', { locale: idLocale })}`,
      psak: 'General Ledger — ERP Distribution System',
      orientation: 'landscape',
      filename: `buku-besar-${startDate}-${endDate}.pdf`,
      columns: [
        { header: 'Tanggal', dataKey: 'tanggal', width: 26 },
        { header: 'No. Jurnal', dataKey: 'jurnal', width: 28 },
        { header: 'Keterangan', dataKey: 'keterangan' },
        { header: 'Debit', dataKey: 'debit', align: 'right', width: 32 },
        { header: 'Kredit', dataKey: 'kredit', align: 'right', width: 32 },
        { header: 'Saldo', dataKey: 'saldo', align: 'right', width: 32 },
      ],
      rows,
      summaryRows: [
        { label: 'Total Debit', value: totalDebit.toLocaleString('id-ID') },
        { label: 'Total Kredit', value: totalCredit.toLocaleString('id-ID') },
        { label: 'Status', value: isBalanced ? 'BALANCE ✓' : 'TIDAK BALANCE !' },
      ],
    });
  };

  // ── Export Excel ──
  const handleExportExcel = () => {
    const rows: (string | number)[][] = [];
    accounts.forEach(acct => {
      rows.push([`── ${acct.coa?.code} — ${acct.coa?.name} ──`, '', '', '', '', '']);
      (acct.linesWithBalance || []).forEach((line: any) => {
        rows.push([
          line.date ? format(new Date(line.date), 'dd/MM/yyyy') : '—',
          line.journalNo || '—',
          line.description || '—',
          line.debit || 0,
          line.credit || 0,
          line.runningBalance || 0,
        ]);
      });
      rows.push(['', '', 'Subtotal', acct.totalDebit, acct.totalCredit, acct.balance]);
      rows.push([]);
    });

    exportExcel({
      filename: `buku-besar-${startDate}-${endDate}`,
      sheetName: 'Buku Besar',
      title: 'BUKU BESAR (GENERAL LEDGER)',
      subtitle: `Periode ${startDate} s/d ${endDate}`,
      headers: ['Tanggal', 'No. Jurnal', 'Keterangan', 'Debit', 'Kredit', 'Saldo Berjalan'],
      rows,
      summaryRows: [
        ['Total Debit', totalDebit],
        ['Total Kredit', totalCredit],
        ['Status', isBalanced ? 'BALANCE' : 'TIDAK BALANCE'],
      ],
    });
  };

  return (
    <div>
      {/* Header */}
      <div className="page-header" data-no-print>
        <div>
          <h1 className="page-title flex items-center gap-2">
            <BookOpen size={20} className="text-indigo-500" />
            Buku Besar (General Ledger)
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">Riwayat transaksi per akun dengan saldo berjalan</p>
        </div>
        <div className="flex gap-2 no-print">
          <button className="btn btn-secondary" onClick={handleExportExcel} disabled={accounts.length === 0}>
            <FileSpreadsheet size={14} className="text-green-600" /> Excel
          </button>
          <button className="btn btn-secondary" onClick={handleExportPdf} disabled={accounts.length === 0}>
            <FileText size={14} className="text-red-500" /> PDF
          </button>
          <button className="btn btn-secondary" onClick={() => printReportArea('gl-report', 'Buku Besar')}>
            <Printer size={14} /> Cetak
          </button>
        </div>
      </div>

      {/* Filter */}
      <div className="card mb-5 no-print">
        <div className="flex items-center gap-2 mb-3">
          <Filter size={13} className="text-gray-400" />
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">Filter Pencarian</p>
        </div>
        <div className="flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-[200px]">
            <label className="form-label">Akun (kosongkan = semua)</label>
            <select className="form-select" value={coaId} onChange={e => setCoaId(e.target.value)}>
              <option value="">— Semua Akun —</option>
              {coa.map((c: any) => (
                <option key={c.id} value={c.id}>{c.code} — {c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="form-label">Dari Tanggal</label>
            <input type="date" className="form-input w-40" value={startDate} onChange={e => setStartDate(e.target.value)} />
          </div>
          <div>
            <label className="form-label">Sampai Tanggal</label>
            <input type="date" className="form-input w-40" value={endDate} onChange={e => setEndDate(e.target.value)} />
          </div>
          <button className="btn btn-primary" onClick={() => refetch()} disabled={isFetching}>
            {isFetching
              ? <Loader2 size={14} className="animate-spin" />
              : <Filter size={14} />}
            Tampilkan
          </button>
        </div>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="flex items-center justify-center h-48 gap-3">
          <Loader2 size={24} className="animate-spin text-primary-500" />
          <p className="text-sm text-gray-400 font-medium">Memuat buku besar…</p>
        </div>
      )}

      {/* Report Area */}
      {!isLoading && (
        <div id="gl-report">
          {/* Print Header — hanya muncul saat cetak */}
          <div className="hidden print:block text-center mb-6">
            <p className="text-xs text-gray-500">PT Zen Multimedia Indonesia</p>
            <h2 className="text-xl font-bold mt-1">BUKU BESAR (GENERAL LEDGER)</h2>
            <p className="text-sm text-gray-600 mt-1">
              Periode {format(new Date(startDate), 'dd MMMM', { locale: idLocale })} – {format(new Date(endDate), 'dd MMMM yyyy', { locale: idLocale })}
            </p>
          </div>

          {/* Summary Cards */}
          {accounts.length > 0 && (
            <div className="grid grid-cols-3 gap-4 mb-5">
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 rounded-2xl p-4 text-center">
                <TrendingUp size={18} className="text-blue-500 mx-auto mb-2" />
                <p className="text-xl font-bold text-blue-800">{fmt(totalDebit)}</p>
                <p className="text-xs text-blue-600 font-medium mt-1">Total Debit</p>
              </div>
              <div className="bg-gradient-to-br from-purple-50 to-violet-50 border border-purple-100 rounded-2xl p-4 text-center">
                <TrendingDown size={18} className="text-purple-500 mx-auto mb-2" />
                <p className="text-xl font-bold text-purple-800">{fmt(totalCredit)}</p>
                <p className="text-xs text-purple-600 font-medium mt-1">Total Kredit</p>
              </div>
              <div className={`border rounded-2xl p-4 text-center ${isBalanced
                ? 'bg-gradient-to-br from-green-50 to-emerald-50 border-green-100'
                : 'bg-gradient-to-br from-red-50 to-rose-50 border-red-100'}`}>
                {isBalanced
                  ? <span className="text-2xl text-green-500 block mb-1">✓</span>
                  : <AlertCircle size={18} className="text-red-500 mx-auto mb-2" />}
                <p className={`text-xl font-bold ${isBalanced ? 'text-green-800' : 'text-red-700'}`}>
                  {isBalanced ? 'Balanced' : fmt(Math.abs(totalDebit - totalCredit))}
                </p>
                <p className={`text-xs font-medium mt-1 ${isBalanced ? 'text-green-600' : 'text-red-500'}`}>
                  {isBalanced ? 'Debit = Kredit ✓' : 'Selisih — Cek Jurnal'}
                </p>
              </div>
            </div>
          )}

          {/* Empty state */}
          {accounts.length === 0 && !isFetching && (
            <div className="card text-center py-16">
              <BookOpen size={40} className="mx-auto mb-3 text-gray-200" />
              <p className="font-semibold text-gray-400">Belum ada transaksi yang diposting</p>
              <p className="text-sm text-gray-300 mt-1">Buat dan posting jurnal umum, lalu klik Tampilkan</p>
            </div>
          )}

          {/* Ledger per Account */}
          <div className="space-y-4">
            {accounts.map((acct: any) => {
              const acctId = acct.coa?.id || acct.coa?.code;
              const typeInfo = TYPE_COLORS[acct.coa?.accountType] || TYPE_COLORS.ASSET;
              // Jika filter akun spesifik, langsung expand
              const isExpanded = coaId !== '' || expandedId === acctId;

              return (
                <div key={acctId} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                  {/* Account Header — klikable untuk toggle */}
                  <div
                    className={`flex items-center justify-between px-5 py-3.5 ${typeInfo.bg} cursor-pointer select-none`}
                    onClick={() => {
                      if (coaId !== '') return; // kalau filter spesifik, tidak perlu toggle
                      setExpandedId(isExpanded ? null : acctId);
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${typeInfo.badge}`}>
                        {TYPE_LABELS[acct.coa?.accountType] || acct.coa?.accountType}
                      </span>
                      <div>
                        <span className={`font-mono text-xs font-bold ${typeInfo.text}`}>{acct.coa?.code}</span>
                        <span className={`font-bold ml-2 text-sm ${typeInfo.text}`}>{acct.coa?.name}</span>
                      </div>
                      <span className="text-xs text-gray-400 bg-white/60 px-2 py-0.5 rounded-full">
                        {(acct.lines || []).length} transaksi
                      </span>
                    </div>

                    <div className="flex items-center gap-6">
                      <div className="text-right hidden sm:block">
                        <p className="text-[10px] text-gray-400 font-medium">Debit</p>
                        <p className="text-sm font-bold text-blue-700">{fmt(acct.totalDebit || 0)}</p>
                      </div>
                      <div className="text-right hidden sm:block">
                        <p className="text-[10px] text-gray-400 font-medium">Kredit</p>
                        <p className="text-sm font-bold text-purple-700">{fmt(acct.totalCredit || 0)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] text-gray-400 font-medium">Saldo</p>
                        <p className={`text-sm font-bold ${(acct.balance || 0) >= 0 ? 'text-gray-900' : 'text-red-600'}`}>
                          {(acct.balance || 0) < 0
                            ? `(${fmt(Math.abs(acct.balance || 0))})`
                            : fmt(acct.balance || 0)}
                        </p>
                      </div>
                      {coaId === '' && (
                        isExpanded
                          ? <ChevronUp size={16} className="text-gray-400 flex-shrink-0" />
                          : <ChevronDown size={16} className="text-gray-400 flex-shrink-0" />
                      )}
                    </div>
                  </div>

                  {/* Baris Transaksi */}
                  {isExpanded && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="bg-gray-50 border-b border-gray-100">
                            <th className="text-left py-2.5 px-4 font-bold text-gray-400 uppercase tracking-wide w-28">Tanggal</th>
                            <th className="text-left py-2.5 px-4 font-bold text-gray-400 uppercase tracking-wide w-32">No. Jurnal</th>
                            <th className="text-left py-2.5 px-4 font-bold text-gray-400 uppercase tracking-wide">Keterangan</th>
                            <th className="text-right py-2.5 px-4 font-bold text-blue-500 uppercase tracking-wide w-36">Debit</th>
                            <th className="text-right py-2.5 px-4 font-bold text-purple-500 uppercase tracking-wide w-36">Kredit</th>
                            <th className="text-right py-2.5 px-4 font-bold text-gray-500 uppercase tracking-wide w-36">Saldo</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(acct.linesWithBalance || []).map((line: any, i: number) => (
                            <tr key={i} className="border-b border-gray-50 hover:bg-gray-50/60 transition-colors">
                              <td className="py-2.5 px-4 text-gray-500">
                                {line.date
                                  ? format(new Date(line.date), 'dd MMM yyyy', { locale: idLocale })
                                  : '—'}
                              </td>
                              <td className="py-2.5 px-4">
                                <span className="font-mono text-primary-600 font-semibold">{line.journalNo || '—'}</span>
                              </td>
                              <td className="py-2.5 px-4 text-gray-700 max-w-xs">
                                <span className="line-clamp-2">{line.description || '—'}</span>
                              </td>
                              <td className="py-2.5 px-4 text-right">
                                {(line.debit || 0) > 0
                                  ? <span className="font-semibold text-blue-700">{fmt(line.debit)}</span>
                                  : <span className="text-gray-200">—</span>}
                              </td>
                              <td className="py-2.5 px-4 text-right">
                                {(line.credit || 0) > 0
                                  ? <span className="font-semibold text-purple-700">{fmt(line.credit)}</span>
                                  : <span className="text-gray-200">—</span>}
                              </td>
                              <td className="py-2.5 px-4 text-right">
                                <span className={`font-bold ${(line.runningBalance || 0) >= 0 ? 'text-gray-800' : 'text-red-600'}`}>
                                  {(line.runningBalance || 0) < 0
                                    ? `(${fmt(Math.abs(line.runningBalance || 0))})`
                                    : fmt(line.runningBalance || 0)}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr className={`${typeInfo.bg} border-t border-gray-200`}>
                            <td colSpan={3} className={`py-2.5 px-4 text-right text-xs font-bold ${typeInfo.text}`}>
                              Subtotal — {acct.coa?.code} {acct.coa?.name}
                            </td>
                            <td className="py-2.5 px-4 text-right font-bold text-blue-700">{fmt(acct.totalDebit || 0)}</td>
                            <td className="py-2.5 px-4 text-right font-bold text-purple-700">{fmt(acct.totalCredit || 0)}</td>
                            <td className={`py-2.5 px-4 text-right font-bold ${(acct.balance || 0) >= 0 ? 'text-gray-800' : 'text-red-600'}`}>
                              {(acct.balance || 0) < 0
                                ? `(${fmt(Math.abs(acct.balance || 0))})`
                                : fmt(acct.balance || 0)}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Grand Total */}
            {accounts.length > 1 && (
              <div className="bg-gradient-to-r from-slate-800 to-slate-900 rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BookOpen size={16} className="text-slate-300" />
                    <span className="font-bold text-white">Grand Total Buku Besar</span>
                    <span className="text-slate-400 text-xs ml-1">
                      {format(new Date(startDate), 'dd MMM', { locale: idLocale })}
                      <ArrowRight size={10} className="inline mx-1" />
                      {format(new Date(endDate), 'dd MMM yyyy', { locale: idLocale })}
                    </span>
                  </div>
                  <div className="flex items-center gap-8">
                    <div className="text-center">
                      <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wide">Total Debit</p>
                      <p className="font-bold text-blue-400">{fmt(totalDebit)}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wide">Total Kredit</p>
                      <p className="font-bold text-purple-400">{fmt(totalCredit)}</p>
                    </div>
                    <div className={`px-4 py-2 rounded-xl ${isBalanced ? 'bg-green-500/20' : 'bg-red-500/20'}`}>
                      <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wide">Status</p>
                      <p className={`font-bold ${isBalanced ? 'text-green-400' : 'text-red-400'}`}>
                        {isBalanced ? '✓ Balance' : '⚠ Selisih'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
