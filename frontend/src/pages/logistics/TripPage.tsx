import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { logisticsApi } from '../../api/client';
import DataTable from '../../components/ui/DataTable';
import { Play, Plus, Truck, User, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { useForm } from 'react-hook-form';

const statusConfig: Record<string, { badge: string; label: string }> = {
  PLANNED:    { badge: 'badge-gray',   label: 'Direncanakan' },
  IN_PROGRESS:{ badge: 'badge-yellow', label: 'Berjalan' },
  COMPLETED:  { badge: 'badge-green',  label: 'Selesai' },
  CANCELLED:  { badge: 'badge-red',    label: 'Dibatalkan' },
};

export default function TripPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [showForm, setShowForm] = useState(false);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['trips', page, status],
    queryFn: () => logisticsApi.getTrips({ page, limit: 20, status }),
  });
  const { data: vehiclesData } = useQuery({ queryKey: ['vehicles'], queryFn: logisticsApi.getVehicles });
  const { data: driversData } = useQuery({ queryKey: ['drivers'], queryFn: logisticsApi.getDrivers });
  const { data: dosData } = useQuery({ queryKey: ['dos-unassigned'], queryFn: () => logisticsApi.getDOs({ status: 'DRAFT', limit: 50 }) });

  const trips = data?.data?.data || [];
  const meta = data?.data?.meta;
  const vehicles = vehiclesData?.data?.data || [];
  const drivers = driversData?.data?.data || [];
  const availableDOs = dosData?.data?.data || [];

  const startMutation = useMutation({
    mutationFn: (id: string) => logisticsApi.startTrip(id),
    onSuccess: () => { toast.success('Trip dimulai — driver dalam perjalanan'); qc.invalidateQueries({ queryKey: ['trips'] }); },
  });

  const { register, handleSubmit, reset } = useForm({ defaultValues: { vehicleId: '', driverId: '', plannedDate: '', doIds: [] as string[] } });

  const createMutation = useMutation({
    mutationFn: (d: any) => logisticsApi.createTrip(d),
    onSuccess: () => { toast.success('Trip dibuat'); qc.invalidateQueries({ queryKey: ['trips'] }); setShowForm(false); reset(); },
  });

  const columns = [
    { key: 'tripNo', header: 'No. Trip', render: (r: any) => <span className="font-mono font-semibold text-primary-600">{r.tripNo}</span> },
    {
      key: 'vehicle', header: 'Armada',
      render: (r: any) => (
        <div className="flex items-center gap-2">
          <Truck size={14} className="text-gray-400" />
          <div>
            <p className="font-medium text-sm">{r.vehicle?.plateNumber}</p>
            <p className="text-xs text-gray-400">{r.vehicle?.type} · {r.vehicle?.brand}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'driver', header: 'Driver',
      render: (r: any) => (
        <div className="flex items-center gap-2">
          <User size={14} className="text-gray-400" />
          <div>
            <p className="font-medium text-sm">{r.driver?.fullName}</p>
            <p className="text-xs text-gray-400">{r.driver?.phone}</p>
          </div>
        </div>
      ),
    },
    { key: 'dos', header: 'DO', render: (r: any) => <span className="badge badge-blue">{r._count?.deliveryOrders || 0} DO</span> },
    {
      key: 'capacity', header: 'Tonase / Volume',
      render: (r: any) => (
        <div className="text-xs">
          {r.totalWeightKg ? <p>{r.totalWeightKg?.toFixed(1)} kg</p> : null}
          {r.totalVolumeM3 ? <p className="text-gray-400">{r.totalVolumeM3?.toFixed(2)} m³</p> : null}
          {!r.totalWeightKg && !r.totalVolumeM3 && <span className="text-gray-300">-</span>}
        </div>
      ),
    },
    { key: 'plannedDate', header: 'Jadwal', render: (r: any) => format(new Date(r.plannedDate), 'dd MMM yyyy', { locale: id }) },
    { key: 'status', header: 'Status', render: (r: any) => { const cfg = statusConfig[r.status] || { badge: 'badge-gray', label: r.status }; return <span className={`badge ${cfg.badge}`}>{cfg.label}</span>; } },
    {
      key: 'actions', header: '',
      render: (r: any) => r.status === 'PLANNED' ? (
        <button className="btn btn-success btn-sm" onClick={() => startMutation.mutate(r.id)} disabled={startMutation.isPending}>
          <Play size={12} /> Mulai
        </button>
      ) : null,
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Trip Planning</h1><p className="text-sm text-gray-500">Rencanakan & kelola rute pengiriman armada</p></div>
        <button className="btn-primary" onClick={() => setShowForm(true)}><Plus size={16} /> Buat Trip</button>
      </div>

      <div className="card mb-4">
        <div className="flex gap-3">
          <select className="form-select w-44" value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
            <option value="">Semua Status</option>
            {Object.entries(statusConfig).map(([v, c]) => <option key={v} value={v}>{c.label}</option>)}
          </select>
        </div>
      </div>

      <div className="card p-0">
        <DataTable columns={columns} data={trips} loading={isLoading} meta={meta} onPageChange={setPage} emptyText="Belum ada trip" />
      </div>

      {/* Create Trip Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b">
              <h3 className="flex items-center gap-2"><Truck size={18} className="text-primary-600" /> Buat Trip Baru</h3>
              <button onClick={() => { setShowForm(false); reset(); }}><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit(d => createMutation.mutate(d))} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Kendaraan *</label>
                  <select className="form-select" {...register('vehicleId', { required: true })}>
                    <option value="">Pilih kendaraan</option>
                    {vehicles.map((v: any) => <option key={v.id} value={v.id}>{v.plateNumber} ({v.type})</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">Driver *</label>
                  <select className="form-select" {...register('driverId', { required: true })}>
                    <option value="">Pilih driver</option>
                    {drivers.map((d: any) => <option key={d.id} value={d.id}>{d.fullName}</option>)}
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="form-label">Tanggal Rencana *</label>
                  <input type="datetime-local" className="form-input" {...register('plannedDate', { required: true })} />
                </div>
              </div>
              <div>
                <label className="form-label">Bundel DO ke Trip ini ({availableDOs.length} DO tersedia)</label>
                <div className="max-h-36 overflow-y-auto border border-gray-200 rounded-lg divide-y">
                  {availableDOs.length === 0 ? (
                    <p className="text-center text-xs text-gray-400 py-4">Tidak ada DO berstatus DRAFT</p>
                  ) : availableDOs.map((d: any) => (
                    <label key={d.id} className="flex items-center gap-3 px-3 py-2 hover:bg-gray-50 cursor-pointer">
                      <input type="checkbox" value={d.id} {...register('doIds')} />
                      <div>
                        <p className="text-sm font-medium">{d.doNo}</p>
                        <p className="text-xs text-gray-400">{d.customer?.name} — {d.deliveryAddress?.substring(0, 30)}...</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" className="btn btn-secondary flex-1" onClick={() => { setShowForm(false); reset(); }}>Batal</button>
                <button type="submit" className="btn-primary flex-1" disabled={createMutation.isPending}>
                  {createMutation.isPending ? 'Membuat...' : 'Buat Trip'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
