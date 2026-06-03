import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { maintenanceApi, logisticsApi } from '../../api/client';
import { Wrench, Plus, X, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { useCurrencyStore } from '../../store/currencyStore';
import Can from '../../components/ui/Can';

const statusCfg: Record<string, { badge: string; label: string }> = {
  SCHEDULED: { badge: 'badge-blue', label: 'Terjadwal' }, IN_PROGRESS: { badge: 'badge-yellow', label: 'Proses' },
  COMPLETED: { badge: 'badge-green', label: 'Selesai' }, CANCELLED: { badge: 'badge-gray', label: 'Batal' },
};

export default function MaintenancePage() {
  const [modal, setModal] = useState(false);
  const [done, setDone] = useState<any>(null);
  const [f, setF] = useState({ vehicleId: '', type: 'PREVENTIVE', scheduledDate: '', description: '', estimatedCost: '' });
  const [actualCost, setActualCost] = useState('');
  const qc = useQueryClient();
  const { format: fmt } = useCurrencyStore();

  const { data } = useQuery({ queryKey: ['maintenance'], queryFn: () => maintenanceApi.list() });
  const vehicles = useQuery({ queryKey: ['vehicles'], queryFn: () => logisticsApi.getVehicles(), enabled: modal });
  const rows = data?.data?.data || [];
  const vList = vehicles.data?.data?.data || vehicles.data?.data || [];
  const inv = () => qc.invalidateQueries({ queryKey: ['maintenance'] });

  const createMut = useMutation({ mutationFn: () => maintenanceApi.create({ ...f, estimatedCost: f.estimatedCost ? Number(f.estimatedCost) : undefined }), onSuccess: () => { toast.success('Jadwal dibuat'); inv(); setModal(false); setF({ vehicleId: '', type: 'PREVENTIVE', scheduledDate: '', description: '', estimatedCost: '' }); } });
  const doneMut = useMutation({ mutationFn: () => maintenanceApi.complete(done.id, { actualCost: Number(actualCost) || 0 }), onSuccess: () => { toast.success('Pemeliharaan selesai'); inv(); setDone(null); setActualCost(''); } });

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Pemeliharaan Armada</h1><p className="text-sm text-gray-500">Jadwal & riwayat servis kendaraan/aset</p></div>
        <Can module="logistics" action="create"><button className="btn-primary" onClick={() => setModal(true)}><Plus size={16} /> Jadwal Servis</button></Can>
      </div>
      <div className="card p-0"><table className="w-full text-sm"><thead className="bg-gray-50 text-gray-500 text-xs"><tr><th className="text-left p-3">Kendaraan</th><th className="text-left p-3">Tipe</th><th className="text-left p-3">Deskripsi</th><th className="text-left p-3">Jadwal</th><th className="text-right p-3">Biaya</th><th className="text-center p-3">Status</th><th className="w-28 p-3"></th></tr></thead>
        <tbody>{rows.map((m: any) => <tr key={m.id} className="border-t">
          <td className="p-3 font-medium">{m.vehicle?.plateNumber || '(aset)'}</td><td className="p-3"><span className="badge badge-gray">{m.type}</span></td><td className="p-3">{m.description}</td>
          <td className="p-3 text-gray-500">{format(new Date(m.scheduledDate), 'dd MMM yyyy', { locale: idLocale })}</td>
          <td className="p-3 text-right">{fmt(m.actualCost ?? m.estimatedCost ?? 0)}</td>
          <td className="p-3 text-center"><span className={`badge ${statusCfg[m.status]?.badge}`}>{statusCfg[m.status]?.label}</span></td>
          <td className="p-3 text-right">{m.status !== 'COMPLETED' && m.status !== 'CANCELLED' && <button className="btn btn-sm btn-success flex items-center gap-1 ml-auto" onClick={() => setDone(m)}><CheckCircle size={12} /> Selesai</button>}</td>
        </tr>)}
        {rows.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-gray-400">Belum ada jadwal pemeliharaan</td></tr>}</tbody></table></div>

      {modal && <Shell title="Jadwal Servis" close={() => setModal(false)} onSave={() => createMut.mutate()} saving={createMut.isPending}>
        <div><label className="form-label">Kendaraan</label><select className="form-select" value={f.vehicleId} onChange={e => setF({ ...f, vehicleId: e.target.value })}><option value="">— pilih —</option>{vList.map((v: any) => <option key={v.id} value={v.id}>{v.plateNumber} ({v.type})</option>)}</select></div>
        <div className="grid grid-cols-2 gap-3"><div><label className="form-label">Tipe</label><select className="form-select" value={f.type} onChange={e => setF({ ...f, type: e.target.value })}>{['PREVENTIVE', 'CORRECTIVE', 'INSPECTION'].map(t => <option key={t} value={t}>{t}</option>)}</select></div><div><label className="form-label">Tanggal *</label><input type="date" className="form-input" value={f.scheduledDate} onChange={e => setF({ ...f, scheduledDate: e.target.value })} /></div></div>
        <div><label className="form-label">Deskripsi *</label><input className="form-input" value={f.description} onChange={e => setF({ ...f, description: e.target.value })} /></div>
        <div><label className="form-label">Estimasi Biaya</label><input type="number" className="form-input" value={f.estimatedCost} onChange={e => setF({ ...f, estimatedCost: e.target.value })} /></div>
      </Shell>}
      {done && <Shell title="Selesaikan Servis" close={() => setDone(null)} onSave={() => doneMut.mutate()} saving={doneMut.isPending}>
        <div><label className="form-label">Biaya Aktual</label><input type="number" className="form-input" value={actualCost} onChange={e => setActualCost(e.target.value)} /></div>
      </Shell>}
    </div>
  );
}
function Shell({ title, close, children, onSave, saving }: any) {
  return <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"><div className="bg-white rounded-2xl shadow-xl w-full max-w-md"><div className="flex items-center justify-between p-5 border-b"><h3 className="font-bold flex items-center gap-2"><Wrench size={18} className="text-primary-600" />{title}</h3><button onClick={close}><X size={18} /></button></div><div className="p-5 space-y-3">{children}<div className="flex justify-end gap-3 pt-2 border-t"><button className="btn btn-secondary" onClick={close}>Batal</button><button className="btn-primary" disabled={saving} onClick={onSave}>{saving ? '...' : 'Simpan'}</button></div></div></div></div>;
}
