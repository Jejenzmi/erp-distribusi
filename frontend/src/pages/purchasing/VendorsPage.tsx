import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { purchasingApi } from '../../api/client';
import DataTable from '../../components/ui/DataTable';
import Can from '../../components/ui/Can';
import AddressPicker, { AddressValue } from '../../components/ui/AddressPicker';
import { Plus, Search, X, Building2, Eye, Star } from 'lucide-react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';

export default function VendorsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState<any>(null);
  const [addr, setAddr] = useState<AddressValue | null>(null);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['vendors', page, search],
    queryFn: () => purchasingApi.getVendors({ page, limit: 20, search }),
  });

  const vendors = data?.data?.data || [];
  const meta = data?.data?.meta;

  const { register, handleSubmit, reset } = useForm();
  const createMutation = useMutation({
    mutationFn: (d: any) => purchasingApi.createVendor(d),
    onSuccess: () => { toast.success('Vendor ditambahkan'); qc.invalidateQueries({ queryKey: ['vendors'] }); setShowForm(false); reset(); setAddr(null); },
  });

  const columns = [
    { key: 'code', header: 'Kode', render: (r: any) => <span className="font-mono font-semibold text-primary-600">{r.code}</span> },
    {
      key: 'name', header: 'Nama Vendor',
      render: (r: any) => (
        <div>
          <p className="font-medium">{r.name}</p>
          <p className="text-xs text-gray-400">{r.contactPerson}</p>
        </div>
      ),
    },
    { key: 'email', header: 'Kontak', render: (r: any) => <div><p className="text-sm">{r.email || '-'}</p><p className="text-xs text-gray-400">{r.phone || ''}</p></div> },
    { key: 'city', header: 'Kota', render: (r: any) => r.city || '-' },
    {
      key: 'rating', header: 'Rating',
      render: (r: any) => r.rating ? (
        <div className="flex items-center gap-1">
          <Star size={13} className="text-yellow-400 fill-yellow-400" />
          <span className="font-semibold text-sm">{r.rating?.toFixed(1)}</span>
        </div>
      ) : <span className="text-gray-300">-</span>,
    },
    { key: 'paymentTermDays', header: 'Termin', render: (r: any) => `${r.paymentTermDays} hari` },
    { key: 'pos', header: 'Total PO', render: (r: any) => <span className="badge badge-gray">{r._count?.purchaseOrders || 0}</span> },
    { key: 'isActive', header: 'Status', render: (r: any) => r.isActive ? <span className="badge badge-green">Aktif</span> : <span className="badge badge-gray">Non-Aktif</span> },
    { key: 'actions', header: '', render: (r: any) => <button onClick={() => setSelected(r)} className="p-1.5 rounded-lg hover:bg-primary-50 text-primary-600"><Eye size={14} /></button> },
  ];

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Manajemen Vendor</h1><p className="text-sm text-gray-500">{meta?.total || 0} vendor terdaftar</p></div>
        <Can module="purchasing" action="create"><button className="btn-primary" onClick={() => setShowForm(true)}><Plus size={16} /> Tambah Vendor</button></Can>
      </div>

      <div className="card mb-4">
        <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 w-80">
          <Search size={15} className="text-gray-400" />
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Cari kode atau nama vendor..." className="bg-transparent text-sm outline-none w-full" />
          {search && <button onClick={() => setSearch('')}><X size={13} className="text-gray-400" /></button>}
        </div>
      </div>

      <div className="card p-0">
        <DataTable columns={columns} data={vendors} loading={isLoading} meta={meta} onPageChange={setPage} emptyText="Belum ada vendor" />
      </div>

      {/* Detail Panel */}
      {selected && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/30" onClick={() => setSelected(null)} />
          <div className="w-full max-w-sm bg-white shadow-2xl overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b"><h3>Detail Vendor</h3><button onClick={() => setSelected(null)}><X size={18} /></button></div>
            <div className="p-5 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center"><Building2 size={22} className="text-blue-600" /></div>
                <div><p className="font-semibold">{selected.name}</p><p className="text-xs font-mono text-gray-400">{selected.code}</p></div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                {[
                  ['Kontak', selected.contactPerson || '-'],
                  ['Email', selected.email || '-'],
                  ['Telepon', selected.phone || '-'],
                  ['Alamat', selected.address || '-'],
                  ['Bank', selected.bankName || '-'],
                  ['No. Rekening', selected.bankAccount || '-'],
                  ['NPWP', selected.taxId || '-'],
                  ['Termin Bayar', `${selected.paymentTermDays} hari`],
                  ['Total PO', `${selected._count?.purchaseOrders || 0}`],
                  ['Rating', selected.rating ? `${selected.rating.toFixed(1)}/5` : '-'],
                ].map(([k, v]) => (
                  <div key={k} className="bg-gray-50 rounded-lg p-2.5">
                    <p className="text-xs text-gray-400">{k}</p>
                    <p className="font-medium text-gray-800 mt-0.5 text-sm truncate">{v}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b"><h3>Tambah Vendor</h3><button onClick={() => { setShowForm(false); reset(); }}><X size={18} /></button></div>
            <form onSubmit={handleSubmit(d => createMutation.mutate({ ...d, address: addr?.full || d.address, city: addr?.regencyName || d.city }))} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="form-label">Kode *</label><input className="form-input" placeholder="VND-XXX" {...register('code', { required: true })} /></div>
                <div><label className="form-label">Nama *</label><input className="form-input" {...register('name', { required: true })} /></div>
                <div><label className="form-label">Kontak Person</label><input className="form-input" {...register('contactPerson')} /></div>
                <div><label className="form-label">Email</label><input type="email" className="form-input" {...register('email')} /></div>
                <div><label className="form-label">Telepon</label><input className="form-input" {...register('phone')} /></div>
                <div><label className="form-label">NPWP</label><input className="form-input" {...register('taxId')} /></div>
                <div className="col-span-2 border-t pt-3"><label className="form-label mb-2 block">Alamat (Wilayah Indonesia)</label><AddressPicker onChange={setAddr} /></div>
                <div><label className="form-label">Bank</label><input className="form-input" {...register('bankName')} /></div>
                <div><label className="form-label">No. Rekening</label><input className="form-input" {...register('bankAccount')} /></div>
                <div><label className="form-label">Termin Bayar (hari)</label><input type="number" className="form-input" defaultValue={30} {...register('paymentTermDays', { valueAsNumber: true })} /></div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" className="btn btn-secondary flex-1" onClick={() => { setShowForm(false); reset(); }}>Batal</button>
                <button type="submit" className="btn-primary flex-1" disabled={createMutation.isPending}>{createMutation.isPending ? 'Menyimpan...' : 'Simpan'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
