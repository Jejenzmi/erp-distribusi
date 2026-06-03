import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { financeApi } from '../../api/client';
import { useCurrencyStore } from '../../store/currencyStore';
import DataTable from '../../components/ui/DataTable';
import { Plus, Search, Building2, Car, Cpu, Package } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { useForm } from 'react-hook-form';

const CATEGORY_CONFIG: Record<string, { label: string; icon: React.ReactNode; badge: string }> = {
  VEHICLE:   { label: 'Kendaraan',  icon: <Car size={14} />,      badge: 'badge-blue' },
  FORKLIFT:  { label: 'Forklift',   icon: <Package size={14} />,  badge: 'badge-yellow' },
  SCANNER:   { label: 'Scanner',    icon: <Cpu size={14} />,      badge: 'badge-purple' },
  COMPUTER:  { label: 'Komputer',   icon: <Cpu size={14} />,      badge: 'badge-gray' },
  BUILDING:  { label: 'Bangunan',   icon: <Building2 size={14} />, badge: 'badge-green' },
  OTHER:     { label: 'Lainnya',    icon: <Package size={14} />,  badge: 'badge-gray' },
};

const STATUS_CONFIG: Record<string, { label: string; badge: string }> = {
  ACTIVE:             { label: 'Aktif',              badge: 'badge-green' },
  UNDER_MAINTENANCE:  { label: 'Dalam Perawatan',    badge: 'badge-yellow' },
  DISPOSED:           { label: 'Dilepas/Dijual',     badge: 'badge-red' },
  INACTIVE:           { label: 'Tidak Aktif',        badge: 'badge-gray' },
};

interface AssetForm {
  name: string; category: string; brand: string; model: string;
  serialNo: string; purchaseDate: string; purchasePrice: string;
  currentValue: string; location: string; notes: string;
}

