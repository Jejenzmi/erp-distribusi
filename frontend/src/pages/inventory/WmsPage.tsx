import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { wmsApi, masterApi } from '../../api/client';
import { Boxes, MapPin, CheckCircle2, XCircle, Plus } from 'lucide-react';
import Can from '../../components/ui/Can';
import toast from 'react-hot-toast';

type Tab = 'locations' | 'putaway' | 'qc';

export default function WmsPage() {
  const [tab, setTab] = useState<Tab>('putaway');
  const [warehouseId, setWarehouseId] = useState('');
  const qc = useQueryClient();

  const { data: whData } = useQuery({ queryKey: ['warehouses'], queryFn: () => masterApi.getWarehouses() });
  const warehouses = whData?.data?.data || whData?.data || [];
  const wh = warehouseId || warehouses[0]?.id;

  const locations = useQuery({ queryKey: ['wms-loc', wh], queryFn: () => wmsApi.getLocations({ warehouseId: wh }), enabled: !!wh });
  const putaway = useQuery({ queryKey: ['wms-putaway', wh], queryFn: () => wmsApi.getPutaway({ warehouseId: wh }), enabled: !!wh && tab === 'putaway' });
  const qcList = useQuery({ queryKey: ['wms-qc'], queryFn: () => wmsApi.getQc(), enabled: tab === 'qc' });

  const zones = locations.data?.data?.data || [];
  const bins = zones.flatMap((z: any) => z.Rack.flatMap((r: any) => r.Bin.map((b: any) => ({ id: b.id, label: `${z.code}-${r.code}-${b.code}` }))));
  const putawayRows = putaway.data?.data?.data || [];
  const qcRows = qcList.data?.data?.data || [];

  const assignMut = useMutation({ mutationFn: (d: any) => wmsApi.assignBin(d), onSuccess: () => { toast.success('Stok ditempatkan'); qc.invalidateQueries({ queryKey: ['wms-putaway'] }); qc.invalidateQueries({ queryKey: ['wms-loc'] }); } });
  const qcMut = useMutation({ mutationFn: ({ id, status }: any) => wmsApi.setQc(id, { status }), onSuccess: (r: any) => { toast.success(r.data?.message || 'QC diproses'); qc.invalidateQueries({ queryKey: ['wms-qc'] }); } });

  const [binSel, setBinSel] = useState<Record<string, string>>({});
  const [loc, setLoc] = useState({ kind: 'zone', code: '', name: '', parent: '' });
  const racks = zones.flatMap((z: any) => z.Rack.map((r: any) => ({ id: r.id, label: `${z.code}-${r.code}` })));
  const locMut = useMutation({
    mutationFn: () => loc.kind === 'zone' ? wmsApi.createZone({ warehouseId: wh, code: loc.code, name: loc.name })
      : loc.kind === 'rack' ? wmsApi.createRack({ zoneId: loc.parent, code: loc.code, name: loc.name })
      : wmsApi.createBin({ rackId: loc.parent, code: loc.code }),
    onSuccess: () => { toast.success('Lokasi dibuat'); qc.invalidateQueries({ queryKey: ['wms-loc'] }); setLoc({ kind: loc.kind, code: '', name: '', parent: '' }); },
  });

  const TABS: { k: Tab; label: string; icon: any }[] = [
    { k: 'putaway', label: 'Putaway', icon: MapPin },
    { k: 'qc', label: 'QC Penerimaan', icon: CheckCircle2 },
    { k: 'locations', label: 'Lokasi (Zona/Rak/Bin)', icon: Boxes },
  ];

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Manajemen Gudang (WMS)</h1><p className="text-sm text-gray-500">Lokasi bin, putaway, picking & QC penerimaan</p></div>
        <select className="form-select w-56" value={wh} onChange={e => setWarehouseId(e.target.value)}>{warehouses.map((w: any) => <option key={w.id} value={w.id}>{w.code} — {w.name}</option>)}</select>
      </div>

      <div className="flex gap-2 mb-4 border-b">
        {TABS.map(t => <button key={t.k} onClick={() => setTab(t.k)} className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px ${tab === t.k ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500'}`}><t.icon size={15} /> {t.label}</button>)}
      </div>

      {tab === 'putaway' && (
        <div className="card p-0"><table className="w-full text-sm"><thead className="bg-gray-50 text-gray-500 text-xs"><tr><th className="text-left p-3">Produk</th><th className="text-right p-3">Qty</th><th className="text-left p-3 w-64">Tempatkan ke Bin</th><th className="w-28 p-3"></th></tr></thead>
          <tbody>{putawayRows.map((s: any) => (
            <tr key={s.id} className="border-t">
              <td className="p-3"><p className="font-medium">{s.product?.name}</p><p className="text-xs text-gray-400 font-mono">{s.product?.code}</p></td>
              <td className="p-3 text-right font-semibold">{s.quantity}</td>
              <td className="p-3"><select className="form-select" value={binSel[s.id] || ''} onChange={e => setBinSel(b => ({ ...b, [s.id]: e.target.value }))}><option value="">— pilih bin —</option>{bins.map((b: any) => <option key={b.id} value={b.id}>{b.label}</option>)}</select></td>
              <td className="p-3"><Can module="inventory" action="edit"><button className="btn btn-sm btn-primary" disabled={!binSel[s.id] || assignMut.isPending} onClick={() => assignMut.mutate({ stockId: s.id, binId: binSel[s.id] })}>Tempatkan</button></Can></td>
            </tr>))}
            {putawayRows.length === 0 && <tr><td colSpan={4} className="p-8 text-center text-gray-400">Semua stok sudah punya lokasi 👍 {bins.length === 0 && '(buat bin dulu di tab Lokasi)'}</td></tr>}
          </tbody></table></div>
      )}

      {tab === 'qc' && (
        <div className="card p-0"><table className="w-full text-sm"><thead className="bg-gray-50 text-gray-500 text-xs"><tr><th className="text-left p-3">GR</th><th className="text-left p-3">Produk</th><th className="text-right p-3">Qty</th><th className="w-44 p-3 text-center">Keputusan QC</th></tr></thead>
          <tbody>{qcRows.map((it: any) => (
            <tr key={it.id} className="border-t">
              <td className="p-3 font-mono text-primary-600">{it.goodsReceipt?.grNo}</td>
              <td className="p-3"><p className="font-medium">{it.product?.name}</p><p className="text-xs text-gray-400 font-mono">{it.product?.code}</p></td>
              <td className="p-3 text-right">{it.quantity}</td>
              <td className="p-3"><Can module="inventory" action="edit"><div className="flex gap-2 justify-center">
                <button className="btn btn-sm btn-success flex items-center gap-1" disabled={qcMut.isPending} onClick={() => qcMut.mutate({ id: it.id, status: 'PASSED' })}><CheckCircle2 size={13} /> Lulus</button>
                <button className="btn btn-sm flex items-center gap-1 bg-red-500 text-white hover:bg-red-600" disabled={qcMut.isPending} onClick={() => qcMut.mutate({ id: it.id, status: 'FAILED' })}><XCircle size={13} /> Tolak</button>
              </div></Can></td>
            </tr>))}
            {qcRows.length === 0 && <tr><td colSpan={4} className="p-8 text-center text-gray-400">Tidak ada item menunggu QC</td></tr>}
          </tbody></table></div>
      )}

      {tab === 'locations' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="card">
            <h3 className="font-semibold text-sm mb-3">Tambah Lokasi</h3>
            <div className="space-y-3">
              <select className="form-select" value={loc.kind} onChange={e => setLoc({ ...loc, kind: e.target.value, parent: '' })}><option value="zone">Zona</option><option value="rack">Rak</option><option value="bin">Bin</option></select>
              {loc.kind === 'rack' && <select className="form-select" value={loc.parent} onChange={e => setLoc({ ...loc, parent: e.target.value })}><option value="">— pilih zona —</option>{zones.map((z: any) => <option key={z.id} value={z.id}>{z.code}</option>)}</select>}
              {loc.kind === 'bin' && <select className="form-select" value={loc.parent} onChange={e => setLoc({ ...loc, parent: e.target.value })}><option value="">— pilih rak —</option>{racks.map((r: any) => <option key={r.id} value={r.id}>{r.label}</option>)}</select>}
              <input className="form-input" placeholder="Kode" value={loc.code} onChange={e => setLoc({ ...loc, code: e.target.value })} />
              {loc.kind !== 'bin' && <input className="form-input" placeholder="Nama" value={loc.name} onChange={e => setLoc({ ...loc, name: e.target.value })} />}
              <Can module="inventory" action="create"><button className="btn btn-primary w-full flex items-center justify-center gap-1" disabled={locMut.isPending || !loc.code || (loc.kind !== 'zone' && !loc.parent)} onClick={() => locMut.mutate()}><Plus size={14} /> Tambah</button></Can>
            </div>
          </div>
          <div className="card lg:col-span-2">
            <h3 className="font-semibold text-sm mb-3">Struktur Lokasi</h3>
            {zones.length === 0 ? <p className="text-gray-400 text-sm">Belum ada zona</p> : zones.map((z: any) => (
              <div key={z.id} className="mb-3">
                <p className="font-semibold text-sm">📦 {z.code} — {z.name}</p>
                {z.Rack.map((r: any) => (
                  <div key={r.id} className="ml-4 mt-1">
                    <p className="text-sm text-gray-600">🗄️ {r.code} {r.name && `(${r.name})`}</p>
                    <div className="ml-4 flex flex-wrap gap-1 mt-1">{r.Bin.map((b: any) => <span key={b.id} className="badge badge-gray">{b.code} · {b._count?.Stock || 0} item</span>)}</div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
