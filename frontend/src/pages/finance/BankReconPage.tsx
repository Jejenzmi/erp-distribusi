import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { bankApi } from '../../api/client';
import { Landmark, Plus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { useCurrencyStore } from '../../store/currencyStore';
import Can from '../../components/ui/Can';

export default function BankReconPage() {
  const [modal, setModal] = useState(false);
  const [f, setF] = useState({ accountCode: '', statementDate: '', statementBalance: '', notes: '' });
  const qc = useQueryClient();
  const { format: fmt } = useCurrencyStore();

  const book = useQuery({ queryKey: ['bank-book'], queryFn: () => bankApi.getBook() });
  const recon = useQuery({ queryKey: ['bank-recon'], queryFn: () => bankApi.getRecon() });
  const accounts = book.data?.data?.data || [];
  const recons = recon.data?.data?.data || [];

  const createMut = useMutation({ mutationFn: () => bankApi.createRecon({ ...f, statementBalance: Number(f.statementBalance) }), onSuccess: (r: any) => { toast.success(r.data?.message || 'Rekonsiliasi dibuat'); qc.invalidateQueries({ queryKey: ['bank-recon'] }); setModal(false); setF({ accountCode: '', statementDate: '', statementBalance: '', notes: '' }); } });

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Rekonsiliasi Bank</h1><p className="text-sm text-gray-500">Cocokkan saldo buku besar dengan rekening koran</p></div>
        <Can module="finance" action="create"><button className="btn-primary" onClick={() => setModal(true)}><Plus size={16} /> Rekonsiliasi</button></Can>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        {accounts.map((a: any) => <div key={a.code} className="card p-4"><p className="text-xs text-gray-500">{a.name}</p><p className="text-sm font-bold text-gray-800">{fmt(a.balance)}</p><p className="text-[10px] text-gray-400 font-mono">{a.code} · saldo buku</p></div>)}
      </div>

      <div className="card p-0"><table className="w-full text-sm"><thead className="bg-gray-50 text-gray-500 text-xs"><tr><th className="text-left p-3">Tanggal</th><th className="text-left p-3">Akun</th><th className="text-right p-3">Saldo Buku</th><th className="text-right p-3">Saldo Rekening</th><th className="text-right p-3">Selisih</th><th className="text-center p-3">Status</th></tr></thead>
        <tbody>{recons.map((r: any) => <tr key={r.id} className="border-t"><td className="p-3">{format(new Date(r.statementDate), 'dd MMM yyyy', { locale: idLocale })}</td><td className="p-3 font-mono">{r.accountCode}</td><td className="p-3 text-right">{fmt(r.bookBalance)}</td><td className="p-3 text-right">{fmt(r.statementBalance)}</td><td className={`p-3 text-right font-semibold ${Math.abs(r.difference) < 1 ? 'text-green-600' : 'text-red-600'}`}>{fmt(r.difference)}</td><td className="p-3 text-center"><span className={`badge ${r.status === 'RECONCILED' ? 'badge-green' : 'badge-yellow'}`}>{r.status === 'RECONCILED' ? 'Cocok' : 'Selisih'}</span></td></tr>)}
        {recons.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-gray-400">Belum ada rekonsiliasi</td></tr>}</tbody></table></div>

      {modal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b"><h3 className="font-bold flex items-center gap-2"><Landmark size={18} className="text-primary-600" /> Rekonsiliasi Bank</h3><button onClick={() => setModal(false)}><X size={18} /></button></div>
            <div className="p-5 space-y-3">
              <div><label className="form-label">Akun Bank/Kas *</label><select className="form-select" value={f.accountCode} onChange={e => setF({ ...f, accountCode: e.target.value })}><option value="">— pilih —</option>{accounts.map((a: any) => <option key={a.code} value={a.code}>{a.code} — {a.name}</option>)}</select></div>
              <div><label className="form-label">Tanggal Rekening *</label><input type="date" className="form-input" value={f.statementDate} onChange={e => setF({ ...f, statementDate: e.target.value })} /></div>
              <div><label className="form-label">Saldo Rekening Koran *</label><input type="number" className="form-input" value={f.statementBalance} onChange={e => setF({ ...f, statementBalance: e.target.value })} /></div>
              <p className="text-xs text-gray-400 bg-gray-50 p-3 rounded-lg">Saldo buku diambil otomatis dari jurnal ter-posting akun terkait. Selisih dihitung otomatis.</p>
              <div className="flex justify-end gap-3 pt-2 border-t"><button className="btn btn-secondary" onClick={() => setModal(false)}>Batal</button><button className="btn-primary" disabled={createMut.isPending || !f.accountCode || !f.statementDate} onClick={() => createMut.mutate()}>Rekonsiliasi</button></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
