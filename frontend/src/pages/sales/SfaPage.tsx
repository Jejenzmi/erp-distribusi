import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { sfaApi, salesApi } from '../../api/client';
import { Users, Plus, X, Target, MapPin } from 'lucide-react';
import Can from '../../components/ui/Can';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { useCurrencyStore } from '../../store/currencyStore';

type Tab = 'performance' | 'salesmen' | 'visits';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export default function SfaPage() {
  const now = new Date();
  const [tab, setTab] = useState<Tab>('performance');
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [modal, setModal] = useState<'salesman' | 'visit' | 'target' | null>(null);
  const qc = useQueryClient();
  const { format: fmt } = useCurrencyStore();

  const perf = useQuery({ queryKey: ['sfa-perf', year, month], queryFn: () => sfaApi.getPerformance({ year, month }) });
  const salesmen = useQuery({ queryKey: ['salesmen'], queryFn: () => sfaApi.getSalesmen() });
  const visits = useQuery({ queryKey: ['visits'], queryFn: () => sfaApi.getVisits(), enabled: tab === 'visits' });
  const customers = useQuery({ queryKey: ['customers-all'], queryFn: () => salesApi.getCustomers({ limit: 500 }), enabled: modal === 'visit' });

  const rows = perf.data?.data?.data?.rows || [];
  const smList = salesmen.data?.data?.data || [];
  const visitList = visits.data?.data?.data || [];
  const custList = customers.data?.data?.data || [];

  // forms
  const [sm, setSm] = useState({ code: '', name: '', phone: '', area: '', commissionPct: '' });
  const [tg, setTg] = useState({ salesmanId: '', targetAmount: '' });
  const [vs, setVs] = useState({ salesmanId: '', customerId: '', purpose: '', result: '', notes: '' });

  const smMut = useMutation({ mutationFn: () => sfaApi.createSalesman({ ...sm, commissionPct: Number(sm.commissionPct) || 0 }), onSuccess: () => { toast.success('Salesman dibuat'); qc.invalidateQueries({ queryKey: ['salesmen'] }); qc.invalidateQueries({ queryKey: ['sfa-perf'] }); setModal(null); setSm({ code: '', name: '', phone: '', area: '', commissionPct: '' }); } });
  const tgMut = useMutation({ mutationFn: () => sfaApi.upsertTarget({ ...tg, year, month, targetAmount: Number(tg.targetAmount) }), onSuccess: () => { toast.success('Target disimpan'); qc.invalidateQueries({ queryKey: ['sfa-perf'] }); setModal(null); setTg({ salesmanId: '', targetAmount: '' }); } });
  const vsMut = useMutation({ mutationFn: () => sfaApi.createVisit(vs), onSuccess: () => { toast.success('Kunjungan dicatat'); qc.invalidateQueries({ queryKey: ['visits'] }); setModal(null); setVs({ salesmanId: '', customerId: '', purpose: '', result: '', notes: '' }); } });

  const TABS: { k: Tab; label: string; icon: any }[] = [
    { k: 'performance', label: 'Target & Pencapaian', icon: Target },
    { k: 'salesmen', label: 'Salesman', icon: Users },
    { k: 'visits', label: 'Kunjungan', icon: MapPin },
  ];

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">SFA / Salesman</h1><p className="text-sm text-gray-500">Tenaga penjual, target, komisi & kunjungan</p></div>
        <div className="flex gap-2">
          {tab === 'salesmen' && <Can module="sales" action="create"><button className="btn-primary" onClick={() => setModal('salesman')}><Plus size={16} /> Salesman</button></Can>}
          {tab === 'performance' && <Can module="sales" action="edit"><button className="btn-primary" onClick={() => setModal('target')}><Target size={16} /> Set Target</button></Can>}
          {tab === 'visits' && <Can module="sales" action="create"><button className="btn-primary" onClick={() => setModal('visit')}><Plus size={16} /> Kunjungan</button></Can>}
        </div>
      </div>

      <div className="flex gap-2 mb-4 border-b">
        {TABS.map(t => <button key={t.k} onClick={() => setTab(t.k)} className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px ${tab === t.k ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500'}`}><t.icon size={15} /> {t.label}</button>)}
      </div>

      {(tab === 'performance') && (
        <>
          <div className="card mb-4 flex items-end gap-3">
            <div><label className="form-label">Bulan</label><select className="form-select w-32" value={month} onChange={e => setMonth(Number(e.target.value))}>{MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}</select></div>
            <div><label className="form-label">Tahun</label><input type="number" className="form-input w-28" value={year} onChange={e => setYear(Number(e.target.value))} /></div>
          </div>
          <div className="card p-0">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500 text-xs"><tr><th className="text-left p-3">Salesman</th><th className="text-left p-3">Area</th><th className="text-right p-3">Target</th><th className="text-right p-3">Pencapaian</th><th className="text-left p-3 w-40">%</th><th className="text-right p-3">Komisi</th></tr></thead>
              <tbody>{rows.map((r: any) => (
                <tr key={r.salesman.id} className="border-t">
                  <td className="p-3"><p className="font-medium">{r.salesman.name}</p><p className="text-xs text-gray-400 font-mono">{r.salesman.code} · {r.customers} plg</p></td>
                  <td className="p-3 text-gray-500">{r.salesman.area || '-'}</td>
                  <td className="p-3 text-right">{fmt(r.target)}</td>
                  <td className="p-3 text-right font-semibold">{fmt(r.achieved)}</td>
                  <td className="p-3"><div className="flex items-center gap-2"><div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden"><div className={`h-full ${r.achievementPct >= 100 ? 'bg-green-500' : r.achievementPct >= 60 ? 'bg-yellow-500' : 'bg-red-400'}`} style={{ width: `${Math.min(r.achievementPct, 100)}%` }} /></div><span className="text-xs w-10 text-right">{r.achievementPct.toFixed(0)}%</span></div></td>
                  <td className="p-3 text-right text-indigo-600 font-medium">{fmt(r.commission)} <span className="text-[10px] text-gray-400">({r.salesman.commissionPct}%)</span></td>
                </tr>))}
                {rows.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-gray-400">Belum ada salesman</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'salesmen' && (
        <div className="card p-0"><table className="w-full text-sm"><thead className="bg-gray-50 text-gray-500 text-xs"><tr><th className="text-left p-3">Kode</th><th className="text-left p-3">Nama</th><th className="text-left p-3">Area</th><th className="text-left p-3">Telepon</th><th className="text-right p-3">Komisi</th><th className="text-center p-3">Status</th></tr></thead>
          <tbody>{smList.map((s: any) => <tr key={s.id} className="border-t"><td className="p-3 font-mono text-primary-600">{s.code}</td><td className="p-3 font-medium">{s.name}</td><td className="p-3">{s.area || '-'}</td><td className="p-3 text-gray-500">{s.phone || '-'}</td><td className="p-3 text-right">{s.commissionPct}%</td><td className="p-3 text-center"><span className={`badge ${s.isActive ? 'badge-green' : 'badge-gray'}`}>{s.isActive ? 'Aktif' : 'Nonaktif'}</span></td></tr>)}
          {smList.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-gray-400">Belum ada salesman</td></tr>}</tbody></table></div>
      )}

      {tab === 'visits' && (
        <div className="card p-0"><table className="w-full text-sm"><thead className="bg-gray-50 text-gray-500 text-xs"><tr><th className="text-left p-3">Tanggal</th><th className="text-left p-3">Salesman</th><th className="text-left p-3">Pelanggan</th><th className="text-left p-3">Tujuan</th><th className="text-left p-3">Hasil</th></tr></thead>
          <tbody>{visitList.map((v: any) => <tr key={v.id} className="border-t"><td className="p-3">{format(new Date(v.visitDate), 'dd MMM yyyy')}</td><td className="p-3">{v.salesman?.name}</td><td className="p-3">{v.customerName || '-'}</td><td className="p-3">{v.purpose || '-'}</td><td className="p-3 text-gray-500">{v.result || '-'}</td></tr>)}
          {visitList.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-gray-400">Belum ada kunjungan</td></tr>}</tbody></table></div>
      )}

      {/* Modals */}
      {modal === 'salesman' && (
        <Modal title="Tambah Salesman" close={() => setModal(null)} onSave={() => smMut.mutate()} saving={smMut.isPending}>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="form-label">Kode *</label><input className="form-input" value={sm.code} onChange={e => setSm({ ...sm, code: e.target.value })} /></div>
            <div><label className="form-label">Nama *</label><input className="form-input" value={sm.name} onChange={e => setSm({ ...sm, name: e.target.value })} /></div>
            <div><label className="form-label">Telepon</label><input className="form-input" value={sm.phone} onChange={e => setSm({ ...sm, phone: e.target.value })} /></div>
            <div><label className="form-label">Area</label><input className="form-input" value={sm.area} onChange={e => setSm({ ...sm, area: e.target.value })} /></div>
            <div><label className="form-label">Komisi (%)</label><input type="number" className="form-input" value={sm.commissionPct} onChange={e => setSm({ ...sm, commissionPct: e.target.value })} /></div>
          </div>
        </Modal>
      )}
      {modal === 'target' && (
        <Modal title={`Set Target ${MONTHS[month - 1]} ${year}`} close={() => setModal(null)} onSave={() => tgMut.mutate()} saving={tgMut.isPending}>
          <div><label className="form-label">Salesman *</label><select className="form-select" value={tg.salesmanId} onChange={e => setTg({ ...tg, salesmanId: e.target.value })}><option value="">— pilih —</option>{smList.map((s: any) => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}</select></div>
          <div><label className="form-label">Target (Rp) *</label><input type="number" className="form-input" value={tg.targetAmount} onChange={e => setTg({ ...tg, targetAmount: e.target.value })} /></div>
        </Modal>
      )}
      {modal === 'visit' && (
        <Modal title="Catat Kunjungan" close={() => setModal(null)} onSave={() => vsMut.mutate()} saving={vsMut.isPending}>
          <div><label className="form-label">Salesman *</label><select className="form-select" value={vs.salesmanId} onChange={e => setVs({ ...vs, salesmanId: e.target.value })}><option value="">— pilih —</option>{smList.map((s: any) => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}</select></div>
          <div><label className="form-label">Pelanggan</label><select className="form-select" value={vs.customerId} onChange={e => setVs({ ...vs, customerId: e.target.value })}><option value="">— umum —</option>{custList.map((c: any) => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}</select></div>
          <div className="grid grid-cols-2 gap-3"><div><label className="form-label">Tujuan</label><input className="form-input" value={vs.purpose} onChange={e => setVs({ ...vs, purpose: e.target.value })} /></div><div><label className="form-label">Hasil</label><input className="form-input" value={vs.result} onChange={e => setVs({ ...vs, result: e.target.value })} /></div></div>
          <div><label className="form-label">Catatan</label><input className="form-input" value={vs.notes} onChange={e => setVs({ ...vs, notes: e.target.value })} /></div>
        </Modal>
      )}
    </div>
  );
}

function Modal({ title, close, children, onSave, saving }: any) {
  return <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg">
      <div className="flex items-center justify-between p-5 border-b"><h3 className="font-bold">{title}</h3><button onClick={close}><X size={18} /></button></div>
      <div className="p-5 space-y-3">{children}
        <div className="flex justify-end gap-3 pt-2 border-t"><button className="btn btn-secondary" onClick={close}>Batal</button><button className="btn-primary" disabled={saving} onClick={onSave}>{saving ? 'Menyimpan...' : 'Simpan'}</button></div>
      </div></div></div>;
}
