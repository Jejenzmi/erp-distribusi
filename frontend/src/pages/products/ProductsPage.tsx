import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { productApi } from '../../api/client';
import DataTable from '../../components/ui/DataTable';
import {
  Plus, Search, X, Package, Edit2, Eye,
  Tag, Layers, DollarSign, CheckSquare, Boxes,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import ProductUomModal from './ProductUomModal';
import Can from '../../components/ui/Can';

const statusBadge: Record<string, string> = {
  ACTIVE: 'badge-green', INACTIVE: 'badge-gray',
  PHASE_OUT: 'badge-yellow', DISCONTINUED: 'badge-red',
};

const statusLabel: Record<string, string> = {
  ACTIVE: 'Aktif', INACTIVE: 'Non-Aktif',
  PHASE_OUT: 'Phase Out', DISCONTINUED: 'Discontinued',
};

interface ProductForm {
  code: string; name: string; categoryId: string; brandId?: string;
  listPrice: number; standardCost: number; taxRate: number;
  isBatchTracked: boolean; isSerialTracked: boolean; isExpiryTracked: boolean;
  shelfLife?: number; weight?: number; barcode?: string; description?: string;
  status?: string;
}

export default function ProductsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [brandId, setBrandId] = useState('');
  const [status, setStatus] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [editTarget, setEditTarget] = useState<any>(null);
  const [uomTarget, setUomTarget] = useState<any>(null);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['products', page, search, categoryId, brandId, status],
    queryFn: () => productApi.list({ page, limit: 20, search, categoryId, brandId, status }),
  });
  const { data: catsData } = useQuery({ queryKey: ['categories'], queryFn: productApi.getCategories });
  const { data: brandsData } = useQuery({ queryKey: ['brands'], queryFn: productApi.getBrands });

  const products = data?.data?.data || [];
  const meta = data?.data?.meta;
  const categories = catsData?.data?.data || [];
  const brands = brandsData?.data?.data || [];

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<ProductForm>({
    defaultValues: { taxRate: 11, listPrice: 0, standardCost: 0 },
  });

  const createMutation = useMutation({
    mutationFn: (d: ProductForm) => productApi.create(d),
    onSuccess: () => {
      toast.success('Produk berhasil ditambahkan ✓');
      qc.invalidateQueries({ queryKey: ['products'] });
      closeForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: ProductForm }) => productApi.update(id, data),
    onSuccess: () => {
      toast.success('Produk berhasil diperbarui ✓');
      qc.invalidateQueries({ queryKey: ['products'] });
      closeForm();
      setSelectedProduct(null);
    },
  });

  const closeForm = () => {
    setShowForm(false);
    setEditMode(false);
    setEditTarget(null);
    reset({ taxRate: 11, listPrice: 0, standardCost: 0 });
  };

  const openCreate = () => {
    reset({ taxRate: 11, listPrice: 0, standardCost: 0 });
    setEditMode(false);
    setEditTarget(null);
    setShowForm(true);
  };

  const openEdit = (product: any) => {
    setEditTarget(product);
    setEditMode(true);
    // Pre-fill form
    setValue('code', product.code);
    setValue('name', product.name);
    setValue('barcode', product.barcode || '');
    setValue('categoryId', product.categoryId || product.category?.id || '');
    setValue('brandId', product.brandId || product.brand?.id || '');
    setValue('listPrice', product.listPrice || 0);
    setValue('standardCost', product.standardCost || 0);
    setValue('taxRate', product.taxRate ?? 11);
    setValue('weight', product.weight || 0);
    setValue('shelfLife', product.shelfLife || 0);
    setValue('isBatchTracked', product.isBatchTracked || false);
    setValue('isSerialTracked', product.isSerialTracked || false);
    setValue('isExpiryTracked', product.isExpiryTracked || false);
    setValue('description', product.description || '');
    setValue('status', product.status || 'ACTIVE');
    setSelectedProduct(null);
    setShowForm(true);
  };

  const onSubmit = (d: ProductForm) => {
    if (editMode && editTarget) updateMutation.mutate({ id: editTarget.id, data: d });
    else createMutation.mutate(d);
  };

  const columns = [
    {
      key: 'code', header: 'Kode / Barcode',
      render: (row: any) => (
        <div>
          <span className="font-mono font-bold text-primary-600 text-xs">{row.code}</span>
          {row.barcode && <p className="text-[10px] text-gray-400 mt-0.5">🔖 {row.barcode}</p>}
        </div>
      ),
    },
    {
      key: 'name', header: 'Nama Produk',
      render: (row: any) => (
        <div className="max-w-xs">
          <p className="font-semibold text-gray-900 truncate text-sm">{row.name}</p>
          <p className="text-[11px] text-gray-400">{row.category?.family?.name} › {row.category?.name}</p>
        </div>
      ),
    },
    {
      key: 'brand', header: 'Merek',
      render: (row: any) => row.brand?.name
        ? <span className="badge badge-gray text-[11px]">{row.brand.name}</span>
        : <span className="text-gray-300 text-xs">—</span>,
    },
    {
      key: 'listPrice', header: 'Harga Jual',
      render: (row: any) => (
        <div className="text-right">
          <p className="font-bold text-sm text-gray-900">Rp {(row.listPrice || 0).toLocaleString('id-ID')}</p>
          <p className="text-[10px] text-gray-400">HPP: Rp {(row.standardCost || 0).toLocaleString('id-ID')}</p>
        </div>
      ),
      className: 'text-right',
    },
    {
      key: 'tracking', header: 'Tracking',
      render: (row: any) => (
        <div className="flex gap-1 flex-wrap">
          {row.isBatchTracked && <span className="badge badge-blue text-[10px]">Batch</span>}
          {row.isSerialTracked && <span className="badge badge-purple text-[10px]">Serial</span>}
          {row.isExpiryTracked && <span className="badge badge-yellow text-[10px]">Expiry</span>}
          {!row.isBatchTracked && !row.isSerialTracked && !row.isExpiryTracked &&
            <span className="text-xs text-gray-300">—</span>}
        </div>
      ),
    },
    {
      key: 'status', header: 'Status',
      render: (row: any) => (
        <span className={`badge ${statusBadge[row.status] || 'badge-gray'}`}>
          {statusLabel[row.status] || row.status}
        </span>
      ),
    },
    {
      key: 'actions', header: '',
      render: (row: any) => (
        <div className="flex gap-1">
          <button
            onClick={() => setSelectedProduct(row)}
            className="p-1.5 rounded-lg hover:bg-primary-50 text-primary-500 transition-colors"
            title="Detail"
          >
            <Eye size={14} />
          </button>
          <Can module="products" action="edit">
            <button
              onClick={() => openEdit(row)}
              className="p-1.5 rounded-lg hover:bg-amber-50 text-amber-500 transition-colors"
              title="Edit"
            >
              <Edit2 size={14} />
            </button>
            <button
              onClick={() => setUomTarget(row)}
              className="p-1.5 rounded-lg hover:bg-indigo-50 text-indigo-500 transition-colors"
              title="Satuan Jual (dus/karton/pcs)"
            >
              <Boxes size={14} />
            </button>
          </Can>
        </div>
      ),
    },
  ];

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Master Produk</h1>
          <p className="text-sm text-gray-500">
            Kelola katalog {meta?.total?.toLocaleString('id-ID') || '...'} SKU
          </p>
        </div>
        <Can module="products" action="create">
          <button className="btn-primary" onClick={openCreate}>
            <Plus size={16} /> Tambah Produk
          </button>
        </Can>
      </div>

      {/* Filters */}
      <div className="card mb-4">
        <div className="flex flex-wrap gap-3">
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 flex-1 min-w-[220px]">
            <Search size={15} className="text-gray-400" />
            <input
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              placeholder="Cari kode, nama, barcode..."
              className="bg-transparent text-sm outline-none w-full"
            />
            {search && (
              <button onClick={() => setSearch('')}>
                <X size={13} className="text-gray-400 hover:text-gray-600" />
              </button>
            )}
          </div>
          <select className="form-select w-44" value={categoryId} onChange={e => { setCategoryId(e.target.value); setPage(1); }}>
            <option value="">Semua Kategori</option>
            {categories.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select className="form-select w-36" value={brandId} onChange={e => { setBrandId(e.target.value); setPage(1); }}>
            <option value="">Semua Merek</option>
            {brands.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <select className="form-select w-36" value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
            <option value="">Semua Status</option>
            <option value="ACTIVE">Aktif</option>
            <option value="INACTIVE">Non-Aktif</option>
            <option value="PHASE_OUT">Phase Out</option>
            <option value="DISCONTINUED">Discontinued</option>
          </select>
        </div>
      </div>

      <div className="card p-0">
        <DataTable
          columns={columns} data={products} loading={isLoading}
          meta={meta} onPageChange={setPage} emptyText="Belum ada produk"
        />
      </div>

      {/* ─── Detail Slide Panel ─── */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/30 backdrop-blur-sm" onClick={() => setSelectedProduct(null)} />
          <div className="w-full max-w-md bg-white shadow-2xl overflow-y-auto flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gradient-to-r from-primary-50 to-indigo-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center">
                  <Package size={18} className="text-primary-600" />
                </div>
                <div>
                  <p className="font-bold text-gray-900 leading-tight">{selectedProduct.name}</p>
                  <p className="text-xs text-gray-500 font-mono">{selectedProduct.code}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => openEdit(selectedProduct)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-3 py-1.5 rounded-lg transition-colors"
                >
                  <Edit2 size={12} /> Edit
                </button>
                <button
                  onClick={() => setUomTarget(selectedProduct)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-3 py-1.5 rounded-lg transition-colors"
                >
                  <Boxes size={12} /> Satuan Jual
                </button>
                <button onClick={() => setSelectedProduct(null)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400">
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-5 space-y-5 flex-1">
              {/* Status badge */}
              <div className="flex items-center gap-2">
                <span className={`badge ${statusBadge[selectedProduct.status] || 'badge-gray'}`}>
                  {statusLabel[selectedProduct.status] || selectedProduct.status}
                </span>
                {selectedProduct.isBatchTracked && <span className="badge badge-blue">Batch</span>}
                {selectedProduct.isSerialTracked && <span className="badge badge-purple">Serial</span>}
                {selectedProduct.isExpiryTracked && <span className="badge badge-yellow">Expiry</span>}
              </div>

              {/* Info Grid */}
              <div>
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                  <Tag size={10} /> Informasi Produk
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    ['Kategori', `${selectedProduct.category?.family?.name} › ${selectedProduct.category?.name}`],
                    ['Merek', selectedProduct.brand?.name || '—'],
                    ['Barcode', selectedProduct.barcode || '—'],
                    ['PPN', `${selectedProduct.taxRate ?? 11}%`],
                    ['Masa Simpan', selectedProduct.shelfLife ? `${selectedProduct.shelfLife} hari` : '—'],
                    ['Berat', selectedProduct.weight ? `${selectedProduct.weight} gram` : '—'],
                  ].map(([k, v]) => (
                    <div key={k} className="bg-gray-50 rounded-xl p-3">
                      <p className="text-[10px] text-gray-400 font-medium">{k}</p>
                      <p className="text-sm font-semibold text-gray-800 mt-0.5 truncate">{v}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Harga */}
              <div>
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                  <DollarSign size={10} /> Harga & Margin
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <div className="bg-green-50 border border-green-100 rounded-xl p-3 text-center">
                    <p className="text-[10px] text-green-600 font-medium">Harga Jual</p>
                    <p className="text-sm font-bold text-green-800 mt-0.5">
                      Rp {(selectedProduct.listPrice || 0).toLocaleString('id-ID')}
                    </p>
                  </div>
                  <div className="bg-orange-50 border border-orange-100 rounded-xl p-3 text-center">
                    <p className="text-[10px] text-orange-600 font-medium">HPP</p>
                    <p className="text-sm font-bold text-orange-800 mt-0.5">
                      Rp {(selectedProduct.standardCost || 0).toLocaleString('id-ID')}
                    </p>
                  </div>
                  <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-center">
                    <p className="text-[10px] text-blue-600 font-medium">Margin</p>
                    <p className="text-sm font-bold text-blue-800 mt-0.5">
                      {selectedProduct.listPrice > 0
                        ? `${(((selectedProduct.listPrice - selectedProduct.standardCost) / selectedProduct.listPrice) * 100).toFixed(1)}%`
                        : '—'}
                    </p>
                  </div>
                </div>
              </div>

              {selectedProduct.description && (
                <div>
                  <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wide mb-2">Deskripsi</p>
                  <p className="text-sm text-gray-600 bg-gray-50 rounded-xl p-3 leading-relaxed">{selectedProduct.description}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ─── Create / Edit Modal ─── */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${editMode ? 'bg-amber-100' : 'bg-primary-100'}`}>
                  {editMode ? <Edit2 size={16} className="text-amber-600" /> : <Plus size={16} className="text-primary-600" />}
                </div>
                <div>
                  <h3 className="font-bold text-gray-900">{editMode ? 'Edit Produk' : 'Tambah Produk Baru'}</h3>
                  {editMode && editTarget && (
                    <p className="text-xs text-gray-400 font-mono">{editTarget.code}</p>
                  )}
                </div>
              </div>
              <button onClick={closeForm} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-5">
              {/* Identitas */}
              <div>
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                  <Package size={10} /> Identitas Produk
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="form-label">Kode SKU *</label>
                    <input
                      className={`form-input ${errors.code ? 'border-red-400' : ''}`}
                      placeholder="SKU-001"
                      {...register('code', { required: 'Wajib diisi' })}
                    />
                    {errors.code && <p className="form-error">{errors.code.message}</p>}
                  </div>
                  <div>
                    <label className="form-label">Barcode / EAN</label>
                    <input className="form-input" placeholder="8991234567890" {...register('barcode')} />
                  </div>
                  <div className="col-span-2">
                    <label className="form-label">Nama Produk *</label>
                    <input
                      className={`form-input ${errors.name ? 'border-red-400' : ''}`}
                      placeholder="Nama lengkap produk"
                      {...register('name', { required: 'Wajib diisi' })}
                    />
                    {errors.name && <p className="form-error">{errors.name.message}</p>}
                  </div>
                  <div>
                    <label className="form-label">Kategori *</label>
                    <select className={`form-select ${errors.categoryId ? 'border-red-400' : ''}`}
                      {...register('categoryId', { required: 'Pilih kategori' })}>
                      <option value="">— Pilih kategori —</option>
                      {categories.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    {errors.categoryId && <p className="form-error">{errors.categoryId.message}</p>}
                  </div>
                  <div>
                    <label className="form-label">Merek</label>
                    <select className="form-select" {...register('brandId')}>
                      <option value="">— Tanpa merek —</option>
                      {brands.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label className="form-label">Deskripsi</label>
                    <textarea
                      rows={2}
                      className="form-input resize-none"
                      placeholder="Deskripsi singkat produk (opsional)"
                      {...register('description')}
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-100" />

              {/* Harga */}
              <div>
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                  <DollarSign size={10} /> Harga & Pajak
                </p>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="form-label">Harga Jual (Rp)</label>
                    <input type="number" min={0} className="form-input"
                      {...register('listPrice', { valueAsNumber: true })} />
                  </div>
                  <div>
                    <label className="form-label">HPP Standar (Rp)</label>
                    <input type="number" min={0} className="form-input"
                      {...register('standardCost', { valueAsNumber: true })} />
                  </div>
                  <div>
                    <label className="form-label">PPN (%)</label>
                    <input type="number" min={0} max={100} className="form-input"
                      {...register('taxRate', { valueAsNumber: true })} />
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-100" />

              {/* Fisik & Tracking */}
              <div>
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                  <Layers size={10} /> Fisik & Tracking
                </p>
                <div className="grid grid-cols-2 gap-3 mb-3">
                  <div>
                    <label className="form-label">Berat (gram)</label>
                    <input type="number" min={0} className="form-input" placeholder="0"
                      {...register('weight', { valueAsNumber: true })} />
                  </div>
                  <div>
                    <label className="form-label">Masa Simpan (hari)</label>
                    <input type="number" min={0} className="form-input" placeholder="0"
                      {...register('shelfLife', { valueAsNumber: true })} />
                  </div>
                </div>
                <div className="flex gap-5">
                  {[
                    { name: 'isBatchTracked', label: 'Batch Tracking', color: 'text-blue-700' },
                    { name: 'isSerialTracked', label: 'Serial Number', color: 'text-purple-700' },
                    { name: 'isExpiryTracked', label: 'Expiry Date', color: 'text-amber-700' },
                  ].map(item => (
                    <label key={item.name} className="flex items-center gap-2 cursor-pointer group">
                      <input
                        type="checkbox"
                        className="w-4 h-4 rounded accent-primary-600"
                        {...register(item.name as keyof ProductForm)}
                      />
                      <span className={`text-sm font-medium ${item.color}`}>{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Status (hanya saat Edit) */}
              {editMode && (
                <>
                  <div className="border-t border-gray-100" />
                  <div>
                    <label className="form-label">Status Produk</label>
                    <select className="form-select w-48" {...register('status')}>
                      <option value="ACTIVE">Aktif</option>
                      <option value="INACTIVE">Non-Aktif</option>
                      <option value="PHASE_OUT">Phase Out</option>
                      <option value="DISCONTINUED">Discontinued</option>
                    </select>
                  </div>
                </>
              )}

              {/* Action Buttons */}
              <div className="flex gap-3 pt-2 border-t border-gray-100">
                <button type="button" className="btn btn-secondary flex-1" onClick={closeForm}>
                  Batal
                </button>
                <button
                  type="submit"
                  className={`btn flex-1 text-white ${editMode
                    ? 'bg-amber-500 hover:bg-amber-600 focus:ring-amber-400'
                    : 'bg-primary-600 hover:bg-primary-700 focus:ring-primary-500'}`}
                  disabled={createMutation.isPending || updateMutation.isPending}
                >
                  <CheckSquare size={15} />
                  {createMutation.isPending || updateMutation.isPending
                    ? 'Menyimpan...'
                    : editMode ? 'Simpan Perubahan' : 'Tambah Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── Modal Satuan Jual (ProductUom) ─── */}
      {uomTarget && (
        <ProductUomModal product={uomTarget} onClose={() => setUomTarget(null)} />
      )}
    </div>
  );
}
