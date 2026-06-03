import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { inventoryApi, masterApi, productApi } from '../../api/client';
import DataTable from '../../components/ui/DataTable';
import { Plus, X, ClipboardList } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

const statusBadge: Record<string, string> = { DRAFT: 'badge-gray', IN_PROGRESS: 'badge-yellow', COMPLETED: 'badge-green' };
const statusLabel: Record<string, string> = { DRAFT: 'Draft', IN_PROGRESS: 'Sedang Berjalan', COMPLETED: 'Selesai' };

export default function CycleCountPage() {
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [selectedWH, setSelectedWH] = useState('');
  const [selectedABC, setSelectedABC] = useState('A');
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['cycle-counts', page],
    queryFn: () => inventoryApi.getCycleCounts({ page, limit: 20 }),
  });
  const { data: whData } = useQuery({ queryKey: ['warehouses'], queryFn: () => masterApi.getWarehouses() });
  const { data: productsData } = useQuery({ queryKey: ['products-all'], queryFn: () => productApi.list({ limit: 200 }) });

  const counts = data?.data?.data || [];
  const meta = data?.data?.meta;
  const warehouses = whData?.data?.data || [];
  const products = productsData?.data?.data || [];

  const createMutation = useMutation({
    mutationFn: (d: any) => inventoryApi.createCycleCount(d),
    onSuccess: () => { toast.success('Cycle count dibuat'); qc.invalidateQueries({ queryKey: ['cycle-counts'] }); setShowForm(false); },
  });

  const columns = [
    { key: 'countingNo', header: 'No. Opname', render: (r: any) => <span className="font-mono font-semibold text-primary-600">{r.countingNo}</span> },
    { key: 'warehouse', header: 'Gudang', render: (r: any) => <span>{r.warehouse?.name}</span> },
    { key: 'abcClass', header: 'Kelas ABC', render: (r: any) => r.abcClass ? <span className="badge badge-blue">{r.abcClass}</span> : <span className="text-gray-300">-</span> },
    { key: 'items', header: 'Jumlah Item', render: (r: any) => <span className="badge badge-gray">{r._count?.items || 0} item</span> },
    { key: 'countedBy', header: 'Petugas', render: (r: any) => <span className="text-sm">{r.countedBy?.fullName}</span> },
    { key: 'countingDate', header: 'Tanggal', render: (r: any) => format(new Date(r.countingDate), 'dd MMM yyyy', { locale: id }) },
    { key: 'status', header: 'Status', render: (r: any) => <span className={`badge ${statusBadge[r.status] || 'badge-gray'}`}>{statusLabel[r.status] || r.status}</span> },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Cycle Count / Opname</h1>
          <p className="text-sm text-gray-500">Stock opname parsial berdasarkan klasifikasi ABC</p>
        </div>
        <button className="btn-primary" onClick={() => setShowForm(true)}><Plus size={16} /> Buat Opname</button>
      </div>

      {/* ABC Info */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { cls: 'A', color: 'bg-red-50 border-red-200 text-red-700', desc: 'Produk bernilai tinggi — opname setiap minggu' },
          { cls: 'B', color: 'bg-yellow-50 border-yellow-200 text-yellow-700', desc: 'Produk menengah — opname setiap bulan' },
          { cls: 'C', color: 'bg-green-50 border-green-200 text-green-700', desc: 'Produk bernilai rendah — opname per kuartal' },
        ].map(item => (
          <div key={item.cls} className={`p-3 rounded-xl border ${item.color}`}>
            <p className="font-bold text-lg">Kelas {item.cls}</p>
            <p className="text-xs mt-0.5">{item.desc}</p>
          </div>
        ))}
      </div>

      <div className="card p-0">
        <DataTable columns={columns} data={counts} loading={isLoading} meta={meta} onPageChange={setPage} emptyText="Belum ada cycle count" />
      </div>

      {/* Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
            <div className="flex items-center justify-between p-5 border-b">
              <h3 className="flex items-center gap-2"><ClipboardList size={18} className="text-primary-600" /> Buat Cycle Count</h3>
              <button onClick={() => setShowForm(false)}><X size={18} /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="form-label">Gudang *</label>
                <select className="form-select" value={selectedWH} onChange={e => setSelectedWH(e.target.value)}>
                  <option value="">Pilih gudang</option>
                  {warehouses.map((w: any) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Kelas ABC</label>
                <div className="flex gap-2">
                  {['A', 'B', 'C'].map(c => (
                    <button key={c} type="button"
                      className={`flex-1 py-2 rounded-lg font-semibold text-sm border transition-all ${selectedABC === c ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
                      onClick={() => setSelectedABC(c)}>
                      Kelas {c}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="form-label">Produk yang Dihitung ({products.length} tersedia)</label>
                <p className="text-xs text-gray-400">Sistem akan mengambil stok saat ini sebagai referensi</p>
              </div>
              <div className="flex gap-3 pt-2">
                <button className="btn btn-secondary flex-1" onClick={() => setShowForm(false)}>Batal</button>
                <button className="btn-primary flex-1" disabled={!selectedWH || createMutation.isPending}
                  onClick={() => createMutation.mutate({ warehouseId: selectedWH, abcClass: selectedABC, productIds: products.map((p: any) => p.id) })}>
                  {createMutation.isPending ? 'Membuat...' : 'Buat Opname'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
