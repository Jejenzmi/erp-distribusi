import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { financeApi } from '../../api/client';
import { Plus, Search, ChevronRight, ChevronDown } from 'lucide-react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';

const TYPE_CONFIG: Record<string, { label: string; badge: string; prefix: string }> = {
  ASSET:     { label: 'Aset',       badge: 'badge-blue',   prefix: '1' },
  LIABILITY: { label: 'Liabilitas', badge: 'badge-red',    prefix: '2' },
  EQUITY:    { label: 'Ekuitas',    badge: 'badge-purple', prefix: '3' },
  REVENUE:   { label: 'Pendapatan', badge: 'badge-green',  prefix: '4' },
  EXPENSE:   { label: 'Beban',      badge: 'badge-yellow', prefix: '5' },
};

interface COAForm {
  code: string; name: string; accountType: string;
  parentId: string; normalBalance: string; description: string;
}

export default function ChartOfAccountsPage() {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const qc = useQueryClient();

  const { register, handleSubmit, reset, formState: { errors } } = useForm<COAForm>();

  const { data, isLoading } = useQuery({
    queryKey: ['coa', typeFilter, search],
    queryFn: () => financeApi.getCOA({ type: typeFilter, search }),
  });

  const createMutation = useMutation({
    mutationFn: (d: COAForm) => financeApi.createCOA(d),
    onSuccess: () => {
      toast.success('Akun berhasil dibuat ✓');
      qc.invalidateQueries({ queryKey: ['coa'] });
      setShowModal(false);
      reset();
    },
  });

  const accounts: any[] = data?.data?.data || [];

  // Build tree
  const roots = accounts.filter(a => !a.parentId);
  const getChildren = (id: string) => accounts.filter(a => a.parentId === id);

  const toggleExpand = (id: string) => {
    setExpanded(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const renderRow = (acc: any, depth = 0): React.ReactNode => {
    const children = getChildren(acc.id);
    const hasChildren = children.length > 0;
    const isExpanded = expanded.has(acc.id);
    const cfg = TYPE_CONFIG[acc.accountType] || { label: acc.accountType, badge: 'badge-gray', prefix: '' };

    return (
      <div key={acc.id}>
        <div className={`flex items-center gap-2 px-4 py-2.5 hover:bg-gray-50 border-b border-gray-50 ${depth > 0 ? 'bg-gray-50/50' : ''}`}>
          <div style={{ paddingLeft: depth * 20 }} className="flex items-center gap-1 flex-1 min-w-0">
            {hasChildren ? (
              <button onClick={() => toggleExpand(acc.id)} className="p-0.5 hover:bg-gray-200 rounded">
                {isExpanded ? <ChevronDown size={14} className="text-gray-500" /> : <ChevronRight size={14} className="text-gray-500" />}
              </button>
            ) : (
              <span className="w-5" />
            )}
            <span className="font-mono text-xs text-gray-500 w-14 shrink-0">{acc.code}</span>
            <span className={`text-sm ${depth === 0 ? 'font-semibold text-gray-800' : 'font-medium text-gray-700'} truncate`}>{acc.name}</span>
          </div>
          <span className={`badge ${cfg.badge} shrink-0`}>{cfg.label}</span>
          <span className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${acc.normalBalance === 'DEBIT' ? 'bg-blue-50 text-blue-700' : 'bg-purple-50 text-purple-700'}`}>
            {acc.normalBalance}
          </span>
          {acc.isSystem && <span className="badge badge-gray text-xs shrink-0">System</span>}
          {!acc.isActive && <span className="badge badge-red text-xs shrink-0">Nonaktif</span>}
        </div>
        {isExpanded && children.map(child => renderRow(child, depth + 1))}
      </div>
    );
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Bagan Akun (Chart of Accounts)</h1>
          <p className="text-sm text-gray-500">Struktur akun sesuai PSAK — {accounts.length} akun</p>
        </div>
        <button className="btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={16} /> Tambah Akun
        </button>
      </div>

      {/* Filters */}
      <div className="card mb-4">
        <div className="flex flex-wrap gap-3">
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 flex-1 min-w-[200px]">
            <Search size={16} className="text-gray-400" />
            <input
              type="text"
              placeholder="Cari kode atau nama akun..."
              className="bg-transparent text-sm outline-none w-full"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select className="form-select w-44" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
            <option value="">Semua Tipe</option>
            {Object.entries(TYPE_CONFIG).map(([v, c]) => <option key={v} value={v}>{c.label}</option>)}
          </select>
          <button
            className="btn btn-secondary text-sm"
            onClick={() => setExpanded(new Set(accounts.map(a => a.id)))}
          >
            Expand All
          </button>
          <button
            className="btn btn-secondary text-sm"
            onClick={() => setExpanded(new Set())}
          >
            Collapse All
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-2 mb-4">
        {Object.entries(TYPE_CONFIG).map(([key, cfg]) => (
          <span key={key} className={`badge ${cfg.badge}`}>{cfg.prefix}xxx — {cfg.label}</span>
        ))}
      </div>

      {/* Tree */}
      <div className="card p-0 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-40"><div className="animate-spin w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full" /></div>
        ) : roots.length === 0 ? (
          <div className="text-center py-12 text-gray-400">Belum ada akun</div>
        ) : (
          roots.map(root => renderRow(root, 0))
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-lg font-bold text-gray-900">Tambah Akun Baru</h2>
              <p className="text-sm text-gray-500 mt-1">Akun sesuai klasifikasi PSAK</p>
            </div>
            <form onSubmit={handleSubmit(d => createMutation.mutate(d))} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Kode Akun *</label>
                  <input className="form-input" placeholder="misal: 1115" {...register('code', { required: true })} />
                  {errors.code && <p className="text-xs text-red-500 mt-1">Wajib diisi</p>}
                </div>
                <div>
                  <label className="form-label">Tipe Akun *</label>
                  <select className="form-select" {...register('accountType', { required: true })}>
                    <option value="">Pilih tipe</option>
                    {Object.entries(TYPE_CONFIG).map(([v, c]) => <option key={v} value={v}>{c.label}</option>)}
                  </select>
                  {errors.accountType && <p className="text-xs text-red-500 mt-1">Wajib dipilih</p>}
                </div>
              </div>
              <div>
                <label className="form-label">Nama Akun *</label>
                <input className="form-input" placeholder="misal: Kas Kecil Cabang" {...register('name', { required: true })} />
                {errors.name && <p className="text-xs text-red-500 mt-1">Wajib diisi</p>}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Akun Induk</label>
                  <select className="form-select" {...register('parentId')}>
                    <option value="">Tidak ada (akun utama)</option>
                    {accounts.map(a => (
                      <option key={a.id} value={a.id}>{a.code} — {a.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="form-label">Saldo Normal</label>
                  <select className="form-select" {...register('normalBalance')}>
                    <option value="DEBIT">DEBIT</option>
                    <option value="CREDIT">KREDIT</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="form-label">Keterangan</label>
                <input className="form-input" placeholder="Referensi PSAK atau keterangan akun" {...register('description')} />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" className="btn btn-secondary" onClick={() => { setShowModal(false); reset(); }}>Batal</button>
                <button type="submit" className="btn-primary" disabled={createMutation.isPending}>
                  {createMutation.isPending ? 'Menyimpan...' : 'Simpan Akun'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
