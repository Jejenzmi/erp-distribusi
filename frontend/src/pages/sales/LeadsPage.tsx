import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { crmApi } from '../../api/client';
import { UserPlus, X, ArrowRight } from 'lucide-react';
import Can from '../../components/ui/Can';
import toast from 'react-hot-toast';
import { useCurrencyStore } from '../../store/currencyStore';

const STAGES = ['NEW', 'CONTACTED', 'QUALIFIED', 'WON', 'LOST'];
const stageColor: Record<string, string> = { NEW: 'badge-gray', CONTACTED: 'badge-blue', QUALIFIED: 'badge-yellow', WON: 'badge-green', LOST: 'badge-red' };

export default function LeadsPage() {
  const [modal, setModal] = useState(false);
  const [f, setF] = useState({ name: '', companyName: '', contactPerson: '', phone: '', email: '', source: '', estimatedValue: '' });
  const qc = useQueryClient();
  const { format: fmt } = useCurrencyStore();

  const { data } = useQuery({ queryKey: ['leads'], queryFn: () => crmApi.getLeads() });
  const leads = data?.data?.data || [];
  const invalidate = () => qc.invalidateQueries({ queryKey: ['leads'] });

  const createMut = useMutation({ mutationFn: () => crmApi.createLead({ ...f, estimatedValue: f.estimatedValue ? Number(f.estimatedValue) : undefined }), onSuccess: () => { toast.success('Lead dibuat'); invalidate(); setModal(false); setF({ name: '', companyName: '', contactPerson: '', phone: '', email: '', source: '', estimatedValue: '' }); } });
  const stageMut = useMutation({ mutationFn: ({ id, status }: any) => crmApi.updateLead(id, { status }), onSuccess: () => { toast.success('Status diperbarui'); invalidate(); } });
  const convMut = useMutation({ mutationFn: (id: string) => crmApi.convertLead(id), onSuccess: (r: any) => { toast.success(r.data?.message || 'Dikonversi'); invalidate(); } });

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">CRM — Leads</h1><p className="text-sm text-gray-500">Pipeline prospek hingga konversi jadi pelanggan</p></div>
        <Can module="sales" action="create"><button className="btn-primary" onClick={() => setModal(true)}><UserPlus size={16} /> Lead Baru</button></Can>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
        {STAGES.map(st => {
          const items = leads.filter((l: any) => l.status === st);
          return (
            <div key={st} className="bg-gray-50 rounded-xl p-2 min-h-[200px]">
              <div className="flex items-center justify-between px-2 py-1"><span className={`badge ${stageColor[st]}`}>{st}</span><span className="text-xs text-gray-400">{items.length}</span></div>
              <div className="space-y-2 mt-2">
                {items.map((l: any) => (
                  <div key={l.id} className="bg-white rounded-lg p-2.5 shadow-sm border">
                    <p className="font-medium text-sm">{l.companyName || l.name}</p>
                    <p className="text-xs text-gray-400">{l.contactPerson || l.phone || '-'}</p>
                    {l.estimatedValue != null && <p className="text-xs text-green-600 mt-0.5">{fmt(l.estimatedValue)}</p>}
                    <div className="flex gap-1 mt-2">
                      {st !== 'WON' && st !== 'LOST' && (
                        <select className="text-[11px] border rounded px-1 py-0.5 flex-1" value={l.status} onChange={e => stageMut.mutate({ id: l.id, status: e.target.value })}>
                          {STAGES.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                      )}
                      {st === 'QUALIFIED' && !l.customerId && <button className="text-[11px] text-primary-600 flex items-center gap-0.5" onClick={() => convMut.mutate(l.id)}>Konversi <ArrowRight size={10} /></button>}
                      {l.customerId && <span className="text-[11px] text-green-600">✓ Pelanggan</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {modal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg">
            <div className="flex items-center justify-between p-5 border-b"><h3 className="font-bold">Lead Baru</h3><button onClick={() => setModal(false)}><X size={18} /></button></div>
            <div className="p-5 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div><label className="form-label">Nama Kontak *</label><input className="form-input" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></div>
                <div><label className="form-label">Perusahaan</label><input className="form-input" value={f.companyName} onChange={e => setF({ ...f, companyName: e.target.value })} /></div>
                <div><label className="form-label">PIC</label><input className="form-input" value={f.contactPerson} onChange={e => setF({ ...f, contactPerson: e.target.value })} /></div>
                <div><label className="form-label">Telepon</label><input className="form-input" value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /></div>
                <div><label className="form-label">Email</label><input className="form-input" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></div>
                <div><label className="form-label">Sumber</label><input className="form-input" placeholder="Pameran, referensi..." value={f.source} onChange={e => setF({ ...f, source: e.target.value })} /></div>
                <div className="col-span-2"><label className="form-label">Estimasi Nilai (Rp)</label><input type="number" className="form-input" value={f.estimatedValue} onChange={e => setF({ ...f, estimatedValue: e.target.value })} /></div>
              </div>
              <div className="flex justify-end gap-3 pt-2 border-t"><button className="btn btn-secondary" onClick={() => setModal(false)}>Batal</button><button className="btn-primary" disabled={createMut.isPending || !f.name} onClick={() => createMut.mutate()}>Simpan</button></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
