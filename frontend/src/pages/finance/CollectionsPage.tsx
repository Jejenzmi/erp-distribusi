import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { financeApi } from '../../api/client';
import { Bell, ShieldAlert, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { useCurrencyStore } from '../../store/currencyStore';
import Can from '../../components/ui/Can';

const bucketBadge: Record<string, string> = { 'belum': 'badge-gray', '1-30': 'badge-yellow', '31-60': 'badge-yellow', '61-90': 'badge-red', '>90': 'badge-red' };
const creditBadge: Record<string, string> = { NORMAL: 'badge-green', WARNING: 'badge-yellow', OVER_LIMIT: 'badge-red', BLOCKED: 'badge-red' };

export default function CollectionsPage() {
  const [tab, setTab] = useState<'collections' | 'credit'>('collections');
  const qc = useQueryClient();
  const { format: fmt } = useCurrencyStore();

  const coll = useQuery({ queryKey: ['collections'], queryFn: () => financeApi.getCollections() });
  const credit = useQuery({ queryKey: ['credit-control'], queryFn: () => financeApi.getCreditControl(), enabled: tab === 'credit' });

  const rows = coll.data?.data?.data?.rows || [];
  const s = coll.data?.data?.data?.summary;
  const creditRows = credit.data?.data?.data || [];

  const remindMut = useMutation({ mutationFn: (id: string) => financeApi.remindInvoice(id), onSuccess: () => toast.success('Pengingat dibuat') });
  const creditMut = useMutation({ mutationFn: ({ id, status }: any) => financeApi.setCreditStatus(id, { status }), onSuccess: () => { toast.success('Status kredit diperbarui'); qc.invalidateQueries({ queryKey: ['credit-control'] }); } });

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Penagihan & Kontrol Kredit</h1><p className="text-sm text-gray-500">Pantau piutang jatuh tempo & batasi kredit pelanggan</p></div>
      </div>

      {s && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          <div className="card p-4"><p className="text-xs text-gray-500">Total Piutang</p><p className="text-lg font-bold text-gray-800">{fmt(s.totalOutstanding)}</p></div>
          <div className="card p-4 bg-red-50 border-red-200"><p className="text-xs text-gray-500">Jatuh Tempo (Overdue)</p><p className="text-lg font-bold text-red-600">{fmt(s.overdueAmount)}</p></div>
          <div className="card p-4"><p className="text-xs text-gray-500">Faktur Overdue</p><p className="text-lg font-bold text-orange-600">{s.overdueCount}</p></div>
          <div className="card p-4"><p className="text-xs text-gray-500">Jatuh Tempo ≤7 hari</p><p className="text-lg font-bold text-yellow-600">{s.dueSoonCount}</p></div>
        </div>
      )}

      <div className="flex gap-2 mb-4 border-b">
        <button onClick={() => setTab('collections')} className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px ${tab === 'collections' ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500'}`}>Daftar Penagihan</button>
        <button onClick={() => setTab('credit')} className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px ${tab === 'credit' ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500'}`}>Kontrol Kredit</button>
      </div>

      {tab === 'collections' ? (
        <div className="card p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs"><tr><th className="text-left p-3">Invoice</th><th className="text-left p-3">Pelanggan</th><th className="text-left p-3">Jatuh Tempo</th><th className="text-right p-3">Sisa</th><th className="text-center p-3">Umur</th><th className="w-28 p-3"></th></tr></thead>
            <tbody>{rows.map((r: any) => (
              <tr key={r.id} className="border-t">
                <td className="p-3 font-mono text-primary-600">{r.invoiceNo}</td>
                <td className="p-3"><p className="font-medium">{r.customer?.name}</p><p className="text-xs text-gray-400">{r.customer?.phone || r.customer?.code}</p></td>
                <td className="p-3">{format(new Date(r.dueDate), 'dd MMM yyyy', { locale: idLocale })}{r.daysOverdue > 0 && <span className="text-xs text-red-500 block">+{r.daysOverdue} hari</span>}</td>
                <td className="p-3 text-right font-semibold text-orange-600">{fmt(r.outstanding)}</td>
                <td className="p-3 text-center"><span className={`badge ${bucketBadge[r.bucket]}`}>{r.bucket === 'belum' ? 'Belum JT' : r.bucket + ' hr'}</span></td>
                <td className="p-3 text-right"><Can module="finance" action="edit"><button className="btn btn-sm btn-secondary flex items-center gap-1 ml-auto" disabled={remindMut.isPending} onClick={() => remindMut.mutate(r.id)}><Bell size={12} /> Ingatkan</button></Can></td>
              </tr>))}
              {rows.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-gray-400">Tidak ada piutang berjalan 🎉</td></tr>}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs"><tr><th className="text-left p-3">Pelanggan</th><th className="text-right p-3">Limit</th><th className="text-right p-3">Terpakai</th><th className="text-right p-3">Tersedia</th><th className="text-left p-3 w-40">Pemakaian</th><th className="text-center p-3">Status</th><th className="w-40 p-3"></th></tr></thead>
            <tbody>{creditRows.map((r: any) => (
              <tr key={r.id} className="border-t">
                <td className="p-3"><p className="font-medium">{r.customer?.name}</p><p className="text-xs text-gray-400 font-mono">{r.customer?.code}</p></td>
                <td className="p-3 text-right">{fmt(r.creditLimit)}</td>
                <td className="p-3 text-right">{fmt(r.usedCredit)}</td>
                <td className="p-3 text-right">{fmt(r.availableCredit)}</td>
                <td className="p-3"><div className="flex items-center gap-2"><div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden"><div className={`h-full ${r.usagePct >= 100 ? 'bg-red-500' : r.usagePct >= 80 ? 'bg-yellow-500' : 'bg-green-500'}`} style={{ width: `${Math.min(r.usagePct, 100)}%` }} /></div><span className="text-xs w-9 text-right">{r.usagePct.toFixed(0)}%</span></div></td>
                <td className="p-3 text-center"><span className={`badge ${creditBadge[r.status]}`}>{r.status}</span></td>
                <td className="p-3 text-right"><Can module="finance" action="edit">{r.status === 'BLOCKED'
                  ? <button className="btn btn-sm btn-success flex items-center gap-1 ml-auto" onClick={() => creditMut.mutate({ id: r.customer.id, status: 'NORMAL' })}><ShieldCheck size={12} /> Buka</button>
                  : <button className="btn btn-sm flex items-center gap-1 ml-auto bg-red-500 text-white hover:bg-red-600" onClick={() => creditMut.mutate({ id: r.customer.id, status: 'BLOCKED' })}><ShieldAlert size={12} /> Blokir</button>}</Can></td>
              </tr>))}
              {creditRows.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-gray-400">Belum ada data kredit pelanggan</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
