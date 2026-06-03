import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { loyaltyApi, salesApi } from '../../api/client';
import { Award, Plus, X } from 'lucide-react';
import Can from '../../components/ui/Can';
import toast from 'react-hot-toast';

export default function LoyaltyPage() {
  const [tab, setTab] = useState<'accounts' | 'programs'>('accounts');
  const [modal, setModal] = useState<'program' | 'account' | null>(null);
  const [pts, setPts] = useState<{ id: string; type: string } | null>(null);
  const [ptVal, setPtVal] = useState('');
  const qc = useQueryClient();

  const programs = useQuery({ queryKey: ['loy-prog'], queryFn: () => loyaltyApi.getPrograms() });
  const accounts = useQuery({ queryKey: ['loy-acc'], queryFn: () => loyaltyApi.getAccounts() });
  const customers = useQuery({ queryKey: ['customers-all'], queryFn: () => salesApi.getCustomers({ limit: 500 }), enabled: modal === 'account' });

  const progList = programs.data?.data?.data || [];
  const accList = accounts.data?.data?.data || [];
  const custList = customers.data?.data?.data || [];

  const [pf, setPf] = useState({ name: '', pointPerAmount: '', validFrom: '' });
  const [af, setAf] = useState({ customerId: '', programId: '' });
  const inv = () => { qc.invalidateQueries({ queryKey: ['loy-prog'] }); qc.invalidateQueries({ queryKey: ['loy-acc'] }); };

  const progMut = useMutation({ mutationFn: () => loyaltyApi.createProgram({ ...pf, pointPerAmount: Number(pf.pointPerAmount) }), onSuccess: () => { toast.success('Program dibuat'); inv(); setModal(null); setPf({ name: '', pointPerAmount: '', validFrom: '' }); } });
  const accMut = useMutation({ mutationFn: () => loyaltyApi.createAccount(af), onSuccess: () => { toast.success('Akun dibuat'); inv(); setModal(null); setAf({ customerId: '', programId: '' }); } });
  const ptMut = useMutation({ mutationFn: () => loyaltyApi.adjustPoints(pts!.id, { type: pts!.type, points: Number(ptVal) }), onSuccess: (r: any) => { toast.success(r.data?.message || 'OK'); inv(); setPts(null); setPtVal(''); } });

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Loyalty</h1><p className="text-sm text-gray-500">Program poin & akun loyalitas pelanggan</p></div>
        <Can module="sales" action="create"><button className="btn-primary" onClick={() => setModal(tab === 'programs' ? 'program' : 'account')}><Plus size={16} /> {tab === 'programs' ? 'Program' : 'Akun'}</button></Can>
      </div>
      <div className="flex gap-2 mb-4 border-b">
        <button onClick={() => setTab('accounts')} className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px ${tab === 'accounts' ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500'}`}>Akun Poin</button>
        <button onClick={() => setTab('programs')} className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px ${tab === 'programs' ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500'}`}>Program</button>
      </div>

      {tab === 'accounts' ? (
        <div className="card p-0"><table className="w-full text-sm"><thead className="bg-gray-50 text-gray-500 text-xs"><tr><th className="text-left p-3">Pelanggan</th><th className="text-left p-3">Program</th><th className="text-left p-3">Tier</th><th className="text-right p-3">Poin Tersedia</th><th className="w-44 p-3"></th></tr></thead>
          <tbody>{accList.map((a: any) => <tr key={a.id} className="border-t"><td className="p-3 font-medium">{a.customer?.name}</td><td className="p-3">{a.loyaltyProgram?.name}</td><td className="p-3"><span className="badge badge-yellow">{a.tierLevel}</span></td><td className="p-3 text-right font-semibold">{(a.totalPoints - a.usedPoints).toLocaleString('id-ID')}</td><td className="p-3 text-right"><div className="flex gap-1 justify-end"><button className="btn btn-sm btn-success" onClick={() => { setPts({ id: a.id, type: 'EARN' }); }}>+ Poin</button><button className="btn btn-sm btn-secondary" onClick={() => { setPts({ id: a.id, type: 'REDEEM' }); }}>Tukar</button></div></td></tr>)}
          {accList.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-gray-400">Belum ada akun loyalty</td></tr>}</tbody></table></div>
      ) : (
        <div className="card p-0"><table className="w-full text-sm"><thead className="bg-gray-50 text-gray-500 text-xs"><tr><th className="text-left p-3">Program</th><th className="text-right p-3">Poin / Rp</th><th className="text-right p-3">Anggota</th><th className="text-center p-3">Status</th></tr></thead>
          <tbody>{progList.map((p: any) => <tr key={p.id} className="border-t"><td className="p-3 font-medium">{p.name}</td><td className="p-3 text-right">{p.pointPerAmount}</td><td className="p-3 text-right">{p._count?.LoyaltyAccount || 0}</td><td className="p-3 text-center"><span className={`badge ${p.isActive ? 'badge-green' : 'badge-gray'}`}>{p.isActive ? 'Aktif' : 'Nonaktif'}</span></td></tr>)}
          {progList.length === 0 && <tr><td colSpan={4} className="p-8 text-center text-gray-400">Belum ada program</td></tr>}</tbody></table></div>
      )}

      {modal === 'program' && <Shell title="Program Loyalty" close={() => setModal(null)} onSave={() => progMut.mutate()} saving={progMut.isPending}>
        <div><label className="form-label">Nama *</label><input className="form-input" value={pf.name} onChange={e => setPf({ ...pf, name: e.target.value })} /></div>
        <div><label className="form-label">Poin per Rp (mis. 0.001 = 1 poin/1000) *</label><input type="number" step="any" className="form-input" value={pf.pointPerAmount} onChange={e => setPf({ ...pf, pointPerAmount: e.target.value })} /></div>
        <div><label className="form-label">Berlaku Dari</label><input type="date" className="form-input" value={pf.validFrom} onChange={e => setPf({ ...pf, validFrom: e.target.value })} /></div>
      </Shell>}
      {modal === 'account' && <Shell title="Akun Loyalty" close={() => setModal(null)} onSave={() => accMut.mutate()} saving={accMut.isPending}>
        <div><label className="form-label">Pelanggan *</label><select className="form-select" value={af.customerId} onChange={e => setAf({ ...af, customerId: e.target.value })}><option value="">— pilih —</option>{custList.map((c: any) => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}</select></div>
        <div><label className="form-label">Program *</label><select className="form-select" value={af.programId} onChange={e => setAf({ ...af, programId: e.target.value })}><option value="">— pilih —</option>{progList.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
      </Shell>}
      {pts && <Shell title={pts.type === 'EARN' ? 'Tambah Poin' : 'Tukar Poin'} close={() => setPts(null)} onSave={() => ptMut.mutate()} saving={ptMut.isPending}>
        <div><label className="form-label">Jumlah Poin</label><input type="number" className="form-input" value={ptVal} onChange={e => setPtVal(e.target.value)} /></div>
      </Shell>}
    </div>
  );
}
function Shell({ title, close, children, onSave, saving }: any) {
  return <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"><div className="bg-white rounded-2xl shadow-xl w-full max-w-md"><div className="flex items-center justify-between p-5 border-b"><h3 className="font-bold flex items-center gap-2"><Award size={18} className="text-primary-600" />{title}</h3><button onClick={close}><X size={18} /></button></div><div className="p-5 space-y-3">{children}<div className="flex justify-end gap-3 pt-2 border-t"><button className="btn btn-secondary" onClick={close}>Batal</button><button className="btn-primary" disabled={saving} onClick={onSave}>{saving ? '...' : 'Simpan'}</button></div></div></div></div>;
}
