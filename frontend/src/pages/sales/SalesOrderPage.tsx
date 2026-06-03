import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { salesApi, productApi, masterApi } from '../../api/client';
import DataTable from '../../components/ui/DataTable';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Can from '../../components/ui/Can';
import {
  Plus, Search, CheckCircle, XCircle, Eye, X,
  Trash2, ShoppingCart, User, Package,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { useCurrencyStore } from '../../store/currencyStore';
import { useForm, useFieldArray } from 'react-hook-form';

const statusConfig: Record<string, { label: string; badge: string }> = {
  DRAFT:      { label: 'Draft',         badge: 'badge-gray' },
  CONFIRMED:  { label: 'Dikonfirmasi',  badge: 'badge-blue' },
  PROCESSING: { label: 'Diproses',      badge: 'badge-yellow' },
  DELIVERED:  { label: 'Terkirim',      badge: 'badge-green' },
  INVOICED:   { label: 'Difakturkan',   badge: 'badge-purple' },
  COMPLETED:  { label: 'Selesai',       badge: 'badge-green' },
  CANCELLED:  { label: 'Dibatalkan',    badge: 'badge-red' },
};

const CHANNELS = ['DIRECT', 'DISTRIBUTOR', 'ONLINE', 'AGENT', 'RETAIL'];

interface SOLineForm {
  productId: string;
  quantity: number;
  unitPrice: number;
  discount: number;
}

interface SOForm {
  customerId: string;
  warehouseId: string;
  orderDate: string;
  expectedDelivery: string;
  channel: string;
  notes: string;
  items: SOLineForm[];
}

export default function SalesOrderPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [detailOrder, setDetailOrder] = useState<any>(null);
  const [confirmTarget, setConfirmTarget] = useState<{ id: string; soNo: string; action: 'confirm' | 'cancel' } | null>(null);
  const qc = useQueryClient();
  const { format: formatCurrency } = useCurrencyStore();

  // --- Queries ---
  const { data, isLoading } = useQuery({
    queryKey: ['sales-orders', page, search, status],
    queryFn: () => salesApi.getOrders({ page, limit: 20, search, status }),
  });
  const { data: customersData } = useQuery({
    queryKey: ['customers-all'],
    queryFn: () => salesApi.getCustomers({ limit: 200 }),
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

  const customers = customersData?.data?.data || [];
  const products = productsData?.data?.data || [];
  const warehouses = warehousesData?.data?.data || [];

  // --- Mutations ---
  const createMutation = useMutation({
    mutationFn: (d: SOForm) => salesApi.createOrder(d),
    onSuccess: () => {
      toast.success('Sales Order berhasil dibuat ✓');
      qc.invalidateQueries({ queryKey: ['sales-orders'] });
      closeForm();
    },
  });

  const confirmMutation = useMutation({
    mutationFn: (id: string) => salesApi.confirmOrder(id),
    onSuccess: () => {
      toast.success('Order dikonfirmasi ✓');
      qc.invalidateQueries({ queryKey: ['sales-orders'] });
      setConfirmTarget(null);
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => salesApi.cancelOrder(id),
    onSuccess: () => {
      toast.success('Order dibatalkan');
      qc.invalidateQueries({ queryKey: ['sales-orders'] });
      setConfirmTarget(null);
    },
  });

  // --- Form ---
  const today = new Date().toISOString().split('T')[0];
  const { register, control, handleSubmit, watch, reset, setValue, formState: { errors } } = useForm<SOForm>({
    defaultValues: {
      orderDate: today,
      expectedDelivery: '',
      channel: 'DIRECT',
      notes: '',
      items: [{ productId: '', quantity: 1, unitPrice: 0, discount: 0 }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'items' });
  const watchItems = watch('items');

  const lineTotal = (item: SOLineForm) => {
    const gross = (item.quantity || 0) * (item.unitPrice || 0);
    const disc = gross * ((item.discount || 0) / 100);
    return gross - disc;
  };
  const grandTotal = watchItems.reduce((s, item) => s + lineTotal(item), 0);

  const closeForm = () => {
    setShowForm(false);
    reset({
      orderDate: today, channel: 'DIRECT', notes: '', expectedDelivery: '',
      items: [{ productId: '', quantity: 1, unitPrice: 0, discount: 0 }],
    });
  };

  const onProductSelect = (index: number, productId: string) => {
    const product = products.find((p: any) => p.id === productId);
    if (product) setValue(`items.${index}.unitPrice`, product.listPrice || 0);
  };

  const orders = data?.data?.data || [];
  const meta = data?.data?.meta;

  const handleDialogConfirm = () => {
    if (!confirmTarget) return;
    if (confirmTarget.action === 'confirm') confirmMutation.mutate(confirmTarget.id);
    else cancelMutation.mutate(confirmTarget.id);
  };

  const columns = [
    {
      key: 'soNo', header: 'No. SO',
      render: (r: any) => <span className="font-mono font-bold text-primary-600 text-xs">{r.soNo}</span>,
    },
    {
      key: 'customer', header: 'Pelanggan',
      render: (r: any) => (
        <div>
          <p className="font-semibold text-sm">{r.customer?.name}</p>
          <p className="text-[11px] text-gray-400">{r.customer?.code}</p>
        </div>
      ),
    },
    {
      key: 'orderDate', header: 'Tanggal',
      render: (r: any) => (
        <span className="text-sm">{format(new Date(r.orderDate), 'dd MMM yyyy', { locale: id })}</span>
      ),
    },
    {
      key: 'channel', header: 'Channel',
      render: (r: any) => <span className="badge badge-blue text-[10px]">{r.channel}</span>,
    },
    {
      key: 'totalAmount', header: 'Total',
      render: (r: any) => <span className="font-bold text-sm">{formatCurrency(r.totalAmount || 0)}</span>,
      className: 'text-right',
    },
    {
      key: 'status', header: 'Status',
      render: (r: any) => {
        const cfg = statusConfig[r.status] || { label: r.status, badge: 'badge-gray' };
        return <span className={`badge ${cfg.badge}`}>{cfg.label}</span>;
      },
    },
    {
      key: 'actions', header: '',
      render: (r: any) => (
        <div className="flex items-center gap-1">
          <button
            className="p-1.5 rounded-lg hover:bg-primary-50 text-primary-500 transition-colors"
            title="Detail"
            onClick={() => setDetailOrder(r)}
          >
            <Eye size={14} />
          </button>
          {r.status === 'DRAFT' && (
            <button
              className="p-1.5 rounded-lg hover:bg-green-50 text-green-600 transition-colors"
              title="Konfirmasi"
              onClick={() => setConfirmTarget({ id: r.id, soNo: r.soNo, action: 'confirm' })}
            >
              <CheckCircle size={14} />
            </button>
          )}
          {['DRAFT', 'CONFIRMED'].includes(r.status) && (
            <button
              className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 transition-colors"
              title="Batalkan"
              onClick={() => setConfirmTarget({ id: r.id, soNo: r.soNo, action: 'cancel' })}
            >
              <XCircle size={14} />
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
          <h1 className="page-title">Sales Order</h1>
          <p className="text-sm text-gray-500">{meta?.total || 0} order tersimpan</p>
        </div>
        <Can module="sales" action="create">
          <button className="btn-primary" onClick={() => setShowForm(true)}>
            <Plus size={16} /> Buat SO Baru
          </button>
        </Can>
      </div>

      {/* Filter */}
      <div className="card mb-4">
        <div className="flex flex-wrap gap-3">
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 flex-1 min-w-[200px]">
            <Search size={15} className="text-gray-400" />
            <input
              type="text" placeholder="Cari No. SO atau pelanggan..."
              className="bg-transparent text-sm outline-none w-full"
              value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
            />
            {search && <button onClick={() => setSearch('')}><X size={13} className="text-gray-400" /></button>}
          </div>
          <select className="form-select w-48" value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
            <option value="">Semua Status</option>
            {Object.entries(statusConfig).map(([val, cfg]) => (
              <option key={val} value={val}>{cfg.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="card p-0">
        <DataTable
          columns={columns} data={orders} loading={isLoading}
          meta={meta} onPageChange={setPage} emptyText="Belum ada sales order"
        />
      </div>

      {/* ─── Detail Order Slide Panel ─── */}
      {detailOrder && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/30 backdrop-blur-sm" onClick={() => setDetailOrder(null)} />
          <div className="w-full max-w-md bg-white shadow-2xl overflow-y-auto flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gradient-to-r from-green-50 to-emerald-50">
              <div>
                <p className="font-mono font-bold text-primary-600">{detailOrder.soNo}</p>
                <p className="text-xs text-gray-500 mt-0.5">{detailOrder.customer?.name}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`badge ${statusConfig[detailOrder.status]?.badge || 'badge-gray'}`}>
                  {statusConfig[detailOrder.status]?.label || detailOrder.status}
                </span>
                <button onClick={() => setDetailOrder(null)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400">
                  <X size={16} />
                </button>
              </div>
            </div>
            <div className="p-5 space-y-4 flex-1">
              <div className="grid grid-cols-2 gap-2 text-sm">
                {[
                  ['Tanggal Order', format(new Date(detailOrder.orderDate), 'dd MMM yyyy', { locale: id })],
                  ['Channel', detailOrder.channel],
                  ['Pelanggan', detailOrder.customer?.name],
                  ['Gudang', detailOrder.warehouse?.name || '—'],
                  ['Exp. Delivery', detailOrder.expectedDelivery
                    ? format(new Date(detailOrder.expectedDelivery), 'dd MMM yyyy', { locale: id })
                    : '—'],
                  ['Catatan', detailOrder.notes || '—'],
                ].map(([k, v]) => (
                  <div key={k} className="bg-gray-50 rounded-xl p-2.5">
                    <p className="text-[10px] text-gray-400 font-medium">{k}</p>
                    <p className="text-sm font-semibold text-gray-800 mt-0.5 truncate">{v}</p>
                  </div>
                ))}
              </div>

              {/* Items */}
              {detailOrder.items && detailOrder.items.length > 0 && (
                <div>
                  <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wide mb-2">Detail Item</p>
                  <div className="space-y-2">
                    {detailOrder.items.map((item: any, i: number) => (
                      <div key={i} className="flex items-center justify-between bg-gray-50 rounded-xl p-3">
                        <div>
                          <p className="text-sm font-semibold text-gray-800">{item.product?.name || '—'}</p>
                          <p className="text-xs text-gray-400">{item.quantity} × Rp {(item.unitPrice || 0).toLocaleString('id-ID')}</p>
                        </div>
                        <p className="text-sm font-bold text-gray-900">Rp {(item.lineTotal || 0).toLocaleString('id-ID')}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-primary-50 border border-primary-100 rounded-xl p-4 flex items-center justify-between">
                <p className="font-semibold text-primary-700">Grand Total</p>
                <p className="text-xl font-bold text-primary-800">
                  {formatCurrency(detailOrder.totalAmount || 0)}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── Create SO Modal ─── */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-green-100 flex items-center justify-center">
                  <ShoppingCart size={16} className="text-green-600" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900">Buat Sales Order Baru</h3>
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
                    <User size={10} /> Informasi Order
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="col-span-2">
                      <label className="form-label">Pelanggan *</label>
                      <select
                        className={`form-select ${errors.customerId ? 'border-red-400' : ''}`}
                        {...register('customerId', { required: 'Pilih pelanggan' })}
                      >
                        <option value="">— Pilih pelanggan —</option>
                        {customers.map((c: any) => (
                          <option key={c.id} value={c.id}>{c.name} ({c.code})</option>
                        ))}
                      </select>
                      {errors.customerId && <p className="form-error">{errors.customerId.message}</p>}
                    </div>
                    <div>
                      <label className="form-label">Tanggal Order *</label>
                      <input type="date" className="form-input" {...register('orderDate', { required: true })} />
                    </div>
                    <div>
                      <label className="form-label">Target Pengiriman</label>
                      <input type="date" className="form-input" {...register('expectedDelivery')} />
                    </div>
                    <div>
                      <label className="form-label">Channel Penjualan *</label>
                      <select className="form-select" {...register('channel', { required: true })}>
                        {CHANNELS.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="form-label">Gudang Asal *</label>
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
                    <div className="col-span-2">
                      <label className="form-label">Catatan / Keterangan</label>
                      <textarea
                        rows={2} className="form-input resize-none"
                        placeholder="Instruksi khusus pengiriman, catatan untuk tim, dll."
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
                      <Package size={10} /> Item Produk
                    </p>
                    <button
                      type="button"
                      className="flex items-center gap-1.5 text-xs font-semibold text-primary-700 hover:text-primary-800 bg-primary-50 hover:bg-primary-100 px-3 py-1.5 rounded-lg transition-colors"
                      onClick={() => append({ productId: '', quantity: 1, unitPrice: 0, discount: 0 })}
                    >
                      <Plus size={12} /> Tambah Item
                    </button>
                  </div>

                  <div className="space-y-3">
                    {fields.map((field, index) => {
                      const item = watchItems[index] || {};
                      const total = lineTotal(item as SOLineForm);
                      return (
                        <div key={field.id} className="bg-gray-50 border border-gray-100 rounded-xl p-3">
                          <div className="flex items-start gap-2">
                            <span className="w-6 h-6 rounded-lg bg-primary-100 text-primary-700 text-[10px] font-bold flex items-center justify-center flex-shrink-0 mt-1">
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
                                <label className="text-[10px] text-gray-500 font-medium">Harga Satuan</label>
                                <input
                                  type="number" min={0}
                                  className="form-input text-xs mt-0.5"
                                  {...register(`items.${index}.unitPrice`, { valueAsNumber: true })}
                                />
                              </div>
                              {/* Discount */}
                              <div className="col-span-2">
                                <label className="text-[10px] text-gray-500 font-medium">Diskon %</label>
                                <input
                                  type="number" min={0} max={100}
                                  className="form-input text-xs mt-0.5"
                                  {...register(`items.${index}.discount`, { valueAsNumber: true })}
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
                          {/* Line total */}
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
                  <div className="mt-4 bg-gradient-to-r from-green-50 to-emerald-50 border border-green-100 rounded-xl p-4 flex items-center justify-between">
                    <div>
                      <p className="text-xs text-green-600 font-medium">{fields.length} item produk</p>
                      <p className="font-bold text-green-800">Grand Total</p>
                    </div>
                    <p className="text-2xl font-bold text-green-800">
                      Rp {grandTotal.toLocaleString('id-ID')}
                    </p>
                  </div>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex gap-3 px-6 py-4 border-t border-gray-100 flex-shrink-0">
                <button type="button" className="btn btn-secondary flex-1" onClick={closeForm}>
                  Batal
                </button>
                <button
                  type="submit"
                  className="btn flex-1 bg-green-600 hover:bg-green-700 text-white focus:ring-green-500"
                  disabled={createMutation.isPending}
                >
                  <ShoppingCart size={15} />
                  {createMutation.isPending ? 'Menyimpan...' : 'Buat Sales Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Dialog */}
      <ConfirmDialog
        open={!!confirmTarget}
        title={confirmTarget?.action === 'confirm' ? 'Konfirmasi Sales Order?' : 'Batalkan Sales Order?'}
        message={
          confirmTarget?.action === 'confirm'
            ? `Order ${confirmTarget?.soNo} akan dikonfirmasi dan masuk proses. Tindakan ini tidak dapat dibalik.`
            : `Order ${confirmTarget?.soNo} akan dibatalkan. Stok yang direservasi akan dikembalikan.`
        }
        variant={confirmTarget?.action === 'confirm' ? 'success' : 'danger'}
        confirmText={confirmTarget?.action === 'confirm' ? 'Ya, Konfirmasi' : 'Ya, Batalkan'}
        loading={confirmMutation.isPending || cancelMutation.isPending}
        onConfirm={handleDialogConfirm}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  );
}
