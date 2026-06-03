import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { masterApi } from '../../api/client';
import { Users, Plus, X, Shield, UserCircle, Key, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import apiClient from '../../api/client';

const statusConfig: Record<string, { badge: string; label: string }> = {
  ACTIVE:    { badge: 'badge-green',  label: 'Aktif' },
  INACTIVE:  { badge: 'badge-gray',   label: 'Non-Aktif' },
  SUSPENDED: { badge: 'badge-red',    label: 'Disuspend' },
};

const typeConfig: Record<string, { color: string; label: string }> = {
  SUPER_ADMIN:  { color: 'badge-purple', label: 'Super Admin' },
  ADMIN:        { color: 'badge-blue',   label: 'Admin' },
  MANAGER:      { color: 'badge-blue',   label: 'Manager' },
  STAFF:        { color: 'badge-gray',   label: 'Staff' },
  DRIVER:       { color: 'badge-yellow', label: 'Driver' },
  WAREHOUSE:    { color: 'badge-yellow', label: 'Warehouse' },
  FINANCE:      { color: 'badge-green',  label: 'Finance' },
  PURCHASING:   { color: 'badge-green',  label: 'Purchasing' },
  SALES:        { color: 'badge-blue',   label: 'Sales' },
  VENDOR:       { color: 'badge-gray',   label: 'Vendor' },
  CUSTOMER:     { color: 'badge-gray',   label: 'Customer' },
};

export default function UsersPage() {
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState<any>(null);
  const [showResetPwd, setShowResetPwd] = useState<string | null>(null);
  const qc = useQueryClient();

  const { data: usersData, isLoading } = useQuery({
    queryKey: ['users-master'],
    queryFn: masterApi.getUsers,
  });

  const { data: rolesData } = useQuery({
    queryKey: ['roles'],
    queryFn: masterApi.getRoles,
  });

  const { data: companiesData } = useQuery({
    queryKey: ['companies'],
    queryFn: masterApi.getCompanies,
  });

  const allUsers = usersData?.data?.data || [];
  const roles = rolesData?.data?.data || [];
  const companies = companiesData?.data?.data || [];

  const users = allUsers.filter((u: any) =>
    !search ||
    u.fullName?.toLowerCase().includes(search.toLowerCase()) ||
    u.username?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase())
  );

  const { register, handleSubmit, reset } = useForm({
    defaultValues: { username: '', fullName: '', email: '', password: '', userType: 'STAFF', roleId: '', companyId: '' },
  });

  const { register: regPwd, handleSubmit: handlePwd, reset: resetPwd } = useForm({
    defaultValues: { newPassword: '', confirmPassword: '' },
  });

  const createMutation = useMutation({
    mutationFn: (d: any) => apiClient.post('/master/users', d),
    onSuccess: () => {
      toast.success('Pengguna berhasil ditambahkan');
      qc.invalidateQueries({ queryKey: ['users-master'] });
      setShowForm(false);
      reset();
    },
  });

  const resetPwdMutation = useMutation({
    mutationFn: ({ id, password }: { id: string; password: string }) =>
      apiClient.patch(`/master/users/${id}/reset-password`, { password }),
    onSuccess: () => {
      toast.success('Password berhasil direset');
      setShowResetPwd(null);
      resetPwd();
    },
  });

  const onResetPwd = (d: any) => {
    if (d.newPassword !== d.confirmPassword) {
      toast.error('Konfirmasi password tidak cocok');
      return;
    }
    resetPwdMutation.mutate({ id: showResetPwd!, password: d.newPassword });
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-64 text-gray-400">Memuat data...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Pengguna & Hak Akses</h1>
          <p className="text-sm text-gray-500">{allUsers.length} pengguna terdaftar</p>
        </div>
        <button className="btn-primary" onClick={() => setShowForm(true)}><Plus size={16} /> Tambah Pengguna</button>
      </div>

      {/* Role summary cards */}
      <div className="grid grid-cols-4 gap-4 mb-4">
        {roles.slice(0, 4).map((r: any) => (
          <div key={r.id} className="card p-4 flex items-center gap-3">
            <div className="w-9 h-9 bg-primary-50 rounded-xl flex items-center justify-center">
              <Shield size={16} className="text-primary-600" />
            </div>
            <div>
              <p className="text-xs text-gray-500">{r.name}</p>
              <p className="text-xl font-bold text-gray-800">{r._count?.users || 0}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="card mb-4">
        <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 w-80">
          <Search size={15} className="text-gray-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Cari nama, username, atau email..."
            className="bg-transparent text-sm outline-none w-full"
          />
          {search && <button onClick={() => setSearch('')}><X size={13} className="text-gray-400" /></button>}
        </div>
      </div>

      {/* User cards grid */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {users.map((u: any) => (
          <div key={u.id} className="card hover:shadow-md transition-shadow cursor-pointer border hover:border-primary-200" onClick={() => setSelected(u)}>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 bg-gradient-to-br from-primary-400 to-primary-600 rounded-full flex items-center justify-center text-white font-bold text-sm">
                {u.fullName?.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold truncate">{u.fullName}</p>
                <p className="text-xs text-gray-400">@{u.username}</p>
              </div>
              <span className={`badge ${statusConfig[u.status]?.badge || 'badge-gray'}`}>
                {statusConfig[u.status]?.label || u.status}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-gray-500">
              <div className="flex items-center gap-1">
                <Shield size={11} />
                <span>{u.role?.name || '-'}</span>
              </div>
              <span className={`badge ${typeConfig[u.userType]?.color || 'badge-gray'} text-xs`}>
                {typeConfig[u.userType]?.label || u.userType}
              </span>
            </div>
            {u.company && (
              <p className="text-xs text-gray-400 mt-2 truncate">🏢 {u.company.name}</p>
            )}
          </div>
        ))}

        {users.length === 0 && (
          <div className="col-span-3 flex flex-col items-center justify-center py-16 card">
            <UserCircle size={40} className="text-gray-200 mb-3" />
            <p className="text-gray-400">Tidak ada pengguna ditemukan</p>
          </div>
        )}
      </div>

      {/* Detail Panel */}
      {selected && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/30" onClick={() => setSelected(null)} />
          <div className="w-full max-w-sm bg-white shadow-2xl overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="font-semibold">Detail Pengguna</h3>
              <button onClick={() => setSelected(null)}><X size={18} /></button>
            </div>
            <div className="p-5 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-16 h-16 bg-gradient-to-br from-primary-400 to-primary-600 rounded-2xl flex items-center justify-center text-white font-bold text-2xl">
                  {selected.fullName?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-semibold text-lg">{selected.fullName}</p>
                  <p className="text-sm text-gray-500">@{selected.username}</p>
                  <span className={`badge ${statusConfig[selected.status]?.badge || 'badge-gray'} mt-1`}>
                    {statusConfig[selected.status]?.label || selected.status}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                {[
                  ['Email', selected.email || '-'],
                  ['Tipe', typeConfig[selected.userType]?.label || selected.userType],
                  ['Role', selected.role?.name || '-'],
                  ['Perusahaan', selected.company?.name || '-'],
                ].map(([k, v]) => (
                  <div key={k} className="bg-gray-50 rounded-lg p-2.5">
                    <p className="text-xs text-gray-400">{k}</p>
                    <p className="font-medium text-gray-800 mt-0.5 text-sm truncate">{v}</p>
                  </div>
                ))}
              </div>
              <button
                onClick={() => { setSelected(null); setShowResetPwd(selected.id); }}
                className="btn btn-secondary w-full flex items-center gap-2 justify-center"
              >
                <Key size={14} /> Reset Password
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {showResetPwd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm">
            <div className="flex items-center justify-between p-5 border-b">
              <h3 className="flex items-center gap-2"><Key size={18} className="text-orange-500" /> Reset Password</h3>
              <button onClick={() => { setShowResetPwd(null); resetPwd(); }}><X size={18} /></button>
            </div>
            <form onSubmit={handlePwd(onResetPwd)} className="p-5 space-y-4">
              <div>
                <label className="form-label">Password Baru *</label>
                <input type="password" className="form-input" placeholder="Min. 6 karakter" {...regPwd('newPassword', { required: true, minLength: 6 })} />
              </div>
              <div>
                <label className="form-label">Konfirmasi Password *</label>
                <input type="password" className="form-input" {...regPwd('confirmPassword', { required: true })} />
              </div>
              <div className="flex gap-3">
                <button type="button" className="btn btn-secondary flex-1" onClick={() => { setShowResetPwd(null); resetPwd(); }}>Batal</button>
                <button type="submit" className="btn-primary flex-1" disabled={resetPwdMutation.isPending}>
                  {resetPwdMutation.isPending ? 'Menyimpan...' : 'Reset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add User Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b">
              <h3 className="flex items-center gap-2"><Users size={18} className="text-primary-600" /> Tambah Pengguna</h3>
              <button onClick={() => { setShowForm(false); reset(); }}><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit(d => createMutation.mutate(d))} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Username *</label>
                  <input className="form-input" placeholder="john.doe" {...register('username', { required: true })} />
                </div>
                <div>
                  <label className="form-label">Nama Lengkap *</label>
                  <input className="form-input" {...register('fullName', { required: true })} />
                </div>
                <div>
                  <label className="form-label">Email</label>
                  <input type="email" className="form-input" {...register('email')} />
                </div>
                <div>
                  <label className="form-label">Password *</label>
                  <input type="password" className="form-input" placeholder="Min. 6 karakter" {...register('password', { required: true, minLength: 6 })} />
                </div>
                <div>
                  <label className="form-label">Tipe Pengguna *</label>
                  <select className="form-select" {...register('userType')}>
                    {Object.entries(typeConfig).map(([v, cfg]) => <option key={v} value={v}>{cfg.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">Role *</label>
                  <select className="form-select" {...register('roleId', { required: true })}>
                    <option value="">Pilih role</option>
                    {roles.map((r: any) => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="form-label">Perusahaan</label>
                  <select className="form-select" {...register('companyId')}>
                    <option value="">Pilih perusahaan</option>
                    {companies.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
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
