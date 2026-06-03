import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { salesApi } from '../../api/client';
import DataTable from '../../components/ui/DataTable';
import Can from '../../components/ui/Can';
import AddressPicker, { AddressValue } from '../../components/ui/AddressPicker';
import { Plus, Search, X, Users, Eye, CreditCard, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';

const typeBadge: Record<string, string> = {
  RETAIL: 'badge-blue', WHOLESALE: 'badge-green', AGENT: 'badge-purple', DISTRIBUTOR: 'badge-yellow',
};
const creditStatusBadge: Record<string, string> = {
  NORMAL: 'badge-green', WARNING: 'badge-yellow', OVER_LIMIT: 'badge-red', BLOCKED: 'badge-red',
};

export default function CustomersPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [addr, setAddr] = useState<AddressValue | null>(null);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['customers', page, search, type],
    queryFn: () => salesApi.getCustomers({ page, limit: 20, search, type }),
  });

  const customers = data?.data?.data || [];
  const meta = data?.data?.meta;

  interface CustomerForm {
    code: string; name: string; type: string;
    contactPerson?: string; phone?: string; address?: string;
    city?: string; taxId?: string; creditLimit?: number; paymentTermDays?: number;
  }
  const { register, handleSubmit, reset, formState: { errors } } = useForm<CustomerForm>({
    defaultValues: { creditLimit: 5000000, paymentTermDays: 14, type: 'RETAIL' }
  });

  const createMutation = useMutation({
    mutationFn: (d: any) => salesApi.createCustomer(d),
    onSuccess: () => { toast.success('Pelanggan ditambahkan'); qc.invalidateQueries({ queryKey: ['customers'] }); setShowForm(false); reset(); setAddr(null); },
  });

  const columns = [
    {
      key: 'code', header: 'Kode',
      render: (r: any) => <span className="font-mono font-semibold text-primary-600">{r.code}</span>,
    },
    {
      key: 'name', header: 'Nama Pelanggan',
      render: (r: any) => (
        <div>
          <p className="font-medium">{r.name}</p>
          <p className="text-xs text-gray-400">{r.contactPerson || r.phone}</p>
        </div>
      ),
    },
    { key: 'type', header: 'Tipe', render: (r: any) => <span className={`badge ${typeBadge[r.type] || 'badge-gray'}`}>{r.type}</span> },
    { key: 'city', header: 'Kota', render: (r: any) => <span className="text-sm">{r.city || '-'}</span> },
    {
      key: 'credit', header: 'Limit Kredit',
      render: (r: any) => (
        <div className="text-right">
          <p className="font-semibold text-sm">Rp {(r.creditLimit || 0).toLocaleString('id-ID')}</p>
          {r.creditAccount && (
            <p className="text-xs text-gray-400">
              Terpakai: Rp {(r.creditAccount.usedCredit || 0).toLocaleString('id-ID')}
            </p>
          )}
        </div>
      ),
      className: 'text-right',
    },
    {
      key: 'creditStatus', header: 'Status Kredit',
      render: (r: any) => r.creditAccount
        ? <span className={`badge ${creditStatusBadge[r.creditAccount.status] || 'badge-gray'}`}>{r.creditAccount.status}</span>
        : <span className="text-gray-300 text-xs">Tidak ada</span>,
    },
    {
      key: 'paymentTerm', header: 'Termin',
      render: (r: any) => <span className="text-sm">{r.paymentTermDays} hari</span>,
    },
    {
      key: 'orders', header: 'SO',
      render: (r: any) => <span className="badge badge-gray">{r._count?.salesOrders || 0}</span>,
    },
    {
      key: 'actions', header: '',
      render: (r: any) => (
        <button onClick={() => setSelectedCustomer(r)} className="p-1.5 rounded-lg hover:bg-primary-50 text-primary-600">
          <Eye size={14} />
        </button>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Manajemen Pelanggan</h1>
          <p className="text-sm text-gray-500">{meta?.total || 0} pelanggan terdaftar</p>
        </div>
        <Can module="sales" action="create"><button className="btn-primary" onClick={() => setShowForm(true)}><Plus size={16} /> Tambah Pelanggan</button></Can>
      </div>

      <div className="card mb-4">
        <div className="flex flex-wrap gap-3">
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 flex-1 min-w-[200px]">
            <Search size={15} className="text-gray-400" />
            <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
              placeholder="Cari nama, kode, telepon..." className="bg-transparent text-sm outline-none w-full" />
            {search && <button onClick={() => setSearch('')}><X size={13} className="text-gray-400" /></button>}
          </div>
          <select className="form-select w-36" value={type} onChange={e => { setType(e.target.value); setPage(1); }}>
            <option value="">Semua Tipe</option>
            <option value="RETAIL">Retail</option>
            <option value="WHOLESALE">Wholesale</option>
            <option value="AGENT">Agen</option>
            <option value="DISTRIBUTOR">Distributor</option>
          </select>
        </div>
      </div>

      <div className="card p-0">
        <DataTable columns={columns} data={customers} loading={isLoading} meta={meta} onPageChange={setPage} emptyText="Belum ada pelanggan" />
      </div>

      {/* Detail Panel */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/30" onClick={() => setSelectedCustomer(null)} />
          <div className="w-full max-w-md bg-white shadow-2xl overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b">
              <h3>Detail Pelanggan</h3>
              <button onClick={() => setSelectedCustomer(null)}><X size={18} /></button>
            </div>
            <div className="p-5 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-primary-50 rounded-xl flex items-center justify-center">
                  <Users size={22} className="text-primary-600" />
                </div>
                <div>
                  <p className="font-semibold">{selectedCustomer.name}</p>
                  <p className="text-xs font-mono text-gray-400">{selectedCustomer.code}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                {[
                  ['Tipe', selectedCustomer.type],
                  ['Kontak', selectedCustomer.contactPerson || '-'],
                  ['Telepon', selectedCustomer.phone || '-'],
                  ['Email', selectedCustomer.email || '-'],
                  ['Alamat', selectedCustomer.address || '-'],
                  ['Kota', selectedCustomer.city || '-'],
                  ['Termin Bayar', `${selectedCustomer.paymentTermDays} hari`],
                  ['Total SO', `${selectedCustomer._count?.salesOrders || 0} order`],
                ].map(([k, v]) => (
                  <div key={k} className="bg-gray-50 rounded-lg p-2.5">
                    <p className="text-xs text-gray-400">{k}</p>
                    <p className="font-medium text-gray-800 mt-0.5 text-sm truncate">{v}</p>
                  </div>
                ))}
              </div>
              {selectedCustomer.creditAccount && (
                <div className="border border-gray-100 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <CreditCard size={16} className="text-primary-600" />
                    <p className="font-semibold text-sm">Informasi Kredit</p>
                    <span className={`badge ml-auto ${creditStatusBadge[selectedCustomer.creditAccount.status] || 'badge-gray'}`}>
                      {selectedCustomer.creditAccount.status}
                    </span>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Limit Kredit</span>
                      <span className="font-semibold">Rp {(selectedCustomer.creditAccount.creditLimit || 0).toLocaleString('id-ID')}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Terpakai</span>
                      <span className="font-semibold text-red-600">Rp {(selectedCustomer.creditAccount.usedCredit || 0).toLocaleString('id-ID')}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Tersedia</span>
                      <span className="font-semibold text-green-600">Rp {(selectedCustomer.creditAccount.availableCredit || 0).toLocaleString('id-ID')}</span>
                    </div>
                    <div className="mt-2">
                      <div className="w-full bg-gray-100 rounded-full h-2">
                        <div className="bg-primary-500 h-2 rounded-full transition-all"
                          style={{ width: `${Math.min(100, (selectedCustomer.creditAccount.usedCredit / selectedCustomer.creditAccount.creditLimit) * 100)}%` }} />
                      </div>
                      <p className="text-xs text-gray-400 mt-1">
                        {((selectedCustomer.creditAccount.usedCredit / selectedCustomer.creditAccount.creditLimit) * 100).toFixed(1)}% terpakai
                      </p>
                    </div>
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
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b">
              <h3>Tambah Pelanggan</h3>
              <button onClick={() => { setShowForm(false); reset(); }}><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit(d => createMutation.mutate({ ...d, address: addr?.full || d.address, city: addr?.regencyName || d.city, province: addr?.provinceName }))} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Kode *</label>
                  <input className="form-input" placeholder="CST-XXX" {...register('code', { required: true })} />
                </div>
                <div>
                  <label className="form-label">Tipe *</label>
                  <select className="form-select" {...register('type', { required: true })}>
                    <option value="RETAIL">Retail</option>
                    <option value="WHOLESALE">Wholesale</option>
                    <option value="AGENT">Agen</option>
                    <option value="DISTRIBUTOR">Distributor</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="form-label">Nama Pelanggan *</label>
                  <input className="form-input" {...register('name', { required: true })} />
                </div>
                <div>
                  <label className="form-label">Kontak Person</label>
                  <input className="form-input" {...register('contactPerson')} />
                </div>
                <div>
                  <label className="form-label">Telepon</label>
                  <input className="form-input" {...register('phone')} />
                </div>
                <div className="col-span-2 border-t pt-3">
                  <label className="form-label mb-2 block">Alamat (Wilayah Indonesia)</label>
                  <AddressPicker onChange={setAddr} />
                </div>
                <div className="col-span-2">
                  <label className="form-label">NPWP</label>
                  <input className="form-input" {...register('taxId')} />
                </div>
                <div>
                  <label className="form-label">Limit Kredit (Rp)</label>
                  <input type="number" className="form-input" {...register('creditLimit', { valueAsNumber: true })} />
                </div>
                <div>
                  <label className="form-label">Termin Bayar (hari)</label>
                  <input type="number" className="form-input" {...register('paymentTermDays', { valueAsNumber: true })} />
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
