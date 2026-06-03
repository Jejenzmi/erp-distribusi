import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { masterApi } from '../../api/client';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import {
  Shield, Plus, X, Users, CheckCircle2, Lock, Edit2, Trash2,
  ChevronDown, ChevronRight, Eye, FilePlus, PenLine, Trash, BadgeCheck, Download,
  LayoutDashboard, Package, Warehouse, ShoppingCart, ShoppingBag, Truck,
  RotateCcw, DollarSign, BarChart2, Settings, Building2, AlertCircle,
} from 'lucide-react';

// ── MODULE CONFIG ──────────────────────────────
const MODULE_CONFIG: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  dashboard:  { label: 'Dashboard',       icon: LayoutDashboard, color: 'text-indigo-600 bg-indigo-50' },
  products:   { label: 'Produk',          icon: Package,         color: 'text-blue-600 bg-blue-50' },
  inventory:  { label: 'Inventori',       icon: Warehouse,       color: 'text-cyan-600 bg-cyan-50' },
  sales:      { label: 'Penjualan',       icon: ShoppingCart,    color: 'text-emerald-600 bg-emerald-50' },
  purchasing: { label: 'Pembelian',       icon: ShoppingBag,     color: 'text-orange-600 bg-orange-50' },
  logistics:  { label: 'Logistik',        icon: Truck,           color: 'text-yellow-600 bg-yellow-50' },
  returns:    { label: 'Retur',           icon: RotateCcw,       color: 'text-red-600 bg-red-50' },
  finance:    { label: 'Keuangan',        icon: DollarSign,      color: 'text-violet-600 bg-violet-50' },
  reports:    { label: 'Laporan & BI',    icon: BarChart2,       color: 'text-pink-600 bg-pink-50' },
  master:     { label: 'Master Data',     icon: Building2,       color: 'text-gray-600 bg-gray-50' },
  settings:   { label: 'Pengaturan',      icon: Settings,        color: 'text-slate-600 bg-slate-50' },
};

const ACTION_CONFIG: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  view:    { label: 'Lihat',     icon: Eye,         color: 'text-blue-600' },
  create:  { label: 'Tambah',   icon: FilePlus,    color: 'text-emerald-600' },
  edit:    { label: 'Ubah',     icon: PenLine,     color: 'text-amber-600' },
  delete:  { label: 'Hapus',    icon: Trash,       color: 'text-red-600' },
  approve: { label: 'Approve',  icon: BadgeCheck,  color: 'text-violet-600' },
  export:  { label: 'Export',   icon: Download,    color: 'text-gray-600' },
};

