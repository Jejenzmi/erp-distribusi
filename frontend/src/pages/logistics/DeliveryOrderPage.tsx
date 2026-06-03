import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { logisticsApi } from '../../api/client';
import DataTable from '../../components/ui/DataTable';
import { Truck, MapPin, CheckCircle, Eye, X, Camera } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { useForm } from 'react-hook-form';
import Can from '../../components/ui/Can';

const statusConfig: Record<string, { badge: string; label: string }> = {
  DRAFT:             { badge: 'badge-gray',   label: 'Draft' },
  ASSIGNED:          { badge: 'badge-blue',   label: 'Diassign' },
  IN_TRANSIT:        { badge: 'badge-yellow', label: 'Dalam Perjalanan' },
  PARTIAL_DELIVERED: { badge: 'badge-yellow', label: 'Sebagian Terkirim' },
  DELIVERED:         { badge: 'badge-green',  label: 'Terkirim' },
  FAILED:            { badge: 'badge-red',    label: 'Gagal' },
  RETURNED:          { badge: 'badge-red',    label: 'Dikembalikan' },
};

export default function DeliveryOrderPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [podDOId, setPodDOId] = useState<string | null>(null);
  const [selectedDO, setSelectedDO] = useState<any>(null);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['delivery-orders', page, status],
    queryFn: () => logisticsApi.getDOs({ page, limit: 20, status }),
  });

  const dos = data?.data?.data || [];
  const meta = data?.data?.meta;

  const { register, handleSubmit, reset } = useForm({
    defaultValues: { receiverName: '', receiverTitle: '', notes: '' }
  });

  const podMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => logisticsApi.createPOD(id, data),
    onSuccess: () => { toast.success('POD berhasil dicatat — barang terkirim!'); qc.invalidateQueries({ queryKey: ['delivery-orders'] }); setPodDOId(null); reset(); },
  });

  const columns = [
    { key: 'doNo', header: 'No. DO', render: (r: any) => <span className="font-mono font-semibold text-primary-600">{r.doNo}</span> },
    {
      key: 'customer', header: 'Pelanggan & Alamat',
      render: (r: any) => (
        <div>
          <p className="font-medium">{r.customer?.name}</p>
          <p className="text-xs text-gray-400 flex items-center gap-1"><MapPin size={10} />{r.deliveryAddress?.substring(0, 40)}...</p>
        </div>
      ),
    },
    {
      key: 'trip', header: 'Trip / Driver',
      render: (r: any) => r.trip ? (
        <div>
          <p className="text-sm font-medium">{r.trip?.vehicle?.plateNumber}</p>
          <p className="text-xs text-gray-400">{r.trip?.driver?.fullName}</p>
        </div>
      ) : <span className="text-gray-300 text-xs">Belum diassign</span>,
    },
    { key: 'items', header: 'Item', render: (r: any) => <span className="badge badge-gray">{r._count?.items || 0} item</span> },
    { key: 'scheduledDate', header: 'Jadwal Kirim', render: (r: any) => format(new Date(r.scheduledDate), 'dd MMM yyyy', { locale: id }) },
    { key: 'actualDate', header: 'Tgl Terkirim', render: (r: any) => r.actualDate ? format(new Date(r.actualDate), 'dd MMM yyyy', { locale: id }) : '-' },
    { key: 'pod', header: 'POD', render: (r: any) => r.pod ? <span className="badge badge-green flex items-center gap-1 w-fit"><CheckCircle size={10} />Ada</span> : <span className="badge badge-gray">Belum</span> },
    { key: 'status', header: 'Status', render: (r: any) => { const cfg = statusConfig[r.status] || { badge: 'badge-gray', label: r.status }; return <span className={`badge ${cfg.badge}`}>{cfg.label}</span>; } },
    {
      key: 'actions', header: '',
      render: (r: any) => (
        <div className="flex gap-1">
          <button onClick={() => setSelectedDO(r)} className="p-1.5 rounded-lg hover:bg-primary-50 text-primary-600"><Eye size={14} /></button>
          {!r.pod && !['DELIVERED', 'RETURNED', 'FAILED'].includes(r.status) && (
            <Can module="logistics" action="edit">
              <button onClick={() => setPodDOId(r.id)} className="p-1.5 rounded-lg hover:bg-green-50 text-green-600" title="Catat POD (stok keluar + HPP)">
                <Camera size={14} />
              </button>
            </Can>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Delivery Order</h1><p className="text-sm text-gray-500">Kelola pengiriman & Proof of Delivery digital</p></div>
      </div>

      <div className="card mb-4">
        <div className="flex gap-3">
          <select className="form-select w-48" value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
            <option value="">Semua Status</option>
            {Object.entries(statusConfig).map(([v, c]) => <option key={v} value={v}>{c.label}</option>)}
          </select>
        </div>
      </div>

      <div className="card p-0">
        <DataTable columns={columns} data={dos} loading={isLoading} meta={meta} onPageChange={setPage} emptyText="Belum ada delivery order" />
      </div>

      {/* POD Modal */}
      {podDOId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b">
              <h3 className="flex items-center gap-2"><Camera size={18} className="text-green-600" /> Catat Proof of Delivery</h3>
              <button onClick={() => { setPodDOId(null); reset(); }}><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit(d => podMutation.mutate({ id: podDOId, data: d }))} className="p-5 space-y-4">
              <div>
                <label className="form-label">Nama Penerima *</label>
                <input className="form-input" placeholder="Nama penerima di lokasi" {...register('receiverName', { required: true })} />
              </div>
              <div>
                <label className="form-label">Jabatan Penerima</label>
                <input className="form-input" placeholder="Kasir, Gudang, Owner, dll." {...register('receiverTitle')} />
              </div>
              <div>
                <label className="form-label">Catatan</label>
                <input className="form-input" placeholder="Kondisi barang, keterangan khusus" {...register('notes')} />
              </div>
              <p className="text-xs text-gray-400 bg-gray-50 p-3 rounded-lg">
                📍 Koordinat GPS dan foto tanda tangan akan direkam oleh aplikasi driver secara otomatis.
              </p>
              <div className="flex gap-3">
                <button type="button" className="btn btn-secondary flex-1" onClick={() => { setPodDOId(null); reset(); }}>Batal</button>
                <button type="submit" className="btn-success flex-1" disabled={podMutation.isPending}>
                  {podMutation.isPending ? 'Menyimpan...' : '✓ Konfirmasi Terkirim'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Panel */}
      {selectedDO && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/30" onClick={() => setSelectedDO(null)} />
          <div className="w-full max-w-sm bg-white shadow-2xl overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b"><h3>Detail DO</h3><button onClick={() => setSelectedDO(null)}><X size={18} /></button></div>
            <div className="p-5 space-y-3">
              <div className="grid grid-cols-2 gap-3 text-sm">
                {[
                  ['No. DO', selectedDO.doNo],
                  ['Pelanggan', selectedDO.customer?.name],
                  ['Alamat', selectedDO.deliveryAddress],
                  ['Jadwal', format(new Date(selectedDO.scheduledDate), 'dd MMM yyyy HH:mm', { locale: id })],
                  ['Status', selectedDO.status],
                  ['Item', `${selectedDO._count?.items || 0} produk`],
                ].map(([k, v]) => (
                  <div key={k} className="bg-gray-50 rounded-lg p-2.5">
                    <p className="text-xs text-gray-400">{k}</p>
                    <p className="font-medium text-gray-800 mt-0.5 text-sm">{v}</p>
                  </div>
                ))}
              </div>
              {selectedDO.pod && (
                <div className="border border-green-200 bg-green-50 rounded-xl p-4">
                  <p className="font-semibold text-sm text-green-700 flex items-center gap-2"><CheckCircle size={14} />POD Tersedia</p>
                  <p className="text-xs text-green-600 mt-1">Diterima oleh: <b>{selectedDO.pod.receiverName}</b></p>
                  {selectedDO.pod.receiverTitle && <p className="text-xs text-green-600">{selectedDO.pod.receiverTitle}</p>}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
