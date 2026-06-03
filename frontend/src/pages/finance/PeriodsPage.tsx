import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { financeApi } from '../../api/client';
import { Lock, Unlock, CalendarClock } from 'lucide-react';
import Can from '../../components/ui/Can';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

const MONTHS = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];

export default function PeriodsPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [notes, setNotes] = useState('');
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({ queryKey: ['periods'], queryFn: () => financeApi.getPeriods() });
  const periods = data?.data?.data || data?.data || [];

  const closeMut = useMutation({
    mutationFn: (d: any) => financeApi.closePeriod(d),
    onSuccess: () => { toast.success('Periode ditutup'); qc.invalidateQueries({ queryKey: ['periods'] }); setNotes(''); },
  });
  const reopenMut = useMutation({
    mutationFn: (id: string) => financeApi.reopenPeriod(id),
    onSuccess: () => { toast.success('Periode dibuka kembali'); qc.invalidateQueries({ queryKey: ['periods'] }); },
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Tutup Buku (Periode Akuntansi)</h1>
          <p className="text-sm text-gray-500">Kunci periode agar transaksi & jurnal tidak bisa diubah pada bulan terkunci</p>
        </div>
      </div>

      <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-200 rounded-xl mb-6">
        <CalendarClock size={18} className="text-blue-600 mt-0.5 flex-shrink-0" />
        <p className="text-xs text-blue-700">
          Setelah periode <strong>DITUTUP</strong>, semua posting jurnal (penjualan, pembelian, penyesuaian, pembayaran) di bulan itu akan ditolak.
          Faktur pada periode tertutup tidak bisa dibatalkan langsung — terbitkan <strong>Nota Kredit</strong> di periode berjalan.
        </p>
      </div>

      <div className="card mb-6">
        <h3 className="text-sm font-semibold mb-3">Tutup Periode Baru</h3>
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="form-label">Bulan</label>
            <select className="form-select w-40" value={month} onChange={e => setMonth(Number(e.target.value))}>
              {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
            </select>
          </div>
          <div>
            <label className="form-label">Tahun</label>
            <input type="number" className="form-input w-28" value={year} onChange={e => setYear(Number(e.target.value))} />
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="form-label">Catatan</label>
            <input className="form-input" placeholder="opsional" value={notes} onChange={e => setNotes(e.target.value)} />
          </div>
          <Can module="finance" action="edit"><button onClick={() => closeMut.mutate({ year, month, notes })} disabled={closeMut.isPending} className="btn btn-primary flex items-center gap-2">
            <Lock size={16} /> {closeMut.isPending ? 'Menutup...' : 'Tutup Periode'}
          </button></Can>
        </div>
      </div>

      <div className="card p-0">
        <div className="p-4 border-b"><h3 className="text-sm font-semibold">Daftar Periode</h3></div>
        {isLoading ? <p className="p-6 text-center text-gray-400">Memuat...</p> :
          periods.length === 0 ? <p className="p-6 text-center text-gray-400">Belum ada periode yang ditutup</p> :
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs">
              <tr><th className="text-left p-3">Periode</th><th className="text-left p-3">Status</th><th className="text-left p-3">Ditutup</th><th className="text-left p-3">Oleh</th><th className="text-right p-3">Aksi</th></tr>
            </thead>
            <tbody>
              {periods.map((p: any) => (
                <tr key={p.id} className="border-t">
                  <td className="p-3 font-medium">{MONTHS[p.month - 1]} {p.year}</td>
                  <td className="p-3">{p.status === 'CLOSED'
                    ? <span className="badge badge-red flex items-center gap-1 w-fit"><Lock size={10} /> Tertutup</span>
                    : <span className="badge badge-green flex items-center gap-1 w-fit"><Unlock size={10} /> Terbuka</span>}</td>
                  <td className="p-3 text-gray-500">{p.closedAt ? format(new Date(p.closedAt), 'dd MMM yyyy HH:mm', { locale: id }) : '-'}</td>
                  <td className="p-3 text-gray-500">{p.closedBy?.fullName || '-'}</td>
                  <td className="p-3 text-right">
                    {p.status === 'CLOSED' && (
                      <button onClick={() => reopenMut.mutate(p.id)} disabled={reopenMut.isPending} className="btn btn-sm btn-secondary flex items-center gap-1 ml-auto">
                        <Unlock size={12} /> Buka
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>}
      </div>
    </div>
  );
}
