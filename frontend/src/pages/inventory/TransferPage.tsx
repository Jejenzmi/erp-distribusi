import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { inventoryApi, masterApi, productApi } from '../../api/client';
import DataTable from '../../components/ui/DataTable';
import { Plus, CheckCircle, X, Truck, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { useForm, useFieldArray } from 'react-hook-form';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

const statusBadge: Record<string, string> = {
  DRAFT: 'badge-gray', APPROVED: 'badge-blue', IN_TRANSIT: 'badge-yellow',
  RECEIVED: 'badge-green', COMPLETED: 'badge-green', CANCELLED: 'badge-red',
};
const statusLabel: Record<string, string> = {
  DRAFT: 'Draft', APPROVED: 'Disetujui', IN_TRANSIT: 'Dalam Perjalanan',
  RECEIVED: 'Diterima', COMPLETED: 'Selesai', CANCELLED: 'Dibatalkan',
};

export default function TransferPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [showForm, setShowForm] = useState(false);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['transfers', page, status],
    queryFn: () => inventoryApi.getTransfers({ page, limit: 20, status }),
  });
  const { data: warehousesData } = useQuery({ queryKey: ['warehouses'], queryFn: () => masterApi.getWarehouses() });
  const { data: companiesData } = useQuery({ queryKey: ['companies'], queryFn: masterApi.getCompanies });
  const { data: productsData } = useQuery({ queryKey: ['products-all'], queryFn: () => productApi.list({ limit: 200 }) });

  const transfers = data?.data?.data || [];
  const meta = data?.data?.meta;
  const warehouses = warehousesData?.data?.data || [];
  const companies = companiesData?.data?.data || [];
  const products = productsData?.data?.data || [];

  const approveMutation = useMutation({
    mutationFn: (id: string) => inventoryApi.approveTransfer(id),
    onSuccess: () => { toast.success('Transfer disetujui'); qc.invalidateQueries({ queryKey: ['transfers'] }); },
  });

  const { register, control, handleSubmit, reset } = useForm({
    defaultValues: { fromCompanyId: '', toCompanyId: '', fromWarehouseId: '', toWarehouseId: '', reason: '', items: [{ productId: '', requestQty: 1, uomId: 'PCS' }] }
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'items' });

  const createMutation = useMutation({
    mutationFn: (d: any) => inventoryApi.createTransfer(d),
    onSuccess: () => { toast.success('Transfer berhasil dibuat'); qc.invalidateQueries({ queryKey: ['transfers'] }); setShowForm(false); reset(); },
  });

  const columns = [
    { key: 'transferNo', header: 'No. Transfer', render: (row: any) => <span className="font-mono font-semibold text-primary-600">{row.transferNo}</span> },
    {
      key: 'route', header: 'Rute Transfer',
      render: (row: any) => (
        <div className="flex items-center gap-2 text-sm">
          <div className="text-center">
            <p className="font-medium">{row.fromCompany?.code}</p>
            <p className="text-xs text-gray-400">{row.fromWarehouse?.name}</p>
          </div>
          <ArrowRight size={14} className="text-gray-400 flex-shrink-0" />
          <div className="text-center">
            <p className="font-medium">{row.toCompany?.code}</p>
            <p className="text-xs text-gray-400">{row.toWarehouse?.name}</p>
          </div>
        </div>
      ),
    },
    { key: 'items', header: 'Item', render: (row: any) => <span className="badge badge-gray">{row.items?.length || 0} item</span> },
    { key: 'createdBy', header: 'Dibuat Oleh', render: (row: any) => <span className="text-sm">{row.createdBy?.fullName}</span> },
    { key: 'createdAt', header: 'Tanggal', render: (row: any) => format(new Date(row.createdAt), 'dd MMM yyyy', { locale: id }) },
    { key: 'status', header: 'Status', render: (row: any) => <span className={`badge ${statusBadge[row.status] || 'badge-gray'}`}>{statusLabel[row.status] || row.status}</span> },
    {
      key: 'actions', header: '',
      render: (row: any) => row.status === 'DRAFT' ? (
        <button className="p-1.5 rounded-lg hover:bg-green-50 text-green-600" title="Setujui" onClick={() => approveMutation.mutate(row.id)}>
          <CheckCircle size={14} />
        </button>
      ) : null,
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Transfer Antar Cabang</h1>
          <p className="text-sm text-gray-500">Mutasi stok antar gudang & cabang</p>
        </div>
        <button className="btn-primary" onClick={() => setShowForm(true)}>
          <Plus size={16} /> Buat Transfer
        </button>
      </div>

      <div className="card mb-4">
        <div className="flex gap-3">
          <select className="form-select w-44" value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
            <option value="">Semua Status</option>
            {Object.entries(statusLabel).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
      </div>

      <div className="card p-0">
        <DataTable columns={columns} data={transfers} loading={isLoading} meta={meta} onPageChange={setPage} emptyText="Belum ada transfer stok" />
      </div>

      {/* Create Transfer Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b">
              <h3 className="flex items-center gap-2"><Truck size={18} className="text-primary-600" /> Buat Transfer Stok</h3>
              <button onClick={() => { setShowForm(false); reset(); }}><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit(d => createMutation.mutate(d))} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Dari Perusahaan</label>
                  <select className="form-select" {...register('fromCompanyId', { required: true })}>
                    <option value="">Pilih</option>
                    {companies.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">Ke Perusahaan</label>
                  <select className="form-select" {...register('toCompanyId', { required: true })}>
                    <option value="">Pilih</option>
                    {companies.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">Dari Gudang</label>
                  <select className="form-select" {...register('fromWarehouseId', { required: true })}>
                    <option value="">Pilih</option>
                    {warehouses.map((w: any) => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">Ke Gudang</label>
                  <select className="form-select" {...register('toWarehouseId', { required: true })}>
                    <option value="">Pilih</option>
                    {warehouses.map((w: any) => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="form-label">Alasan Transfer</label>
                  <input className="form-input" placeholder="Pemenuhan stok cabang, dll." {...register('reason')} />
                </div>
              </div>
              {/* Items */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="form-label mb-0">Item Transfer</label>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => append({ productId: '', requestQty: 1, uomId: 'PCS' })}>
                    <Plus size={12} /> Tambah Item
                  </button>
                </div>
                <div className="space-y-2">
                  {fields.map((field, idx) => (
                    <div key={field.id} className="flex gap-2 items-center bg-gray-50 rounded-lg p-2">
                      <select className="form-select flex-1 text-sm" {...register(`items.${idx}.productId`, { required: true })}>
                        <option value="">Pilih produk</option>
                        {products.map((p: any) => <option key={p.id} value={p.id}>{p.code} - {p.name}</option>)}
                      </select>
                      <input type="number" min={1} className="form-input w-24 text-sm" placeholder="Qty" {...register(`items.${idx}.requestQty`, { valueAsNumber: true, required: true })} />
                      <span className="text-xs text-gray-500 w-8">PCS</span>
                      {fields.length > 1 && (
                        <button type="button" onClick={() => remove(idx)} className="text-red-400 hover:text-red-600">
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" className="btn btn-secondary flex-1" onClick={() => { setShowForm(false); reset(); }}>Batal</button>
                <button type="submit" className="btn-primary flex-1" disabled={createMutation.isPending}>
                  {createMutation.isPending ? 'Menyimpan...' : 'Buat Transfer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
