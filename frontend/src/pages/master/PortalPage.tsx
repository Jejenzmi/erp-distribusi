import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { portalApi, salesApi, purchasingApi } from '../../api/client';
import { Globe, Plus, X } from 'lucide-react';
import Can from '../../components/ui/Can';
import toast from 'react-hot-toast';

export default function PortalPage() {
  const [modal, setModal] = useState(false);
  const [f, setF] = useState({ kind: 'CUSTOMER', partnerId: '', username: '', password: '' });
  const qc = useQueryClient();

  const { data } = useQuery({ queryKey: ['portal-users'], queryFn: () => portalApi.getUsers() });
  const customers = useQuery({ queryKey: ['customers-all'], queryFn: () => salesApi.getCustomers({ limit: 500 }), enabled: modal && f.kind === 'CUSTOMER' });
  const vendors = useQuery({ queryKey: ['vendors-all'], queryFn: () => purchasingApi.getVendors({ limit: 500 }), enabled: modal && f.kind === 'SUPPLIER' });

  const cust = data?.data?.data?.customers || [];
  const supp = data?.data?.data?.suppliers || [];
  const partners = f.kind === 'CUSTOMER' ? (customers.data?.data?.data || []) : (vendors.data?.data?.data || []);

  const createMut = useMutation({ mutationFn: () => portalApi.createUser(f), onSuccess: (r: any) => { toast.success(r.data?.message || 'Akun dibuat'); qc.invalidateQueries({ queryKey: ['portal-users'] }); setModal(false); setF({ kind: 'CUSTOMER', partnerId: '', username: '', password: '' }); } });

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Portal Pelanggan & Supplier</h1><p className="text-sm text-gray-500">Akun login self-service untuk mitra</p></div>
        <Can module="master" action="create"><button className="btn-primary" onClick={() => setModal(true)}><Plus size={16} /> Akun Portal</button></Can>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card p-0"><div className="p-3 border-b font-semibold text-sm">Portal Pelanggan ({cust.length})</div>
          <table className="w-full text-sm"><tbody>{cust.map((c: any) => <tr key={c.id} className="border-t"><td className="p-3"><p className="font-medium">{c.customer?.name}</p><p className="text-xs text-gray-400">{c.customer?.code}</p></td><td className="p-3 font-mono text-xs">{c.user?.username}</td><td className="p-3 text-center"><span className={`badge ${c.user?.status === 'ACTIVE' ? 'badge-green' : 'badge-gray'}`}>{c.user?.status}</span></td></tr>)}
          {cust.length === 0 && <tr><td className="p-6 text-center text-gray-400">Belum ada</td></tr>}</tbody></table></div>
        <div className="card p-0"><div className="p-3 border-b font-semibold text-sm">Portal Supplier ({supp.length})</div>
          <table className="w-full text-sm"><tbody>{supp.map((s: any) => <tr key={s.id} className="border-t"><td className="p-3"><p className="font-medium">{s.vendor?.name}</p><p className="text-xs text-gray-400">{s.vendor?.code}</p></td><td className="p-3 font-mono text-xs">{s.user?.username}</td><td className="p-3 text-center"><span className={`badge ${s.user?.status === 'ACTIVE' ? 'badge-green' : 'badge-gray'}`}>{s.user?.status}</span></td></tr>)}
          {supp.length === 0 && <tr><td className="p-6 text-center text-gray-400">Belum ada</td></tr>}</tbody></table></div>
      </div>

      {modal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b"><h3 className="font-bold flex items-center gap-2"><Globe size={18} className="text-primary-600" /> Akun Portal</h3><button onClick={() => setModal(false)}><X size={18} /></button></div>
            <div className="p-5 space-y-3">
              <div><label className="form-label">Jenis</label><select className="form-select" value={f.kind} onChange={e => setF({ ...f, kind: e.target.value, partnerId: '' })}><option value="CUSTOMER">Pelanggan</option><option value="SUPPLIER">Supplier</option></select></div>
              <div><label className="form-label">{f.kind === 'CUSTOMER' ? 'Pelanggan' : 'Supplier'} *</label><select className="form-select" value={f.partnerId} onChange={e => setF({ ...f, partnerId: e.target.value })}><option value="">— pilih —</option>{partners.map((p: any) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}</select></div>
              <div><label className="form-label">Username *</label><input className="form-input" value={f.username} onChange={e => setF({ ...f, username: e.target.value })} /></div>
              <div><label className="form-label">Password (default: portal123)</label><input className="form-input" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} /></div>
              <div className="flex justify-end gap-3 pt-2 border-t"><button className="btn btn-secondary" onClick={() => setModal(false)}>Batal</button><button className="btn-primary" disabled={createMut.isPending || !f.partnerId || !f.username} onClick={() => createMut.mutate()}>Buat Akun</button></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
