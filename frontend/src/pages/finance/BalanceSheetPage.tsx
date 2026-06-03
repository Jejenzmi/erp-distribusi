import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { financeApi } from '../../api/client';
import { useCurrencyStore } from '../../store/currencyStore';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import ExportButtons from '../../components/ui/ExportButtons';
import { exportPdf, exportExcel, printReportArea } from '../../utils/export';

function Section({ title, groups, color }: { title: string; groups: any[]; color: string }) {
  const { format: fmt } = useCurrencyStore();
  const total = groups.reduce((s: number, g: any) => {
    const ownBal = g.balance || 0;
    const childrenBal = (g.children || []).reduce((cs: number, c: any) => cs + (c.balance || 0), 0);
    return s + ownBal + childrenBal;
  }, 0);

  return (
    <div className="mb-6">
      <div className={`flex items-center justify-between py-2 px-4 rounded-lg ${color} mb-2`}>
        <h3 className="font-bold text-sm uppercase tracking-wide">{title}</h3>
        <span className="font-bold">{fmt(total)}</span>
      </div>
      {groups.map(g => (
        <div key={g.code}>
          {/* Group header */}
          {g.children && g.children.length > 0 ? (
            <div className="flex items-center justify-between px-4 py-1.5 bg-gray-50 border-b">
              <span className="text-sm font-semibold text-gray-700">
                <span className="font-mono text-xs text-gray-400 mr-2">{g.code}</span>
                {g.name}
              </span>
              <span className="text-sm font-semibold">
                {fmt((g.balance || 0) + g.children.reduce((s: number, c: any) => s + (c.balance || 0), 0))}
              </span>
            </div>
          ) : null}
          {/* Child rows */}
          {(g.children || []).map((c: any) => (
            <div key={c.code} className="flex items-center justify-between px-4 py-1.5 border-b border-gray-50 hover:bg-gray-50/50">
              <span className="text-sm text-gray-600 pl-6">
                <span className="font-mono text-xs text-gray-400 mr-2">{c.code}</span>
                {c.name}
              </span>
              <span className="text-sm">{fmt(c.balance || 0)}</span>
            </div>
          ))}
          {/* If no children, show as leaf */}
          {(!g.children || g.children.length === 0) && (
            <div className="flex items-center justify-between px-4 py-1.5 border-b border-gray-50 hover:bg-gray-50/50">
              <span className="text-sm text-gray-600">
                <span className="font-mono text-xs text-gray-400 mr-2">{g.code}</span>
                {g.name}
              </span>
              <span className="text-sm">{fmt(g.balance || 0)}</span>
            </div>
          )}
        </div>
      ))}
      <div className="flex items-center justify-between px-4 py-2 bg-gray-100 rounded-b-lg">
        <span className="text-sm font-semibold text-gray-700">Total {title}</span>
        <span className="font-bold text-gray-900">{fmt(total)}</span>
      </div>
    </div>
  );
}

