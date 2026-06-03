import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { inventoryApi } from '../../api/client';
import DataTable from '../../components/ui/DataTable';
import { Search, TrendingUp, TrendingDown, RefreshCw, X } from 'lucide-react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

const typeConfig: Record<string, { label: string; badge: string; icon: 'up' | 'down' }> = {
  RECEIPT:       { label: 'Penerimaan',      badge: 'badge-green',  icon: 'up'   },
  ISSUE:         { label: 'Pengeluaran',     badge: 'badge-red',    icon: 'down' },
  TRANSFER_OUT:  { label: 'Transfer Keluar', badge: 'badge-yellow', icon: 'down' },
  TRANSFER_IN:   { label: 'Transfer Masuk',  badge: 'badge-blue',   icon: 'up'   },
  ADJUSTMENT_ADD:{ label: 'Adj. Tambah',     badge: 'badge-green',  icon: 'up'   },
  ADJUSTMENT_SUB:{ label: 'Adj. Kurang',     badge: 'badge-red',    icon: 'down' },
  RETURN_IN:     { label: 'Retur Masuk',     badge: 'badge-blue',   icon: 'up'   },
  RETURN_OUT:    { label: 'Retur Keluar',    badge: 'badge-yellow', icon: 'down' },
  OPNAME:        { label: 'Opname',          badge: 'badge-purple', icon: 'up'   },
};

export default function MovementsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [movementType, setMovementType] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['movements', page, movementType, startDate, endDate],
    queryFn: () => inventoryApi.getMovements({ page, limit: 25, movementType, startDate, endDate }),
  });

  const movements = data?.data?.data || [];
  const meta = data?.data?.meta;

  const columns = [
    {
      key: 'date', header: 'Tanggal & Waktu',
      render: (row: any) => (
        <div>
          <p className="font-medium text-gray-900">{format(new Date(row.createdAt), 'dd MMM yyyy', { locale: id })}</p>
          <p className="text-xs text-gray-400">{format(new Date(row.createdAt), 'HH:mm:ss')}</p>
        </div>
      ),
    },
    {
      key: 'movementType', header: 'Tipe',
      render: (row: any) => {
        const cfg = typeConfig[row.movementType] || { label: row.movementType, badge: 'badge-gray', icon: 'up' as const };
        return (
          <div className="flex items-center gap-2">
            {cfg.icon === 'up'
              ? <TrendingUp size={14} className="text-green-500" />
              : <TrendingDown size={14} className="text-red-500" />}
            <span className={`badge ${cfg.badge}`}>{cfg.label}</span>
          </div>
        );
      },
    },
    {
      key: 'product', header: 'Produk',
      render: (row: any) => (
        <div>
          <p className="font-medium truncate max-w-[180px]">{row.product?.name}</p>
          <p className="text-xs text-gray-400 font-mono">{row.product?.code}</p>
        </div>
      ),
    },
    {
      key: 'batch', header: 'Batch',
      render: (row: any) => row.batch
        ? <span className="text-xs font-mono bg-gray-50 px-2 py-0.5 rounded">{row.batch.batchNumber}</span>
        : <span className="text-gray-300">-</span>,
    },
    {
      key: 'quantity', header: 'Qty',
      render: (row: any) => {
        const cfg = typeConfig[row.movementType];
        const isOut = cfg?.icon === 'down';
        return (
          <span className={`font-bold ${isOut ? 'text-red-600' : 'text-green-600'}`}>
            {isOut ? '-' : '+'}{Math.abs(row.quantity).toLocaleString('id-ID')}
          </span>
        );
      },
      className: 'text-right',
    },
    {
      key: 'ref', header: 'Referensi',
      render: (row: any) => row.referenceNo
        ? <span className="text-xs font-mono text-primary-600">{row.referenceType}/{row.referenceNo}</span>
        : <span className="text-gray-300">-</span>,
    },
    {
      key: 'createdBy', header: 'Oleh',
      render: (row: any) => <span className="text-xs text-gray-600">{row.createdBy?.fullName}</span>,
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Mutasi Stok</h1>
          <p className="text-sm text-gray-500">Riwayat lengkap pergerakan barang</p>
        </div>
        <button className="btn btn-secondary" onClick={() => refetch()}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      <div className="card mb-4">
        <div className="flex flex-wrap gap-3">
          <select className="form-select w-44" value={movementType} onChange={e => { setMovementType(e.target.value); setPage(1); }}>
            <option value="">Semua Tipe</option>
            {Object.entries(typeConfig).map(([val, cfg]) => (
              <option key={val} value={val}>{cfg.label}</option>
            ))}
          </select>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500 whitespace-nowrap">Dari:</span>
            <input type="date" className="form-input w-36 text-sm" value={startDate}
              onChange={e => { setStartDate(e.target.value); setPage(1); }} />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500 whitespace-nowrap">Sampai:</span>
            <input type="date" className="form-input w-36 text-sm" value={endDate}
              onChange={e => { setEndDate(e.target.value); setPage(1); }} />
          </div>
          {(movementType || startDate || endDate) && (
            <button className="btn btn-secondary btn-sm" onClick={() => { setMovementType(''); setStartDate(''); setEndDate(''); setPage(1); }}>
              <X size={13} /> Reset
            </button>
          )}
        </div>
      </div>

      <div className="card p-0">
        <DataTable columns={columns} data={movements} loading={isLoading} meta={meta} onPageChange={setPage}
          emptyText="Belum ada mutasi stok" />
      </div>
    </div>
  );
}
