import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { pricingApi, productApi, masterApi, salesApi } from '../../api/client';
import { Tag, Plus, X, Trash2, Percent, FileSignature, Grid3x3 } from 'lucide-react';
import Can from '../../components/ui/Can';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

type Tab = 'matrices' | 'contracts' | 'promotions';

export default function PricingPage() {
  const [tab, setTab] = useState<Tab>('matrices');
  const [modal, setModal] = useState<Tab | null>(null);
  const qc = useQueryClient();

  const matrices = useQuery({ queryKey: ['pricing-matrices'], queryFn: () => pricingApi.getMatrices() });
  const contracts = useQuery({ queryKey: ['pricing-contracts'], queryFn: () => pricingApi.getContracts() });
  const promotions = useQuery({ queryKey: ['pricing-promotions'], queryFn: () => pricingApi.getPromotions() });
  const products = useQuery({ queryKey: ['products-all'], queryFn: () => productApi.list({ limit: 500 }), enabled: !!modal });
  const uoms = useQuery({ queryKey: ['uoms'], queryFn: () => masterApi.getUoMs(), enabled: !!modal });
  const customers = useQuery({ queryKey: ['customers-all'], queryFn: () => salesApi.getCustomers({ limit: 500 }), enabled: !!modal });

  const prodList = products.data?.data?.data || [];
  const uomList = uoms.data?.data?.data || uoms.data?.data || [];
  const custList = customers.data?.data?.data || [];

  const invalidate = (k: string) => qc.invalidateQueries({ queryKey: [k] });

  const TABS: { key: Tab; label: string; icon: any }[] = [
    { key: 'matrices', label: 'Matriks Harga', icon: Grid3x3 },
    { key: 'contracts', label: 'Kontrak Harga', icon: FileSignature },
    { key: 'promotions', label: 'Promosi', icon: Percent },
  ];

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Harga & Promosi</h1><p className="text-sm text-gray-500">Harga per tier/kontrak pelanggan & promo — dipakai otomatis saat buat SO</p></div>
        <Can module="sales" action="create"><button className="btn-primary" onClick={() => setModal(tab)}><Plus size={16} /> Tambah {TABS.find(t => t.key === tab)?.label}</button></Can>
      </div>

      <div className="flex gap-2 mb-4 border-b">
        {TABS.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition ${tab === t.key ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500'}`}>
            <t.icon size={15} /> {t.label}
          </button>
        ))}
      </div>

      {tab === 'matrices' && <MatrixList rows={matrices.data?.data?.data || []} />}
      {tab === 'contracts' && <ContractList rows={contracts.data?.data?.data || []} />}
      {tab === 'promotions' && <PromoList rows={promotions.data?.data?.data || []} />}

      {modal === 'matrices' && <MatrixModal close={() => setModal(null)} products={prodList} uoms={uomList} onSaved={() => invalidate('pricing-matrices')} />}
      {modal === 'contracts' && <ContractModal close={() => setModal(null)} products={prodList} uoms={uomList} customers={custList} onSaved={() => invalidate('pricing-contracts')} />}
      {modal === 'promotions' && <PromoModal close={() => setModal(null)} onSaved={() => invalidate('pricing-promotions')} />}
    </div>
  );
}

const fmt = (n: number) => 'Rp ' + (n || 0).toLocaleString('id-ID');
const dt = (d?: string) => d ? format(new Date(d), 'dd MMM yyyy') : '-';

function MatrixList({ rows }: { rows: any[] }) {
  return <div className="card p-0">{rows.length === 0 ? <Empty /> : (
    <table className="w-full text-sm"><thead className="bg-gray-50 text-gray-500 text-xs"><tr><th className="text-left p-3">Nama</th><th className="text-left p-3">Berlaku untuk</th><th className="text-left p-3">Periode</th><th className="text-right p-3">Item</th></tr></thead>
    <tbody>{rows.map(r => <tr key={r.id} className="border-t"><td className="p-3 font-medium">{r.name}</td><td className="p-3">{r.customerType ? <span className="badge badge-blue">{r.customerType}</span> : r.customerId ? 'Pelanggan tertentu' : <span className="text-gray-400">Umum</span>}</td><td className="p-3 text-gray-500">{dt(r.validFrom)} – {dt(r.validTo)}</td><td className="p-3 text-right"><span className="badge badge-gray">{r.PricingMatrixItem?.length || 0}</span></td></tr>)}</tbody></table>
  )}</div>;
}
function ContractList({ rows }: { rows: any[] }) {
  return <div className="card p-0">{rows.length === 0 ? <Empty /> : (
    <table className="w-full text-sm"><thead className="bg-gray-50 text-gray-500 text-xs"><tr><th className="text-left p-3">No. Kontrak</th><th className="text-left p-3">Pelanggan</th><th className="text-left p-3">Periode</th><th className="text-right p-3">Item</th></tr></thead>
    <tbody>{rows.map(r => <tr key={r.id} className="border-t"><td className="p-3 font-mono font-semibold text-primary-600">{r.contractNo}</td><td className="p-3 font-medium">{r.customer?.name}</td><td className="p-3 text-gray-500">{dt(r.validFrom)} – {dt(r.validTo)}</td><td className="p-3 text-right"><span className="badge badge-gray">{r.ContractPricingItem?.length || 0}</span></td></tr>)}</tbody></table>
  )}</div>;
}
function PromoList({ rows }: { rows: any[] }) {
  return <div className="card p-0">{rows.length === 0 ? <Empty /> : (
    <table className="w-full text-sm"><thead className="bg-gray-50 text-gray-500 text-xs"><tr><th className="text-left p-3">Kode</th><th className="text-left p-3">Nama</th><th className="text-left p-3">Tipe</th><th className="text-left p-3">Periode</th><th className="text-right p-3">Reward</th></tr></thead>
    <tbody>{rows.map(r => { const rw = r.PromotionReward?.[0]; return <tr key={r.id} className="border-t"><td className="p-3 font-mono font-semibold text-primary-600">{r.code}</td><td className="p-3 font-medium">{r.name}</td><td className="p-3"><span className="badge badge-purple">{r.type}</span></td><td className="p-3 text-gray-500">{dt(r.validFrom)} – {dt(r.validTo)}</td><td className="p-3 text-right">{rw?.discountPct ? `${rw.discountPct}%` : rw?.discountAmount ? fmt(rw.discountAmount) : '-'}</td></tr>; })}</tbody></table>
  )}</div>;
}
const Empty = () => <p className="p-8 text-center text-gray-400 text-sm">Belum ada data</p>;

