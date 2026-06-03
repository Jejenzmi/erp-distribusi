import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { financeApi } from '../../api/client';
import apiClient from '../../api/client';
import { Receipt, Download, FileCheck2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { useCurrencyStore } from '../../store/currencyStore';

const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

export default function TaxPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [view, setView] = useState<'output' | 'input'>('output');
  const qc = useQueryClient();
  const { format: fmt } = useCurrencyStore();

  const { data, isLoading } = useQuery({ queryKey: ['ppn', year, month], queryFn: () => financeApi.getPpnReport({ year, month }) });
  const rep = data?.data?.data;
  const s = rep?.summary;

  const assignMut = useMutation({
    mutationFn: (id: string) => financeApi.assignTaxNumber(id),
    onSuccess: (r: any) => { toast.success(r.data?.message || 'Nomor faktur pajak terbit'); qc.invalidateQueries({ queryKey: ['ppn'] }); },
  });

  const exportCsv = async () => {
    try {
      const res = await apiClient.get('/finance/efaktur-export', { params: { year, month }, responseType: 'blob' });
      const url = URL.createObjectURL(res.data as Blob);
      const a = document.createElement('a'); a.href = url; a.download = `efaktur_${year}-${String(month).padStart(2, '0')}.csv`; a.click();
      URL.revokeObjectURL(url);
    } catch { toast.error('Gagal mengekspor'); }
  };

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Pajak (PPN & e-Faktur)</h1><p className="text-sm text-gray-500">Laporan PPN Keluaran & Masukan, nomor faktur pajak, ekspor e-Faktur</p></div>
        <button className="btn btn-secondary flex items-center gap-2" onClick={exportCsv}><Download size={16} /> Ekspor e-Faktur (CSV)</button>
      </div>

      <div className="card mb-4">
        <div className="flex flex-wrap items-end gap-3">
          <div><label className="form-label">Bulan</label><select className="form-select w-40" value={month} onChange={e => setMonth(Number(e.target.value))}>{MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}</select></div>
          <div><label className="form-label">Tahun</label><input type="number" className="form-input w-28" value={year} onChange={e => setYear(Number(e.target.value))} /></div>
        </div>
      </div>

      {/* Ringkasan */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
        <div className="card p-4"><p className="text-xs text-gray-500">PPN Keluaran (Output)</p><p className="text-lg font-bold text-blue-700">{fmt(s?.outputTotal || 0)}</p><p className="text-[11px] text-gray-400">DPP {fmt(s?.outputDpp || 0)}</p></div>
        <div className="card p-4"><p className="text-xs text-gray-500">PPN Masukan (Input)</p><p className="text-lg font-bold text-green-700">{fmt(s?.inputTotal || 0)}</p><p className="text-[11px] text-gray-400">DPP {fmt(s?.inputDpp || 0)}</p></div>
        <div className={`card p-4 ${s?.status === 'KURANG_BAYAR' ? 'bg-orange-50 border-orange-200' : 'bg-emerald-50 border-emerald-200'}`}>
          <p className="text-xs text-gray-500">PPN {s?.status === 'KURANG_BAYAR' ? 'Kurang Bayar' : 'Lebih Bayar'}</p>
          <p className="text-lg font-bold">{fmt(Math.abs(s?.net || 0))}</p>
          <p className="text-[11px] text-gray-400">Keluaran − Masukan</p>
        </div>
        <div className="card p-4"><p className="text-xs text-gray-500">Periode</p><p className="text-lg font-bold text-gray-800">{MONTHS[month - 1]} {year}</p></div>
      </div>

      <div className="flex gap-2 mb-4 border-b">
        <button onClick={() => setView('output')} className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px ${view === 'output' ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500'}`}>PPN Keluaran ({rep?.output?.length || 0})</button>
        <button onClick={() => setView('input')} className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px ${view === 'input' ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500'}`}>PPN Masukan ({rep?.input?.length || 0})</button>
      </div>

      <div className="card p-0 overflow-x-auto">
        {isLoading ? <p className="p-8 text-center text-gray-400">Memuat...</p> : view === 'output' ? (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs"><tr><th className="text-left p-3">No. Faktur Pajak</th><th className="text-left p-3">Invoice</th><th className="text-left p-3">Pelanggan</th><th className="text-left p-3">Tanggal</th><th className="text-right p-3">DPP</th><th className="text-right p-3">PPN</th><th className="p-3"></th></tr></thead>
            <tbody>{(rep?.output || []).map((r: any) => (
              <tr key={r.id} className="border-t">
                <td className="p-3 font-mono">{r.taxInvoiceNo || <span className="text-gray-300">belum terbit</span>}</td>
                <td className="p-3 font-mono text-primary-600">{r.no}</td>
                <td className="p-3">{r.party}</td>
                <td className="p-3 text-gray-500">{format(new Date(r.date), 'dd MMM yyyy', { locale: idLocale })}</td>
                <td className="p-3 text-right">{fmt(r.dpp)}</td>
                <td className="p-3 text-right font-semibold">{fmt(r.ppn)}</td>
                <td className="p-3 text-right">{!r.taxInvoiceNo && <button onClick={() => assignMut.mutate(r.id)} disabled={assignMut.isPending} className="btn btn-sm btn-primary flex items-center gap-1 ml-auto"><FileCheck2 size={12} /> Terbitkan NSFP</button>}</td>
              </tr>))}
              {(rep?.output || []).length === 0 && <tr><td colSpan={7} className="p-8 text-center text-gray-400">Tidak ada faktur keluaran pada periode ini</td></tr>}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs"><tr><th className="text-left p-3">No. Tagihan</th><th className="text-left p-3">No. Faktur Vendor</th><th className="text-left p-3">Vendor</th><th className="text-left p-3">Tanggal</th><th className="text-right p-3">DPP</th><th className="text-right p-3">PPN</th></tr></thead>
            <tbody>{(rep?.input || []).map((r: any) => (
              <tr key={r.id} className="border-t">
                <td className="p-3 font-mono text-primary-600">{r.no}</td>
                <td className="p-3 font-mono">{r.vendorInvoiceNo || '-'}</td>
                <td className="p-3">{r.party}</td>
                <td className="p-3 text-gray-500">{format(new Date(r.date), 'dd MMM yyyy', { locale: idLocale })}</td>
                <td className="p-3 text-right">{fmt(r.dpp)}</td>
                <td className="p-3 text-right font-semibold">{fmt(r.ppn)}</td>
              </tr>))}
              {(rep?.input || []).length === 0 && <tr><td colSpan={6} className="p-8 text-center text-gray-400">Tidak ada faktur masukan pada periode ini</td></tr>}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