export default function BalanceSheetPage() {
  const today = new Date().toISOString().split('T')[0];
  const [asOfDate, setAsOfDate] = useState(today);
  const { format: fmt } = useCurrencyStore();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['balance-sheet', asOfDate],
    queryFn: () => financeApi.getBalanceSheet({ asOfDate }),
  });

  const bs = data?.data?.data;

  const handlePrint = () => printReportArea('bs-report', 'Neraca Posisi Keuangan');

  const handlePdf = () => {
    if (!bs) return;
    const rows: any[] = [];
    // Aset
    rows.push({ akun: '── ASET ──', kode: '', nilai: '' });
    (bs.assetSection || []).forEach((g: any) => {
      (g.children || []).forEach((c: any) => rows.push({ kode: c.code, akun: '  ' + c.name, nilai: Number(c.balance || 0).toLocaleString('id-ID') }));
      if (!g.children?.length) rows.push({ kode: g.code, akun: g.name, nilai: Number(g.balance || 0).toLocaleString('id-ID') });
    });
    rows.push({ kode: '', akun: 'TOTAL ASET', nilai: Number(bs.totalAssets).toLocaleString('id-ID') });
    rows.push({ kode: '', akun: '', nilai: '' });
    // Liabilitas
    rows.push({ akun: '── LIABILITAS ──', kode: '', nilai: '' });
    (bs.liabilitySection || []).forEach((g: any) => {
      (g.children || []).forEach((c: any) => rows.push({ kode: c.code, akun: '  ' + c.name, nilai: Number(c.balance || 0).toLocaleString('id-ID') }));
      if (!g.children?.length) rows.push({ kode: g.code, akun: g.name, nilai: Number(g.balance || 0).toLocaleString('id-ID') });
    });
    rows.push({ akun: '── EKUITAS ──', kode: '', nilai: '' });
    (bs.equitySection || []).forEach((g: any) => {
      (g.children || []).forEach((c: any) => rows.push({ kode: c.code, akun: '  ' + c.name, nilai: Number(c.balance || 0).toLocaleString('id-ID') }));
      if (!g.children?.length) rows.push({ kode: g.code, akun: g.name, nilai: Number(g.balance || 0).toLocaleString('id-ID') });
    });
    rows.push({ kode: '', akun: 'TOTAL LIABILITAS & EKUITAS', nilai: Number(bs.totalLiabilitiesAndEquity).toLocaleString('id-ID') });

    exportPdf({
      title: 'LAPORAN POSISI KEUANGAN (NERACA)',
      subtitle: `Per ${format(new Date(asOfDate), 'dd MMMM yyyy', { locale: idLocale })}`,
      psak: 'PSAK 1 — Penyajian Laporan Keuangan',
      filename: `neraca-${asOfDate}.pdf`,
      columns: [
        { header: 'Kode', dataKey: 'kode', width: 20 },
        { header: 'Nama Akun', dataKey: 'akun' },
        { header: 'Nilai (Rp)', dataKey: 'nilai', align: 'right', width: 45 },
      ],
      rows,
      summaryRows: [
        { label: 'Total Aset', value: `Rp ${Number(bs.totalAssets).toLocaleString('id-ID')}` },
        { label: 'Total Liabilitas & Ekuitas', value: `Rp ${Number(bs.totalLiabilitiesAndEquity).toLocaleString('id-ID')}` },
        { label: 'Status', value: bs.isBalanced ? 'BALANCE ✓' : 'TIDAK BALANCE !' },
      ],
    });
  };

  const handleExcel = () => {
    if (!bs) return;
    const rows: (string | number)[][] = [];
    rows.push(['── ASET ──', '', '']);
    (bs.assetSection || []).forEach((g: any) => {
      (g.children || []).forEach((c: any) => rows.push([c.code, '  ' + c.name, c.balance || 0]));
      if (!g.children?.length) rows.push([g.code, g.name, g.balance || 0]);
    });
    rows.push(['', 'TOTAL ASET', bs.totalAssets]);
    rows.push([], ['── LIABILITAS ──', '', '']);
    (bs.liabilitySection || []).forEach((g: any) => {
      (g.children || []).forEach((c: any) => rows.push([c.code, '  ' + c.name, c.balance || 0]));
      if (!g.children?.length) rows.push([g.code, g.name, g.balance || 0]);
    });
    rows.push([], ['── EKUITAS ──', '', '']);
    (bs.equitySection || []).forEach((g: any) => {
      (g.children || []).forEach((c: any) => rows.push([c.code, '  ' + c.name, c.balance || 0]));
      if (!g.children?.length) rows.push([g.code, g.name, g.balance || 0]);
    });
    rows.push(['', 'TOTAL LIABILITAS & EKUITAS', bs.totalLiabilitiesAndEquity]);
    exportExcel({
      filename: `neraca-${asOfDate}`,
      sheetName: 'Neraca',
      title: 'LAPORAN POSISI KEUANGAN (NERACA)',
      subtitle: `Per ${asOfDate}`,
      headers: ['Kode Akun', 'Nama Akun', 'Nilai (Rp)'],
      rows,
      summaryRows: [
        ['Total Aset', bs.totalAssets],
        ['Total Liabilitas & Ekuitas', bs.totalLiabilitiesAndEquity],
      ],
    });
  };

  return (
    <div>
      <div className="page-header" data-no-print>
        <div>
          <h1 className="page-title">Laporan Posisi Keuangan (Neraca)</h1>
          <p className="text-sm text-gray-500">PSAK 1 — Balance Sheet</p>
        </div>
        <div className="flex gap-2 flex-wrap items-center">
          <input
            type="date"
            className="form-input w-44"
            value={asOfDate}
            onChange={e => setAsOfDate(e.target.value)}
          />
          <button className="btn btn-secondary" onClick={() => refetch()}>Tampilkan</button>
          <ExportButtons
            onPrint={handlePrint}
            onPdf={handlePdf}
            onExcel={handleExcel}
            disabled={!bs}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full" /></div>
      ) : bs ? (
        <div id="bs-report" className="print:text-sm">
          {/* Header */}
          <div className="card mb-4 text-center">
            <p className="text-xs text-gray-400 uppercase tracking-wide">PT Zen Multimedia Indonesia</p>
            <h2 className="text-xl font-bold text-gray-900 mt-1">LAPORAN POSISI KEUANGAN</h2>
            <p className="text-sm text-gray-600 mt-1">
              Per {format(new Date(asOfDate), 'dd MMMM yyyy', { locale: idLocale })}
            </p>
            <p className="text-xs text-gray-400 mt-0.5">Sesuai PSAK 1 — Penyajian Laporan Keuangan</p>
            <div className="flex items-center justify-center gap-2 mt-3">
              {bs.isBalanced ? (
                <span className="flex items-center gap-1 text-xs text-green-600 bg-green-50 px-3 py-1 rounded-full">
                  <CheckCircle2 size={12} /> Neraca Balance ✓
                </span>
              ) : (
                <span className="flex items-center gap-1 text-xs text-red-500 bg-red-50 px-3 py-1 rounded-full">
                  <AlertCircle size={12} /> Neraca Tidak Balance — Periksa Jurnal
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* ASET */}
            <div className="card p-0 overflow-hidden">
              <Section title="ASET" groups={bs.assetSection} color="bg-blue-50 text-blue-800" />
              <div className="px-4 py-3 bg-blue-600 text-white flex items-center justify-between rounded-b-xl">
                <span className="font-bold uppercase text-sm">TOTAL ASET</span>
                <span className="text-lg font-bold">{fmt(bs.totalAssets)}</span>
              </div>
            </div>

            {/* LIABILITAS & EKUITAS */}
            <div className="card p-0 overflow-hidden">
              <Section title="LIABILITAS" groups={bs.liabilitySection} color="bg-red-50 text-red-800" />
              <Section title="EKUITAS" groups={bs.equitySection} color="bg-purple-50 text-purple-800" />
              {bs.netIncome !== 0 && (
                <div className="flex items-center justify-between px-4 py-2 bg-gray-50 border-b">
                  <span className="text-sm text-gray-600 pl-4">Laba / (Rugi) Tahun Berjalan</span>
                  <span className={`text-sm font-semibold ${bs.netIncome >= 0 ? 'text-green-600' : 'text-red-500'}`}>{fmt(bs.netIncome)}</span>
                </div>
              )}
              <div className="px-4 py-3 bg-purple-600 text-white flex items-center justify-between rounded-b-xl">
                <span className="font-bold uppercase text-sm">TOTAL LIABILITAS & EKUITAS</span>
                <span className="text-lg font-bold">{fmt(bs.totalLiabilitiesAndEquity)}</span>
              </div>
            </div>
          </div>

          {/* Balance check */}
          <div className={`card mt-4 flex items-center justify-between ${bs.isBalanced ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
            <div>
              <p className="font-semibold text-sm">Persamaan Akuntansi (PSAK 1)</p>
              <p className="text-xs text-gray-500 mt-0.5">Aset = Liabilitas + Ekuitas</p>
            </div>
            <div className="text-right">
              <p className="text-sm">
                <span className="font-semibold">{fmt(bs.totalAssets)}</span>
                {' = '}
                <span className="font-semibold">{fmt(bs.totalLiabilitiesAndEquity)}</span>
              </p>
              <p className={`text-xs font-semibold ${bs.isBalanced ? 'text-green-600' : 'text-red-500'}`}>
                {bs.isBalanced ? '✓ Seimbang' : `Selisih: ${fmt(Math.abs(bs.totalAssets - bs.totalLiabilitiesAndEquity))}`}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="card text-center text-gray-400 py-12">Pilih tanggal dan klik Tampilkan</div>
      )}
    </div>
  );
}
