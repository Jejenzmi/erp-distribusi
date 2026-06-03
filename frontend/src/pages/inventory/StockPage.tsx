import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { inventoryApi, masterApi } from '../../api/client';
import DataTable from '../../components/ui/DataTable';
import { Search, Filter, Download } from 'lucide-react';

const statusColors: Record<string, string> = {
  AVAILABLE: 'badge-green',
  RESERVED: 'badge-blue',
  QUARANTINE: 'badge-yellow',
  DAMAGED: 'badge-red',
  EXPIRED: 'badge-red',
  IN_TRANSIT: 'badge-purple',
  BLOCKED: 'badge-gray',
};

export default function StockPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [status, setStatus] = useState('');

  const { data: warehousesData } = useQuery({
    queryKey: ['warehouses'],
    queryFn: () => masterApi.getWarehouses(),
  });

  const { data, isLoading } = useQuery({
    queryKey: ['stocks', page, search, warehouseId, status],
    queryFn: () => inventoryApi.getStocks({ page, limit: 25, search, warehouseId, status }),
  });

  const stocks = data?.data?.data || [];
  const meta = data?.data?.meta;
  const warehouses = warehousesData?.data?.data || [];

  const columns = [
    {
      key: 'product',
      header: 'Produk',
      render: (row: any) => (
        <div>
          <p className="font-medium text-gray-900">{row.product?.name}</p>
          <p className="text-xs text-gray-400">{row.product?.code} {row.product?.barcode ? `· ${row.product.barcode}` : ''}</p>
        </div>
      ),
    },
    {
      key: 'warehouse',
      header: 'Gudang',
      render: (row: any) => (
        <div>
          <p className="font-medium">{row.warehouse?.name}</p>
          {row.zone && <p className="text-xs text-gray-400">{row.zone?.name}</p>}
          {row.bin && <p className="text-xs text-gray-400">Bin: {row.bin?.code}</p>}
        </div>
      ),
    },
    {
      key: 'batch',
      header: 'Batch / Expiry',
      render: (row: any) => row.batch ? (
        <div>
          <p className="text-xs font-medium">{row.batch?.batchNumber}</p>
          {row.batch?.expiryDate && (
            <p className="text-xs text-amber-600">Exp: {new Date(row.batch.expiryDate).toLocaleDateString('id-ID')}</p>
          )}
        </div>
      ) : <span className="text-gray-300">-</span>,
    },
    {
      key: 'quantity',
      header: 'Stok Tersedia',
      render: (row: any) => (
        <div className="text-right">
          <p className="font-bold text-gray-900">{row.quantity?.toLocaleString('id-ID')}</p>
          {row.reservedQty > 0 && (
            <p className="text-xs text-amber-500">Res: {row.reservedQty?.toLocaleString('id-ID')}</p>
          )}
        </div>
      ),
      className: 'text-right',
    },
    {
      key: 'status',
      header: 'Status',
      render: (row: any) => (
        <span className={`badge ${statusColors[row.status] || 'badge-gray'}`}>
          {row.status}
        </span>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Stok Barang</h1>
          <p className="text-sm text-gray-500">Posisi stok real-time di seluruh gudang</p>
        </div>
        <button className="btn btn-secondary btn-sm">
          <Download size={14} /> Export
        </button>
      </div>

      {/* Filters */}
      <div className="card mb-4">
        <div className="flex flex-wrap gap-3">
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 flex-1 min-w-[200px]">
            <Search size={16} className="text-gray-400" />
            <input
              type="text"
              placeholder="Cari produk (nama / kode / barcode)..."
              className="bg-transparent text-sm outline-none w-full"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <select
            className="form-select w-44"
            value={warehouseId}
            onChange={(e) => { setWarehouseId(e.target.value); setPage(1); }}
          >
            <option value="">Semua Gudang</option>
            {warehouses.map((w: any) => (
              <option key={w.id} value={w.id}>{w.name}</option>
            ))}
          </select>
          <select
            className="form-select w-36"
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          >
            <option value="">Semua Status</option>
            <option value="AVAILABLE">Tersedia</option>
            <option value="RESERVED">Direservasi</option>
            <option value="QUARANTINE">Karantina</option>
            <option value="DAMAGED">Rusak</option>
            <option value="EXPIRED">Kedaluwarsa</option>
          </select>
        </div>
      </div>

      <div className="card p-0">
        <DataTable
          columns={columns}
          data={stocks}
          loading={isLoading}
          meta={meta}
          onPageChange={setPage}
          emptyText="Tidak ada data stok yang sesuai filter"
        />
      </div>
    </div>
  );
}
