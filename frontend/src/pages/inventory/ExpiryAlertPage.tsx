import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { inventoryApi } from '../../api/client';
import DataTable from '../../components/ui/DataTable';
import { AlertTriangle, RefreshCw, CheckCircle, Scan } from 'lucide-react';
import toast from 'react-hot-toast';
import { format, differenceInDays } from 'date-fns';
import { id } from 'date-fns/locale';

const levelConfig = {
  CRITICAL: { badge: 'badge-red', label: '🔴 Kritis (< 30 hari)', bg: 'bg-red-50 border-red-200' },
  WARNING:  { badge: 'badge-yellow', label: '🟡 Peringatan (< 90 hari)', bg: 'bg-yellow-50 border-yellow-200' },
  INFO:     { badge: 'badge-blue', label: '🔵 Informasi (< 180 hari)', bg: 'bg-blue-50 border-blue-200' },
};

export default function ExpiryAlertPage() {
  const [page, setPage] = useState(1);
  const [alertLevel, setAlertLevel] = useState('');
  const [isResolved, setIsResolved] = useState('false');
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['expiry-alerts', page, alertLevel, isResolved],
    queryFn: () => inventoryApi.getExpiryAlerts({ page, limit: 25, alertLevel, isResolved }),
  });

  const scanMutation = useMutation({
    mutationFn: () => inventoryApi.scanExpiryAlerts(),
    onSuccess: (res) => { toast.success(res.data.message); qc.invalidateQueries({ queryKey: ['expiry-alerts'] }); },
  });

  const alerts = data?.data?.data || [];
  const meta = data?.data?.meta;

  // Hitung summary per level
  const critical = alerts.filter((a: any) => a.alertLevel === 'CRITICAL').length;
  const warning  = alerts.filter((a: any) => a.alertLevel === 'WARNING').length;
  const info     = alerts.filter((a: any) => a.alertLevel === 'INFO').length;

  const columns = [
    {
      key: 'level', header: 'Level',
      render: (r: any) => {
        const cfg = levelConfig[r.alertLevel as keyof typeof levelConfig] || levelConfig.INFO;
        return <span className={`badge ${cfg.badge}`}>{r.alertLevel}</span>;
      },
    },
    {
      key: 'product', header: 'Produk',
      render: (r: any) => (
        <div>
          <p className="font-medium">{r.product?.name}</p>
          <p className="text-xs font-mono text-gray-400">{r.product?.code}</p>
        </div>
      ),
    },
    {
      key: 'batch', header: 'Batch & Exp. Date',
      render: (r: any) => (
        <div>
          <p className="text-sm font-mono">{r.batch?.batchNumber}</p>
          <p className="text-xs text-red-500 font-medium">
            {format(new Date(r.expiryDate), 'dd MMM yyyy', { locale: id })}
          </p>
        </div>
      ),
    },
    {
      key: 'daysToExpiry', header: 'Sisa Hari',
      render: (r: any) => {
        const days = differenceInDays(new Date(r.expiryDate), new Date());
        return (
          <span className={`font-bold text-sm ${days <= 30 ? 'text-red-600' : days <= 90 ? 'text-yellow-600' : 'text-blue-600'}`}>
            {days <= 0 ? 'KADALUARSA' : `${days} hari`}
          </span>
        );
      },
      className: 'text-center',
    },
    {
      key: 'quantity', header: 'Qty Terdampak',
      render: (r: any) => <span className="font-semibold">{r.quantity?.toLocaleString('id-ID')}</span>,
      className: 'text-right',
    },
    {
      key: 'isResolved', header: 'Status',
      render: (r: any) => r.isResolved
        ? <span className="badge badge-green flex items-center gap-1 w-fit"><CheckCircle size={11} /> Selesai</span>
        : <span className="badge badge-red">Aktif</span>,
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Expiry Alert</h1>
          <p className="text-sm text-gray-500">Pantau stok yang mendekati/melewati masa kedaluwarsa</p>
        </div>
        <button className="btn-primary" onClick={() => scanMutation.mutate()} disabled={scanMutation.isPending}>
          <Scan size={16} className={scanMutation.isPending ? 'animate-pulse' : ''} />
          {scanMutation.isPending ? 'Memindai...' : 'Scan Otomatis'}
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { key: 'CRITICAL', count: critical, cfg: levelConfig.CRITICAL },
          { key: 'WARNING',  count: warning,  cfg: levelConfig.WARNING  },
          { key: 'INFO',     count: info,     cfg: levelConfig.INFO     },
        ].map(({ key, count, cfg }) => (
          <button key={key} onClick={() => setAlertLevel(alertLevel === key ? '' : key)}
            className={`p-4 rounded-xl border-2 text-left transition-all ${alertLevel === key ? cfg.bg + ' border-opacity-100' : 'bg-white border-gray-100 hover:border-gray-200'}`}>
            <p className="text-2xl font-bold">{count}</p>
            <p className="text-sm mt-0.5">{cfg.label}</p>
          </button>
        ))}
      </div>

      <div className="card mb-4">
        <div className="flex gap-3">
          <select className="form-select w-44" value={alertLevel} onChange={e => setAlertLevel(e.target.value)}>
            <option value="">Semua Level</option>
            <option value="CRITICAL">Kritis</option>
            <option value="WARNING">Peringatan</option>
            <option value="INFO">Informasi</option>
          </select>
          <select className="form-select w-36" value={isResolved} onChange={e => setIsResolved(e.target.value)}>
            <option value="false">Belum Selesai</option>
            <option value="true">Sudah Selesai</option>
            <option value="">Semua</option>
          </select>
        </div>
      </div>

      <div className="card p-0">
        <DataTable columns={columns} data={alerts} loading={isLoading} meta={meta} onPageChange={setPage} emptyText="Tidak ada alert expiry" />
      </div>
    </div>
  );
}