// ── MAIN PAGE ──────────────────────────────────
export default function RolesPage() {
  const [selectedRole, setSelectedRole] = useState<any>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [editRole, setEditRole] = useState<any>(null);
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set(Object.keys(MODULE_CONFIG)));
  const qc = useQueryClient();

  const { data: rolesData } = useQuery({ queryKey: ['roles'], queryFn: masterApi.getRoles });
  const { data: permData, isLoading: permLoading } = useQuery({
    queryKey: ['role-permissions', selectedRole?.id],
    queryFn: () => masterApi.getRolePermissions(selectedRole.id),
    enabled: !!selectedRole,
  });

  const roles: any[] = rolesData?.data?.data || [];
  const permissions: any[] = permData?.data?.data || [];

  // Group permissions by module
  const grouped: Record<string, any[]> = {};
  for (const p of permissions) {
    if (!grouped[p.module]) grouped[p.module] = [];
    grouped[p.module].push(p);
  }

  // Track local changes
  const [localGrants, setLocalGrants] = useState<Record<string, boolean>>({});

  const getGranted = (perm: any) => {
    const key = perm.id;
    return key in localGrants ? localGrants[key] : perm.granted;
  };

  const togglePerm = (perm: any) => {
    if (selectedRole?.isSystem && selectedRole?.name === 'Administrator') return;
    setLocalGrants(prev => ({ ...prev, [perm.id]: !getGranted(perm) }));
  };

  const toggleModule = (module: string, perms: any[], grant: boolean) => {
    if (selectedRole?.isSystem && selectedRole?.name === 'Administrator') return;
    const updates: Record<string, boolean> = {};
    for (const p of perms) updates[p.id] = grant;
    setLocalGrants(prev => ({ ...prev, ...updates }));
  };

  const saveMutation = useMutation({
    mutationFn: () => {
      const granted = permissions
        .map(p => ({ id: p.id, granted: getGranted(p) }))
        .filter(p => p.granted)
        .map(p => p.id);
      return masterApi.setRolePermissions(selectedRole.id, granted);
    },
    onSuccess: () => {
      toast.success('Permissions berhasil disimpan');
      setLocalGrants({});
      qc.invalidateQueries({ queryKey: ['role-permissions', selectedRole?.id] });
    },
  });

  const createMutation = useMutation({
    mutationFn: (d: any) => masterApi.createRole(d),
    onSuccess: () => {
      toast.success('Role berhasil dibuat');
      qc.invalidateQueries({ queryKey: ['roles'] });
      setShowCreate(false);
      createForm.reset();
    },
  });

  const updateMutation = useMutation({
    mutationFn: (d: any) => masterApi.updateRole(editRole.id, d),
    onSuccess: () => {
      toast.success('Role berhasil diperbarui');
      qc.invalidateQueries({ queryKey: ['roles'] });
      setEditRole(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => masterApi.deleteRole(id),
    onSuccess: () => {
      toast.success('Role berhasil dihapus');
      if (selectedRole?.id === deleteMutation.variables) setSelectedRole(null);
      qc.invalidateQueries({ queryKey: ['roles'] });
    },
    onError: (e: any) => toast.error(e.response?.data?.message || 'Gagal menghapus role'),
  });

  const createForm = useForm({ defaultValues: { name: '', description: '' } });
  const editForm = useForm({ defaultValues: { name: '', description: '' } });

  const openEdit = (role: any) => {
    setEditRole(role);
    editForm.setValue('name', role.name);
    editForm.setValue('description', role.description || '');
  };

  const hasChanges = Object.keys(localGrants).length > 0;
  const isAdminRole = selectedRole?.isSystem && selectedRole?.name === 'Administrator';

  const toggleModule2 = (mod: string) => {
    setExpandedModules(prev => {
      const next = new Set(prev);
      if (next.has(mod)) next.delete(mod); else next.add(mod);
      return next;
    });
  };

  return (
    <div className="flex gap-5 h-[calc(100vh-80px)]">

      {/* ── Left: Role List ── */}
      <div className="w-72 flex-shrink-0 flex flex-col">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h1 className="page-title text-lg">Manajemen Role</h1>
            <p className="text-xs text-gray-500 mt-0.5">{roles.length} role terdaftar</p>
          </div>
          <button className="btn-primary text-xs px-3 py-1.5 flex items-center gap-1.5"
            onClick={() => setShowCreate(true)}>
            <Plus size={14} /> Buat Role
          </button>
        </div>

        <div className="space-y-2 overflow-y-auto flex-1">
          {roles.map((role: any) => (
            <button key={role.id} onClick={() => { setSelectedRole(role); setLocalGrants({}); }}
              className={`w-full text-left rounded-xl border-2 p-3.5 transition-all ${
                selectedRole?.id === role.id
                  ? 'border-primary-400 bg-primary-50 shadow-sm'
                  : 'border-gray-100 bg-white hover:border-gray-200 hover:shadow-sm'
              }`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    role.isSystem ? 'bg-indigo-100' : 'bg-gray-100'
                  }`}>
                    <Shield size={16} className={role.isSystem ? 'text-indigo-600' : 'text-gray-500'} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-800 leading-tight">{role.name}</p>
                    {role.description && (
                      <p className="text-xs text-gray-400 truncate max-w-[140px] mt-0.5">{role.description}</p>
                    )}
                  </div>
                </div>
                {!role.isSystem && (
                  <div className="flex gap-1 flex-shrink-0">
                    <button onClick={e => { e.stopPropagation(); openEdit(role); }}
                      className="w-6 h-6 rounded flex items-center justify-center hover:bg-gray-100">
                      <Edit2 size={12} className="text-gray-400" />
                    </button>
                    <button onClick={e => { e.stopPropagation(); if (confirm(`Hapus role "${role.name}"?`)) deleteMutation.mutate(role.id); }}
                      className="w-6 h-6 rounded flex items-center justify-center hover:bg-red-50">
                      <Trash2 size={12} className="text-red-400" />
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3 mt-2.5 pt-2.5 border-t border-gray-100">
                <span className="flex items-center gap-1 text-xs text-gray-500">
                  <Users size={11} /> {role._count?.users || 0} user
                </span>
                <span className="flex items-center gap-1 text-xs text-gray-500">
                  <Lock size={11} /> {role._count?.permissions || 0} akses
                </span>
                {role.isSystem && (
                  <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded-full bg-indigo-100 text-indigo-600 font-medium">Sistem</span>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* ── Right: Permission Matrix ── */}
      <div className="flex-1 min-w-0 flex flex-col">
        {selectedRole ? (
          <>
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center">
                  <Shield size={20} className="text-indigo-600" />
                </div>
                <div>
                  <h2 className="font-bold text-gray-900">{selectedRole.name}</h2>
                  <p className="text-xs text-gray-500">
                    {isAdminRole ? '⭐ Role sistem — memiliki semua akses' : `Klik toggle untuk mengatur hak akses per modul`}
                  </p>
                </div>
              </div>
              {!isAdminRole && (
                <button
                  onClick={() => saveMutation.mutate()}
                  disabled={!hasChanges || saveMutation.isPending}
                  className={`btn-primary text-sm px-5 flex items-center gap-2 ${!hasChanges ? 'opacity-40 cursor-not-allowed' : ''}`}>
                  <CheckCircle2 size={15} />
                  {saveMutation.isPending ? 'Menyimpan...' : hasChanges ? 'Simpan Perubahan' : 'Tersimpan'}
                </button>
              )}
            </div>

            {isAdminRole && (
              <div className="mb-4 flex items-center gap-3 bg-indigo-50 border border-indigo-100 rounded-xl px-4 py-3">
                <CheckCircle2 size={16} className="text-indigo-500 flex-shrink-0" />
                <p className="text-sm text-indigo-700">
                  Role <strong>Administrator</strong> secara otomatis memiliki semua hak akses ke seluruh modul sistem.
                </p>
              </div>
            )}

            {/* Permission Matrix */}
            {permLoading ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="animate-spin w-7 h-7 border-4 border-primary-500 border-t-transparent rounded-full" />
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {Object.entries(MODULE_CONFIG).map(([moduleKey, cfg]) => {
                  const perms = grouped[moduleKey] || [];
                  if (perms.length === 0) return null;
                  const ModIcon = cfg.icon;
                  const expanded = expandedModules.has(moduleKey);
                  const allGranted = perms.every(p => getGranted(p));
                  const someGranted = perms.some(p => getGranted(p));
                  const grantedCount = perms.filter(p => getGranted(p)).length;

                  return (
                    <div key={moduleKey} className="bg-white rounded-xl border border-gray-100 overflow-hidden shadow-sm">
                      {/* Module header */}
                      <div className="flex items-center justify-between px-4 py-3">
                        <button className="flex items-center gap-3 flex-1 text-left"
                          onClick={() => toggleModule2(moduleKey)}>
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${cfg.color}`}>
                            <ModIcon size={16} />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-800">{cfg.label}</p>
                            <p className="text-xs text-gray-400">{grantedCount}/{perms.length} akses diizinkan</p>
                          </div>
                          {expanded ? <ChevronDown size={14} className="text-gray-400 ml-1" /> : <ChevronRight size={14} className="text-gray-400 ml-1" />}
                        </button>

                        {/* Module toggle — grant/revoke all */}
                        {!isAdminRole && (
                          <div className="flex items-center gap-2">
                            <button onClick={() => toggleModule(moduleKey, perms, true)}
                              className="text-xs px-2 py-1 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 font-medium transition-colors">
                              Semua ✓
                            </button>
                            <button onClick={() => toggleModule(moduleKey, perms, false)}
                              className="text-xs px-2 py-1 rounded-lg bg-red-50 text-red-500 hover:bg-red-100 font-medium transition-colors">
                              Hapus ✗
                            </button>
                            {/* Master toggle */}
                            <div
                              onClick={() => toggleModule(moduleKey, perms, !allGranted)}
                              className="relative w-10 h-5 rounded-full cursor-pointer transition-colors flex-shrink-0"
                              style={{ background: allGranted ? '#6366f1' : someGranted ? '#a5b4fc' : '#e5e7eb' }}>
                              <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${allGranted ? 'translate-x-5' : 'translate-x-0.5'}`} />
                            </div>
                          </div>
                        )}

                        {isAdminRole && (
                          <span className="text-xs px-2 py-1 rounded-full bg-emerald-100 text-emerald-700 font-medium">Full Access</span>
                        )}
                      </div>

                      {/* Actions grid */}
                      {expanded && (
                        <div className="px-4 pb-3 pt-1 border-t border-gray-50">
                          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                            {perms
                              .sort((a, b) => Object.keys(ACTION_CONFIG).indexOf(a.action) - Object.keys(ACTION_CONFIG).indexOf(b.action))
                              .map(perm => {
                                const act = ACTION_CONFIG[perm.action] || { label: perm.action, icon: Lock, color: 'text-gray-500' };
                                const ActIcon = act.icon;
                                const granted = getGranted(perm);
                                return (
                                  <button
                                    key={perm.id}
                                    type="button"
                                    onClick={() => togglePerm(perm)}
                                    disabled={isAdminRole}
                                    className={`flex flex-col items-center gap-1.5 p-2.5 rounded-xl border-2 transition-all text-center ${
                                      granted
                                        ? 'border-indigo-300 bg-indigo-50 shadow-sm'
                                        : 'border-gray-100 bg-gray-50 opacity-50 hover:opacity-70'
                                    } ${isAdminRole ? 'cursor-default' : 'cursor-pointer hover:scale-105'}`}>
                                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${granted ? 'bg-indigo-100' : 'bg-gray-100'}`}>
                                      <ActIcon size={14} className={granted ? 'text-indigo-600' : 'text-gray-400'} />
                                    </div>
                                    <span className={`text-[10px] font-semibold ${granted ? 'text-indigo-700' : 'text-gray-400'}`}>
                                      {act.label}
                                    </span>
                                    {granted && <div className="w-1.5 h-1.5 rounded-full bg-indigo-500" />}
                                  </button>
                                );
                              })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mb-4">
              <Shield size={28} className="text-gray-300" />
            </div>
            <p className="text-gray-500 font-medium">Pilih role untuk mengatur hak akses</p>
            <p className="text-sm text-gray-400 mt-1">Klik salah satu role di sebelah kiri</p>
          </div>
        )}
      </div>

      {/* ── Modal: Create Role ── */}
      {showCreate && (
        <Modal title="Buat Role Baru" icon={<Shield size={18} className="text-indigo-600" />}
          onClose={() => { setShowCreate(false); createForm.reset(); }}>
          <form onSubmit={createForm.handleSubmit(d => createMutation.mutate(d))} className="space-y-4">
            <div>
              <label className="form-label">Nama Role *</label>
              <input className="form-input" placeholder="cth: Manager Sales, Staff Gudang"
                {...createForm.register('name', { required: true })} />
            </div>
            <div>
              <label className="form-label">Deskripsi</label>
              <textarea rows={3} className="form-input resize-none" placeholder="Peran dan tanggung jawab role ini..."
                {...createForm.register('description')} />
            </div>
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 flex gap-2">
              <AlertCircle size={14} className="text-blue-500 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-blue-700">Role baru akan dibuat tanpa hak akses. Pilih role tersebut lalu atur permission-nya di matriks.</p>
            </div>
            <div className="flex gap-3 pt-1">
              <button type="button" className="btn btn-secondary flex-1" onClick={() => { setShowCreate(false); createForm.reset(); }}>Batal</button>
              <button type="submit" className="btn-primary flex-1" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Membuat...' : 'Buat Role'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ── Modal: Edit Role ── */}
      {editRole && (
        <Modal title={`Edit Role: ${editRole.name}`} icon={<Edit2 size={18} className="text-amber-600" />}
          onClose={() => setEditRole(null)}>
          <form onSubmit={editForm.handleSubmit(d => updateMutation.mutate(d))} className="space-y-4">
            <div>
              <label className="form-label">Nama Role *</label>
              <input className="form-input" {...editForm.register('name', { required: true })} />
            </div>
            <div>
              <label className="form-label">Deskripsi</label>
              <textarea rows={3} className="form-input resize-none" {...editForm.register('description')} />
            </div>
            <div className="flex gap-3 pt-1">
              <button type="button" className="btn btn-secondary flex-1" onClick={() => setEditRole(null)}>Batal</button>
              <button type="submit" className="btn-primary flex-1" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function Modal({ title, icon, onClose, children }: { title: string; icon: React.ReactNode; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between px-5 py-4 border-b">
          <h3 className="flex items-center gap-2 font-semibold text-gray-800">{icon}{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
