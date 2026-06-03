import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { masterApi } from '../../api/client';
import { Building2, Plus, X, MapPin, Phone, Globe, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import apiClient from '../../api/client';

export default function CompaniesPage() {
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState<any>(null);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['companies'],
    queryFn: masterApi.getCompanies,
  });

  const companies = data?.data?.data || [];

  const { register, handleSubmit, reset } = useForm({
    defaultValues: {
      name: '', code: '', type: 'BRANCH', address: '', city: '', phone: '', email: '', taxId: '',
    },
  });

  const createMutation = useMutation({
    mutationFn: (d: any) => apiClient.post('/master/companies', d),
    onSuccess: () => {
      toast.success('Perusahaan / cabang berhasil ditambahkan');
      qc.invalidateQueries({ queryKey: ['companies'] });
      setShowForm(false);
      reset();
    },
  });

  const typeLabels: Record<string, string> = {
    HOLDING:   'Kantor Pusat',
    BRANCH:    'Cabang',
    WAREHOUSE: 'Gudang',
  };

  const typeColors: Record<string, string> = {
    HOLDING:   'badge-purple',
    BRANCH:    'badge-green',
    WAREHOUSE: 'badge-yellow',
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-64 text-gray-400">Memuat data...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Perusahaan & Cabang</h1>
          <p className="text-sm text-gray-500">Kelola hierarki organisasi dan entitas bisnis</p>
        </div>
        <button className="btn-primary" onClick={() => setShowForm(true)}><Plus size={16} /> Tambah Entitas</button>
      </div>

      {/* Company tree cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {companies.map((c: any) => (
          <div
            key={c.id}
            className="card cursor-pointer hover:shadow-md transition-shadow border hover:border-primary-300"
            onClick={() => setSelected(c)}
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center">
                  <Building2 size={20} className="text-primary-600" />
                </div>
                <div>
                  <p className="font-semibold text-gray-800">{c.name}</p>
                  <p className="text-xs font-mono text-gray-400">{c.code}</p>
                </div>
              </div>
              <span className={`badge ${typeColors[c.type] || 'badge-gray'}`}>{typeLabels[c.type] || c.type}</span>
            </div>

            <div className="space-y-1.5 text-sm text-gray-600">
              {c.city && (
                <div className="flex items-center gap-2">
                  <MapPin size={12} className="text-gray-400" />
                  <span>{c.city}</span>
                </div>
              )}
              {c.phone && (
                <div className="flex items-center gap-2">
                  <Phone size={12} className="text-gray-400" />
                  <span>{c.phone}</span>
                </div>
              )}
              {c.email && (
                <div className="flex items-center gap-2">
                  <Globe size={12} className="text-gray-400" />
                  <span>{c.email}</span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between mt-3 pt-3 border-t">
              <span className={`flex items-center gap-1 text-xs ${c.isActive ? 'text-green-600' : 'text-gray-400'}`}>
                <CheckCircle size={12} />{c.isActive ? 'Aktif' : 'Non-Aktif'}
              </span>
              {c.taxId && <span className="text-xs text-gray-400">NPWP: {c.taxId}</span>}
            </div>
          </div>
        ))}

        {companies.length === 0 && (
          <div className="col-span-3 flex flex-col items-center justify-center py-16 text-center">
            <Building2 size={40} className="text-gray-200 mb-3" />
            <p className="text-gray-400">Belum ada data perusahaan</p>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/30" onClick={() => setSelected(null)} />
          <div className="w-full max-w-sm bg-white shadow-2xl overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="font-semibold">Detail Entitas</h3>
              <button onClick={() => setSelected(null)}><X size={18} /></button>
            </div>
            <div className="p-5 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 bg-primary-50 rounded-2xl flex items-center justify-center">
                  <Building2 size={26} className="text-primary-600" />
                </div>
                <div>
                  <p className="font-semibold text-lg">{selected.name}</p>
                  <p className="text-xs font-mono text-gray-400">{selected.code}</p>
                  <span className={`badge ${typeColors[selected.type] || 'badge-gray'} mt-1`}>{typeLabels[selected.type] || selected.type}</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                {[
                  ['Kode', selected.code],
                  ['Tipe', typeLabels[selected.type] || selected.type],
                  ['Alamat', selected.address || '-'],
                  ['Kota', selected.city || '-'],
                  ['Telepon', selected.phone || '-'],
                  ['Email', selected.email || '-'],
                  ['NPWP', selected.taxId || '-'],
                  ['Status', selected.isActive ? 'Aktif' : 'Non-Aktif'],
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
            <div className="flex items-center justify-between p-5 border-b">
              <h3 className="flex items-center gap-2"><Building2 size={18} className="text-primary-600" /> Tambah Perusahaan / Cabang</h3>
              <button onClick={() => { setShowForm(false); reset(); }}><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit(d => createMutation.mutate(d))} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Kode *</label>
                  <input className="form-input" placeholder="HQ / JKT / SBY" {...register('code', { required: true })} />
                </div>
                <div>
                  <label className="form-label">Nama *</label>
                  <input className="form-input" {...register('name', { required: true })} />
                </div>
                <div>
                  <label className="form-label">Tipe *</label>
                  <select className="form-select" {...register('type')}>
                    {Object.entries(typeLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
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
                <div>
                  <label className="form-label">Telepon</label>
                  <input className="form-input" {...register('phone')} />
                </div>
                <div>
                  <label className="form-label">Email</label>
                  <input type="email" className="form-input" {...register('email')} />
                </div>
                <div>
                  <label className="form-label">NPWP</label>
                  <input className="form-input" {...register('taxId')} />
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