export default function FixedAssetsPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const qc = useQueryClient();
  const { format: fmt } = useCurrencyStore();

  const { register, handleSubmit, reset } = useForm<AssetForm>({
    defaultValues: { category: 'VEHICLE' },
  });

  const { data, isLoading } = useQuery({
    queryKey: ['assets', statusFilter, categoryFilter],
    queryFn: () => financeApi.getAssets({ status: statusFilter, category: categoryFilter }),
  });

  const createMutation = useMutation({
    mutationFn: (d: AssetForm) => financeApi.createAsset(d),
    onSuccess: () => {
      toast.success('Aset berhasil ditambahkan ✓');
      qc.invalidateQueries({ queryKey: ['assets'] });
      setShowModal(false);
      reset();
    },
  });

  const assets: any[] = data?.data?.data?.data || [];
  const summary = data?.data?.data?.summary;

  // Filter by search locally
  const filtered = search
    ? assets.filter(a =>
        a.name.toLowerCase().includes(search.toLowerCase()) ||
        a.assetNo.toLowerCase().includes(search.toLowerCase())
      )
    : assets;

  const columns = [
    { key: 'assetNo', header: 'No. Aset', render: (r: any) => <span className="font-mono font-semibold text-primary-600 text-sm">{r.assetNo}</span> },
    { key: 'name', header: 'Nama Aset', render: (r: any) => (
      <div>
        <p className="font-medium">{r.name}</p>
        <p className="text-xs text-gray-400">{r.brand} {r.model}</p>
      </div>
    )},
    { key: 'category', header: 'Kategori', render: (r: any) => {
      const cfg = CATEGORY_CONFIG[r.category] || CATEGORY_CONFIG['OTHER'];
      return <span className={`badge ${cfg.badge} flex items-center gap-1 w-fit`}>{cfg.icon}{cfg.label}</span>;
    }},
    { key: 'purchaseDate', header: 'Tgl Beli', render: (r: any) =>
      r.purchaseDate ? format(new Date(r.purchaseDate), 'dd MMM yyyy', { locale: idLocale }) : '—'
    },
    { key: 'purchasePrice', header: 'Harga Beli', render: (r: any) => <span>{r.purchasePrice ? fmt(r.purchasePrice) : '—'}</span>, className: 'text-right' },
    { key: 'currentValue', header: 'Nilai Buku', render: (r: any) => {
      const depr = r.purchasePrice && r.currentValue < r.purchasePrice;
      return <span className={depr ? 'text-orange-600 font-semibold' : 'font-semibold'}>{r.currentValue ? fmt(r.currentValue) : '—'}</span>;
    }, className: 'text-right' },
    { key: 'location', header: 'Lokasi', render: (r: any) => <span className="text-sm text-gray-500">{r.location || '—'}</span> },
    { key: 'status', header: 'Status', render: (r: any) => {
      const cfg = STATUS_CONFIG[r.status] || { label: r.status, badge: 'badge-gray' };
      return <span className={`badge ${cfg.badge}`}>{cfg.label}</span>;
    }},
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Aset Tetap (Fixed Assets)</h1>
          <p className="text-sm text-gray-500">PSAK 16 — Penilaian & Depresiasi Aset Tetap</p>
        </div>
        <button className="btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={16} /> Tambah Aset
        </button>
      </div>

      {/* Summary */}
      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <div className="card text-center">
            <p className="text-xs text-gray-500 mb-1">Jumlah Aset</p>
            <p className="text-2xl font-bold text-gray-800">{summary.count}</p>
            <p className="text-xs text-gray-400">unit aktif</p>
          </div>
          <div className="card text-center">
            <p className="text-xs text-gray-500 mb-1">Harga Perolehan</p>
            <p className="text-xl font-bold text-gray-800">{fmt(summary.totalPurchase)}</p>
          </div>
          <div className="card text-center">
            <p className="text-xs text-gray-500 mb-1">Nilai Buku (PSAK 16)</p>
            <p className="text-xl font-bold text-primary-700">{fmt(summary.totalValue)}</p>
          </div>
          <div className="card text-center">
            <p className="text-xs text-gray-500 mb-1">Akumulasi Depresiasi</p>
            <p className="text-xl font-bold text-orange-600">{fmt(summary.totalDepreciation)}</p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="card mb-4">
        <div className="flex flex-wrap gap-3">
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 flex-1 min-w-[200px]">
            <Search size={16} className="text-gray-400" />
            <input type="text" placeholder="Cari nama atau nomor aset..." className="bg-transparent text-sm outline-none w-full"
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="form-select w-40" value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}>
            <option value="">Semua Kategori</option>
            {Object.entries(CATEGORY_CONFIG).map(([v, c]) => <option key={v} value={v}>{c.label}</option>)}
          </select>
          <select className="form-select w-40" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">Semua Status</option>
            {Object.entries(STATUS_CONFIG).map(([v, c]) => <option key={v} value={v}>{c.label}</option>)}
          </select>
        </div>
      </div>

      <div className="card p-0">
        <DataTable
          columns={columns}
          data={filtered}
          loading={isLoading}
          emptyText="Belum ada aset tetap"
        />
      </div>

      {/* PSAK 16 Info */}
      <div className="card mt-4 bg-blue-50 border-blue-100">
        <p className="text-xs font-semibold text-blue-800 mb-2">📋 PSAK 16 — Aset Tetap</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-blue-700">
          <div>
            <p className="font-semibold">Pengukuran Awal</p>
            <p>Aset tetap diakui sebesar biaya perolehan (cost model) atau nilai wajar (revaluation model)</p>
          </div>
          <div>
            <p className="font-semibold">Penyusutan (Depresiasi)</p>
            <p>Disusutkan secara sistematis sepanjang masa manfaat menggunakan metode garis lurus, saldo menurun, atau unit produksi</p>
          </div>
          <div>
            <p className="font-semibold">Penghentian Pengakuan</p>
            <p>Aset dihentikan pengakuannya pada saat dilepas atau tidak ada manfaat ekonomis masa depan</p>
          </div>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg">
            <div className="p-6 border-b">
              <h2 className="text-lg font-bold">Tambah Aset Tetap</h2>
              <p className="text-sm text-gray-500 mt-1">Sesuai PSAK 16 — Aset Tetap</p>
            </div>
            <form onSubmit={handleSubmit(d => createMutation.mutate(d))} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="form-label">Nama Aset *</label>
                  <input className="form-input" placeholder="misal: Truk Box Isuzu 2024" {...register('name', { required: true })} />
                </div>
                <div>
                  <label className="form-label">Kategori *</label>
                  <select className="form-select" {...register('category', { required: true })}>
                    {Object.entries(CATEGORY_CONFIG).map(([v, c]) => <option key={v} value={v}>{c.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">Merek</label>
                  <input className="form-input" placeholder="Isuzu, Toyota, dll" {...register('brand')} />
                </div>
                <div>
                  <label className="form-label">Model/Tipe</label>
                  <input className="form-input" placeholder="ELF NMR 71L" {...register('model')} />
                </div>
                <div>
                  <label className="form-label">No. Seri</label>
                  <input className="form-input" placeholder="Serial number" {...register('serialNo')} />
                </div>
                <div>
                  <label className="form-label">Tanggal Perolehan</label>
                  <input type="date" className="form-input" {...register('purchaseDate')} />
                </div>
                <div>
                  <label className="form-label">Harga Perolehan (IDR)</label>
                  <input type="number" className="form-input" placeholder="0" {...register('purchasePrice')} />
                </div>
                <div>
                  <label className="form-label">Nilai Buku Saat Ini (IDR)</label>
                  <input type="number" className="form-input" placeholder="Sama dengan harga beli jika baru" {...register('currentValue')} />
                </div>
                <div>
                  <label className="form-label">Lokasi</label>
                  <input className="form-input" placeholder="Gudang JKT / Kantor Pusat" {...register('location')} />
                </div>
              </div>
              <div>
                <label className="form-label">Catatan</label>
                <input className="form-input" {...register('notes')} />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" className="btn btn-secondary" onClick={() => { setShowModal(false); reset(); }}>Batal</button>
                <button type="submit" className="btn-primary" disabled={createMutation.isPending}>
                  {createMutation.isPending ? 'Menyimpan...' : 'Simpan Aset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
