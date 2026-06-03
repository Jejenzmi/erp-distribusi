import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { masterApi } from '../../api/client';
import { Warehouse, Plus, X, ChevronDown, ChevronRight, Layers, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import apiClient from '../../api/client';

export default function WarehousesPage() {
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState<any>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [companyFilter, setCompanyFilter] = useState('');
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['warehouses', companyFilter],
    queryFn: () => masterApi.getWarehouses(companyFilter ? { companyId: companyFilter } : {}),
  });

  const { data: companiesData } = useQuery({
    queryKey: ['companies'],
    queryFn: masterApi.getCompanies,
  });

  const warehouses = data?.data?.data || [];
  const companies = companiesData?.data?.data || [];

  const { register, handleSubmit, reset } = useForm({
    defaultValues: { name: '', code: '', companyId: '', address: '', city: '' },
  });

  const createMutation = useMutation({
    mutationFn: (d: any) => apiClient.post('/master/warehouses', d),
    onSuccess: () => {
      toast.success('Gudang berhasil ditambahkan');
      qc.invalidateQueries({ queryKey: ['warehouses'] });
      setShowForm(false);
      reset();
    },
  });

  const toggleExpand = (id: string) => setExpanded(prev => ({ ...prev, [id]: !prev[id] }));

  if (isLoading) {
    return <div className="flex items-center justify-center h-64 text-gray-400">Memuat data...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Manajemen Gudang</h1>
          <p className="text-sm text-gray-500">Kelola gudang, zona, rak, dan bin lokasi stok</p>
        </div>
        <button className="btn-primary" onClick={() => setShowForm(true)}><Plus size={16} /> Tambah Gudang</button>
      </div>

      {/* Filter */}
      <div className="card mb-4">
        <div className="flex items-center gap-3">
          <select className="form-select w-56" value={companyFilter} onChange={e => setCompanyFilter(e.target.value)}>
            <option value="">Semua Perusahaan</option>
            {companies.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <span className="text-sm text-gray-500">{warehouses.length} gudang ditemukan</span>
        </div>
      </div>

      {/* Warehouse List with expandable zones */}
      <div className="space-y-3">
        {warehouses.map((w: any) => (
          <div key={w.id} className="card p-0 overflow-hidden">
            {/* Header */}
            <div
              className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50 transition-colors"
              onClick={() => toggleExpand(w.id)}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
                  <Warehouse size={18} className="text-blue-600" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-semibold">{w.name}</p>
                    <span className="font-mono text-xs text-gray-400">{w.code}</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-gray-400 mt-0.5">
                    {w.city && <span className="flex items-center gap-1"><MapPin size={10} />{w.city}</span>}
                    {w.company && <span>{w.company.name} ({w.company.code})</span>}
                    <span className="flex items-center gap-1"><Layers size={10} />{w.zones?.length || 0} zona</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={e => { e.stopPropagation(); setSelected(w); }}
                  className="text-xs text-primary-600 hover:underline px-2"
                >
                  Detail
                </button>
                {(w.zones?.length || 0) > 0 ? (
                  expanded[w.id] ? <ChevronDown size={16} className="text-gray-400" /> : <ChevronRight size={16} className="text-gray-400" />
                ) : null}
              </div>
            </div>

            {/* Zones */}
            {expanded[w.id] && w.zones && w.zones.length > 0 && (
              <div className="border-t bg-gray-50 px-4 py-3">
                <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Zona Gudang</p>
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
                  {w.zones.map((zone: any) => (
                    <div key={zone.id} className="flex items-center gap-2 bg-white rounded-lg p-2.5 border border-gray-100">
                      <div className="w-6 h-6 rounded-md bg-primary-50 flex items-center justify-center">
                        <Layers size={12} className="text-primary-600" />
                      </div>
                      <div>
                        <p className="text-xs font-medium">{zone.name}</p>
                        <p className="text-xs text-gray-400">{zone.code} · {zone.type || 'STORAGE'}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}

        {warehouses.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center card">
            <Warehouse size={40} className="text-gray-200 mb-3" />
            <p className="text-gray-400">Belum ada data gudang</p>
          </div>
        )}
      </div>

      {/* Detail Panel */}
      {selected && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/30" onClick={() => setSelected(null)} />
          <div className="w-full max-w-sm bg-white shadow-2xl overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="font-semibold">Detail Gudang</h3>
              <button onClick={() => setSelected(null)}><X size={18} /></button>
            </div>
            <div className="p-5 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center">
                  <Warehouse size={26} className="text-blue-600" />
                </div>
                <div>
                  <p className="font-semibold text-lg">{selected.name}</p>
                  <p className="text-xs font-mono text-gray-400">{selected.code}</p>
                  <span className="badge badge-blue mt-1">Gudang</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                {[
                  ['Perusahaan', `${selected.company?.name || '-'}`],
                  ['Kota', selected.city || '-'],
                  ['Alamat', selected.address || '-'],
                  ['Status', selected.isActive ? 'Aktif' : 'Non-Aktif'],
                  ['Zona', `${selected.zones?.length || 0} zona`],
                ].map(([k, v]) => (
                  <div key={k} className="bg-gray-50 rounded-lg p-2.5">
                    <p className="text-xs text-gray-400">{k}</p>
                    <p className="font-medium text-gray-800 mt-0.5 text-sm">{v}</p>
                  </div>
                ))}
              </div>
              {selected.zones && selected.zones.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Zona</p>
                  <div className="space-y-1">
                    {selected.zones.map((z: any) => (
                      <div key={z.id} className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg text-sm">
                        <span className="font-medium">{z.name}</span>
                        <span className="text-xs text-gray-400">{z.code}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
            <div className="flex items-center justify-between p-5 border-b">
              <h3 className="flex items-center gap-2"><Warehouse size={18} className="text-primary-600" /> Tambah Gudang</h3>
              <button onClick={() => { setShowForm(false); reset(); }}><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit(d => createMutation.mutate(d))} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Kode *</label>
                  <input className="form-input" placeholder="WH-JKT-01" {...register('code', { required: true })} />
                </div>
                <div>
                  <label className="form-label">Nama *</label>
                  <input className="form-input" placeholder="Gudang Jakarta Utara" {...register('name', { required: true })} />
                </div>
                <div>
                  <label className="form-label">Perusahaan *</label>
                  <select className="form-select" {...register('companyId', { required: true })}>
                    <option value="">Pilih perusahaan</option>
                    {companies.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">Kota</label>
                  <input className="form-input" {...register('city')} />
                </div>
                <div className="col-span-2">
                  <label className="form-label">Alamat</label>
                  <input className="form-input" {...register('address')} />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" className="btn btn-secondary flex-1" onClick={() => { setShowForm(false); reset(); }}>Batal</button>
                <button type="submit" className="btn-primary flex-1" disabled={createMutation.isPending}>
                  {createMutation.isPending ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