// ---- Modals ----
function ItemRows({ items, setItems, products, uoms, priceKey, label }: any) {
  const set = (i: number, p: any) => setItems((prev: any[]) => prev.map((x, idx) => idx === i ? { ...x, ...p } : x));
  return (
    <div className="border rounded-xl overflow-hidden">
      <table className="w-full text-sm"><thead className="bg-gray-50 text-xs text-gray-500"><tr><th className="text-left p-2">Produk</th><th className="text-left p-2 w-24">Satuan</th><th className="text-right p-2 w-32">{label}</th><th className="w-8"></th></tr></thead>
      <tbody>{items.map((it: any, i: number) => (
        <tr key={i} className="border-t">
          <td className="p-2"><select className="form-select" value={it.productId} onChange={e => set(i, { productId: e.target.value })}><option value="">— pilih —</option>{products.map((p: any) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}</select></td>
          <td className="p-2"><select className="form-select" value={it.uomId} onChange={e => set(i, { uomId: e.target.value })}><option value="">—</option>{uoms.map((u: any) => <option key={u.id} value={u.id}>{u.code}</option>)}</select></td>
          <td className="p-2"><input type="number" className="form-input text-right" value={it[priceKey]} onChange={e => set(i, { [priceKey]: e.target.value })} /></td>
          <td className="p-2 text-center">{items.length > 1 && <button onClick={() => setItems((prev: any[]) => prev.filter((_, idx) => idx !== i))} className="text-red-500 p-1"><Trash2 size={14} /></button>}</td>
        </tr>))}</tbody></table>
    </div>
  );
}
function Shell({ title, icon: Icon, close, children, onSave, saving }: any) {
  return <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
      <div className="flex items-center justify-between p-5 border-b sticky top-0 bg-white"><h3 className="font-bold flex items-center gap-2"><Icon size={18} className="text-primary-600" /> {title}</h3><button onClick={close}><X size={18} /></button></div>
      <div className="p-5 space-y-4">{children}
        <div className="flex justify-end gap-3 pt-2 border-t"><button className="btn btn-secondary" onClick={close}>Batal</button><button className="btn-primary" disabled={saving} onClick={onSave}>{saving ? 'Menyimpan...' : 'Simpan'}</button></div>
      </div></div></div>;
}

function MatrixModal({ close, products, uoms, onSaved }: any) {
  const [h, setH] = useState({ name: '', customerType: '', validFrom: '', validTo: '' });
  const [items, setItems] = useState<any[]>([{ productId: '', uomId: '', price: '' }]);
  const m = useMutation({ mutationFn: () => pricingApi.createMatrix({ ...h, items: items.filter(i => i.productId && i.price).map(i => ({ ...i, price: Number(i.price), minQty: 1 })) }), onSuccess: () => { toast.success('Matriks harga dibuat'); onSaved(); close(); } });
  return <Shell title="Matriks Harga" icon={Grid3x3} close={close} onSave={() => m.mutate()} saving={m.isPending}>
    <div className="grid grid-cols-2 gap-3">
      <div><label className="form-label">Nama *</label><input className="form-input" value={h.name} onChange={e => setH({ ...h, name: e.target.value })} /></div>
      <div><label className="form-label">Tipe Pelanggan</label><select className="form-select" value={h.customerType} onChange={e => setH({ ...h, customerType: e.target.value })}><option value="">Umum</option>{['RETAIL', 'GROSIR', 'DISTRIBUTOR', 'KORPORAT'].map(t => <option key={t} value={t}>{t}</option>)}</select></div>
      <div><label className="form-label">Berlaku Dari</label><input type="date" className="form-input" value={h.validFrom} onChange={e => setH({ ...h, validFrom: e.target.value })} /></div>
      <div><label className="form-label">Sampai</label><input type="date" className="form-input" value={h.validTo} onChange={e => setH({ ...h, validTo: e.target.value })} /></div>
    </div>
    <ItemRows items={items} setItems={setItems} products={products} uoms={uoms} priceKey="price" label="Harga" />
    <button onClick={() => setItems([...items, { productId: '', uomId: '', price: '' }])} className="btn btn-secondary btn-sm flex items-center gap-1"><Plus size={14} /> Item</button>
  </Shell>;
}
function ContractModal({ close, products, uoms, customers, onSaved }: any) {
  const [h, setH] = useState({ customerId: '', validFrom: '', validTo: '' });
  const [items, setItems] = useState<any[]>([{ productId: '', uomId: '', contractPrice: '' }]);
  const m = useMutation({ mutationFn: () => pricingApi.createContract({ ...h, items: items.filter(i => i.productId && i.contractPrice).map(i => ({ ...i, contractPrice: Number(i.contractPrice) })) }), onSuccess: () => { toast.success('Kontrak harga dibuat'); onSaved(); close(); } });
  return <Shell title="Kontrak Harga" icon={FileSignature} close={close} onSave={() => m.mutate()} saving={m.isPending}>
    <div className="grid grid-cols-3 gap-3">
      <div className="col-span-3"><label className="form-label">Pelanggan *</label><select className="form-select" value={h.customerId} onChange={e => setH({ ...h, customerId: e.target.value })}><option value="">— pilih —</option>{customers.map((c: any) => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}</select></div>
      <div><label className="form-label">Dari</label><input type="date" className="form-input" value={h.validFrom} onChange={e => setH({ ...h, validFrom: e.target.value })} /></div>
      <div><label className="form-label">Sampai</label><input type="date" className="form-input" value={h.validTo} onChange={e => setH({ ...h, validTo: e.target.value })} /></div>
    </div>
    <ItemRows items={items} setItems={setItems} products={products} uoms={uoms} priceKey="contractPrice" label="Harga Kontrak" />
    <button onClick={() => setItems([...items, { productId: '', uomId: '', contractPrice: '' }])} className="btn btn-secondary btn-sm flex items-center gap-1"><Plus size={14} /> Item</button>
  </Shell>;
}
function PromoModal({ close, onSaved }: any) {
  const [f, setF] = useState({ code: '', name: '', type: 'DISCOUNT_PERCENTAGE', validFrom: '', validTo: '', minOrderAmount: '', discountPct: '', discountAmount: '' });
  const m = useMutation({ mutationFn: () => pricingApi.createPromotion({ ...f, minOrderAmount: f.minOrderAmount ? Number(f.minOrderAmount) : undefined, discountPct: f.discountPct ? Number(f.discountPct) : undefined, discountAmount: f.discountAmount ? Number(f.discountAmount) : undefined }), onSuccess: () => { toast.success('Promosi dibuat'); onSaved(); close(); } });
  return <Shell title="Promosi" icon={Percent} close={close} onSave={() => m.mutate()} saving={m.isPending}>
    <div className="grid grid-cols-2 gap-3">
      <div><label className="form-label">Kode *</label><input className="form-input" value={f.code} onChange={e => setF({ ...f, code: e.target.value })} /></div>
      <div><label className="form-label">Nama *</label><input className="form-input" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></div>
      <div><label className="form-label">Tipe</label><select className="form-select" value={f.type} onChange={e => setF({ ...f, type: e.target.value })}>{['DISCOUNT_PERCENTAGE', 'DISCOUNT_AMOUNT', 'BUY_X_GET_Y', 'BUNDLE_DISCOUNT', 'TIERED_DISCOUNT', 'FREE_PRODUCT'].map(t => <option key={t} value={t}>{t}</option>)}</select></div>
      <div><label className="form-label">Min. Order (Rp)</label><input type="number" className="form-input" value={f.minOrderAmount} onChange={e => setF({ ...f, minOrderAmount: e.target.value })} /></div>
      {f.type === 'DISCOUNT_PERCENTAGE' && <div><label className="form-label">Diskon (%)</label><input type="number" className="form-input" value={f.discountPct} onChange={e => setF({ ...f, discountPct: e.target.value })} /></div>}
      {f.type === 'DISCOUNT_AMOUNT' && <div><label className="form-label">Diskon (Rp)</label><input type="number" className="form-input" value={f.discountAmount} onChange={e => setF({ ...f, discountAmount: e.target.value })} /></div>}
      <div><label className="form-label">Dari</label><input type="date" className="form-input" value={f.validFrom} onChange={e => setF({ ...f, validFrom: e.target.value })} /></div>
      <div><label className="form-label">Sampai</label><input type="date" className="form-input" value={f.validTo} onChange={e => setF({ ...f, validTo: e.target.value })} /></div>
    </div>
    <p className="text-xs text-gray-400 bg-gray-50 p-3 rounded-lg">Promo % dan nominal otomatis diterapkan saat buat SO dengan kode promo. Tipe lain (BUY_X_GET_Y dll.) dikelola manual.</p>
  </Shell>;
}
