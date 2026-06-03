import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { purchasingApi, productApi, masterApi } from '../../api/client';
import DataTable from '../../components/ui/DataTable';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import {
  Plus, Search, CheckCircle, RefreshCw, X,
  Trash2, ShoppingBag, Building2, Package,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { useCurrencyStore } from '../../store/currencyStore';
import { useForm, useFieldArray } from 'react-hook-form';

const statusConfig: Record<string, { badge: string; label: string }> = {
  DRAFT:     { badge: 'badge-gray',   label: 'Draft' },
  SUBMITTED: { badge: 'badge-blue',   label: 'Diajukan' },
  APPROVED:  { badge: 'badge-green',  label: 'Disetujui' },
  SENT:      { badge: 'badge-purple', label: 'Dikirim ke Vendor' },
  PARTIAL:   { badge: 'badge-yellow', label: 'Sebagian Diterima' },
  COMPLETED: { badge: 'badge-green',  label: 'Selesai' },
  CANCELLED: { badge: 'badge-red',    label: 'Dibatalkan' },
};

interface POLineForm {
  productId: string;
  quantity: number;
  unitPrice: number;
  notes?: string;
}

interface POForm {
  vendorId: string;
  warehouseId: string;
  orderDate: string;
  expectedDelivery: string;
  notes: string;
  items: POLineForm[];
}

export default function PurchaseOrderPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [approveTarget, setApproveTarget] = useState<{ id: string; poNo: string } | null>(null);
  const qc = useQueryClient();
  const { format: formatCurrency } = useCurrencyStore();

  // --- Queries ---
  const { data, isLoading } = useQuery({
    queryKey: ['purchase-orders', page, status],
    queryFn: () => purchasingApi.getPOs({ page, limit: 20, status }),
  });
  const { data: vendorsData } = useQuery({
    queryKey: ['vendors-all'],
    queryFn: () => purchasingApi.getVendors({ limit: 200 }),
    enabled: showForm,
  });
  const { data: productsData } = useQuery({
    queryKey: ['products-all'],
    queryFn: () => productApi.list({ limit: 500, status: 'ACTIVE' }),
    enabled: showForm,
  });
  const { data: warehousesData } = useQuery({
    queryKey: ['warehouses'],
    queryFn: () => masterApi.getWarehouses(),
    enabled: showForm,
  });

  const vendors = vendorsData?.data?.data || [];
  const products = productsData?.data?.data || [];
  const warehouses = warehousesData?.data?.data || [];
  const orders = data?.data?.data || [];
  const meta = data?.data?.meta;

  // --- Mutations ---
  const createMutation = useMutation({
    mutationFn: (d: POForm) => purchasingApi.createPO(d),
    onSuccess: () => {
      toast.success('Purchase Order berhasil dibuat ✓');
      qc.invalidateQueries({ queryKey: ['purchase-orders'] });
      closeForm();
    },
  });

  const approveMutation = useMutation({
    mutationFn: (id: string) => purchasingApi.approvePO(id),
    onSuccess: () => {
      toast.success('PO disetujui ✓');
      qc.invalidateQueries({ queryKey: ['purchase-orders'] });
      setApproveTarget(null);
    },
  });

  const checkROPMutation = useMutation({
    mutationFn: () => purchasingApi.checkROPs(),
    onSuccess: (res) => toast.success(res.data.message || 'ROP dicek'),
  });

  // --- Form ---
  const today = new Date().toISOString().split('T')[0];
  const { register, control, handleSubmit, watch, reset, setValue, formState: { errors } } = useForm<POForm>({
    defaultValues: {
      orderDate: today,
      expectedDelivery: '',
      notes: '',
      items: [{ productId: '', quantity: 1, unitPrice: 0, notes: '' }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'items' });
  const watchItems = watch('items');

  const lineTotal = (item: POLineForm) => (item.quantity || 0) * (item.unitPrice || 0);
  const grandTotal = watchItems.reduce((s, item) => s + lineTotal(item as POLineForm), 0);

  const closeForm = () => {
    setShowForm(false);
    reset({
      orderDate: today, notes: '', expectedDelivery: '',
      items: [{ productId: '', quantity: 1, unitPrice: 0, notes: '' }],
    });
  };

  const onProductSelect = (index: number, productId: string) => {
    const product = products.find((p: any) => p.id === productId);
    if (product) setValue(`items.${index}.unitPrice`, product.standardCost || 0);
  };

  const columns = [
    {
      key: 'poNo', header: 'No. PO',
      render: (r: any) => <span className="font-mono font-bold text-primary-600 text-xs">{r.poNo}</span>,
    },
    {
      key: 'vendor', header: 'Vendor',
      render: (r: any) => (
        <div>
          <p className="font-semibold text-sm">{r.vendor?.name}</p>
          <p className="text-[11px] text-gray-400">{r.vendor?.code}</p>
        </div>
      ),
    },
    {
      key: 'orderDate', header: 'Tanggal',
      render: (r: any) => <span className="text-sm">{format(new Date(r.orderDate), 'dd MMM yyyy', { locale: id })}</span>,
    },
    {
      key: 'totalAmount', header: 'Total',
      render: (r: any) => <span className="font-bold text-sm">{formatCurrency(r.totalAmount || 0)}</span>,
      className: 'text-right',
    },
    {
      key: '_count', header: 'Item',
      render: (r: any) => <span className="badge badge-gray">{r._count?.items || 0} item</span>,
    },
    {
      key: 'status', header: 'Status',
      render: (r: any) => {
        const cfg = statusConfig[r.status] || { badge: 'badge-gray', label: r.status };
        return <span className={`badge ${cfg.badge}`}>{cfg.label}</span>;
      },
    },
    {
      key: 'actions', header: 'Aksi',
      render: (r: any) => (
        <div className="flex items-center gap-1">
          {r.status === 'SUBMITTED' && (
            <button
              className="p-1.5 rounded-lg hover:bg-green-50 text-green-600 transition-colors"
              title="Setujui PO"
              onClick={() => setApproveTarget({ id: r.id, poNo: r.poNo })}
            >
              <CheckCircle size={14} />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Purchase Order</h1>
          <p className="text-sm text-gray-500">{meta?.total || 0} PO tersimpan</p>
        </div>
        <div className="flex gap-2">
          <button
            className="btn btn-secondary"
            onClick={() => checkROPMutation.mutate()}
            disabled={checkROPMutation.isPending}
          >
            <RefreshCw size={14} className={checkROPMutation.isPending ? 'animate-spin' : ''} />
            Cek ROP
          </button>
          <button className="btn-primary" onClick={() => setShowForm(true)}>
            <Plus size={16} /> Buat PO
          </button>
        </div>
      </div>

      {/* Filter */}
      <div className="card mb-4">
        <div className="flex gap-3">
          <select className="form-select w-52" value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
            <option value="">Semua Status</option>
            {Object.entries(statusConfig).map(([v, cfg]) => (
              <option key={v} value={v}>{cfg.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="card p-0">
        <DataTable
          columns={columns} data={orders} loading={isLoading}
          meta={meta} onPageChange={setPage} emptyText="Belum ada purchase order"
        />
      </div>

      {/* ─── Create PO Modal ─── */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-100 flex items-center justify-center">
                  <ShoppingBag size={16} className="text-blue-600" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900">Buat Purchase Order Baru</h3>
                  <p className="text-xs text-gray-400">Status awal: Draft</p>
                </div>
              </div>
              <button onClick={closeForm} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit(d => createMutation.mutate(d))} className="flex flex-col flex-1 overflow-hidden">
              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
                {/* Header Info */}
                <div>
                  <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                    <Building2 size={10} /> Informasi PO
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="col-span-2">
                      <label className="form-label">Vendor *</label>
                      <select
                        className={`form-select ${errors.vendorId ? 'border-red-400' : ''}`}
                        {...register('vendorId', { required: 'Pilih vendor' })}
                      >
                        <option value="">— Pilih vendor —</option>
                        {vendors.map((v: any) => (
                          <option key={v.id} value={v.id}>{v.name} ({v.code})</option>
                        ))}
                      </select>
                      {errors.vendorId && <p className="form-error">{errors.vendorId.message}</p>}
                    </div>
                    <div>
                      <label className="form-label">Tanggal PO *</label>
                      <input type="date" className="form-input" {...register('orderDate', { required: true })} />
                    </div>
                    <div>
                      <label className="form-label">Expected Delivery</label>
                      <input type="date" className="form-input" {...register('expectedDelivery')} />
                    </div>
                    <div>
                      <label className="form-label">Gudang Tujuan *</label>
                      <select
                        className={`form-select ${errors.warehouseId ? 'border-red-400' : ''}`}
                        {...register('warehouseId', { required: 'Pilih gudang' })}
                      >
                        <option value="">— Pilih gudang —</option>
                        {warehouses.map((w: any) => (
                          <option key={w.id} value={w.id}>{w.name} ({w.code})</option>
                        ))}
                      </select>
                      {errors.warehouseId && <p className="form-error">{errors.warehouseId.message}</p>}
                    </div>
                    <div>
                      <label className="form-label">Catatan</label>
                      <input
                        className="form-input"
                        placeholder="Keterangan tambahan"
                        {...register('notes')}
                      />
                    </div>
                  </div>
                </div>

                <div className="border-t border-gray-100" />

                {/* Line Items */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wide flex items-center gap-1.5">
                      <Package size={10} /> Item yang Dipesan
                    </p>
                    <button
                      type="button"
                      className="flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition-colors"
                      onClick={() => append({ productId: '', quantity: 1, unitPrice: 0, notes: '' })}
                    >
                      <Plus size={12} /> Tambah Item
                    </button>
                  </div>

                  <div className="space-y-3">
                    {fields.map((field, index) => {
                      const item = watchItems[index] || {};
                      const total = lineTotal(item as POLineForm);
                      return (
                        <div key={field.id} className="bg-gray-50 border border-gray-100 rounded-xl p-3">
                          <div className="flex items-start gap-2">
                            <span className="w-6 h-6 rounded-lg bg-blue-100 text-blue-700 text-[10px] font-bold flex items-center justify-center flex-shrink-0 mt-1">
                              {index + 1}
                            </span>
                            <div className="flex-1 grid grid-cols-12 gap-2">
                              {/* Product */}
                              <div className="col-span-5">
                                <label className="text-[10px] text-gray-500 font-medium">Produk *</label>
                                <select
                                  className={`form-select text-xs mt-0.5 ${errors.items?.[index]?.productId ? 'border-red-400' : ''}`}
                                  {...register(`items.${index}.productId`, { required: true })}
                                  onChange={e => {
                                    register(`items.${index}.productId`).onChange(e);
                                    onProductSelect(index, e.target.value);
                                  }}
                                >
                                  <option value="">— Pilih produk —</option>
                                  {products.map((p: any) => (
                                    <option key={p.id} value={p.id}>{p.name} ({p.code})</option>
                                  ))}
                                </select>
                              </div>
                              {/* Qty */}
                              <div className="col-span-2">
                                <label className="text-[10px] text-gray-500 font-medium">Qty *</label>
                                <input
                                  type="number" min={1}
                                  className="form-input text-xs mt-0.5"
                                  {...register(`items.${index}.quantity`, { valueAsNumber: true, min: 1 })}
                                />
                              </div>
                              {/* Unit Price */}
                              <div className="col-span-3">
                                <label className="text-[10px] text-gray-500 font-medium">Harga Beli (Rp)</label>
                                <input
                                  type="number" min={0}
                                  className="form-input text-xs mt-0.5"
                                  {...register(`items.${index}.unitPrice`, { valueAsNumber: true })}
                                />
                              </div>
                              {/* Notes */}
                              <div className="col-span-2">
                                <label className="text-[10px] text-gray-500 font-medium">Ket.</label>
                                <input
                                  className="form-input text-xs mt-0.5"
                                  placeholder="—"
                                  {...register(`items.${index}.notes`)}
                                />
                              </div>
                            </div>
                            {fields.length > 1 && (
                              <button
                                type="button" onClick={() => remove(index)}
                                className="p-1.5 rounded-lg hover:bg-red-50 text-red-400 hover:text-red-600 transition-colors flex-shrink-0 mt-1"
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                          <div className="mt-2 flex justify-end">
                            <span className="text-xs text-gray-500">Subtotal: </span>
                            <span className="text-xs font-bold text-gray-800 ml-1">
                              Rp {total.toLocaleString('id-ID')}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Grand Total */}
                  <div className="mt-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-xl p-4 flex items-center justify-between">
                    <div>
                      <p className="text-xs text-blue-600 font-medium">{fields.length} item produk</p>
                      <p className="font-bold text-blue-800">Total Nilai PO</p>
                    </div>
                    <p className="text-2xl font-bold text-blue-800">
                      Rp {grandTotal.toLocaleString('id-ID')}
                    </p>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="flex gap-3 px-6 py-4 border-t border-gray-100 flex-shrink-0">
                <button type="button" className="btn btn-secondary flex-1" onClick={closeForm}>
                  Batal
                </button>
                <button
                  type="submit"
                  className="btn flex-1 bg-blue-600 hover:bg-blue-700 text-white focus:ring-blue-500"
                  disabled={createMutation.isPending}
                >
                  <ShoppingBag size={15} />
                  {createMutation.isPending ? 'Menyimpan...' : 'Buat Purchase Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Approve Confirm Dialog */}
      <ConfirmDialog
        open={!!approveTarget}
        title="Setujui Purchase Order?"
        message={`PO ${approveTarget?.poNo} akan disetujui dan dikirimkan ke vendor. Pastikan semua item dan harga sudah benar.`}
        variant="success"
        confirmText="Ya, Setujui PO"
        loading={approveMutation.isPending}
        onConfirm={() => approveTarget && approveMutation.mutate(approveTarget.id)}
        onCancel={() => setApproveTarget(null)}
      />
    </div>
  );
}
