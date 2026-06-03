import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { salesApi } from '../../api/client';
import DataTable from '../../components/ui/DataTable';
import { Search, X, Receipt, AlertTriangle } from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { id } from 'date-fns/locale';

const statusConfig: Record<string, { badge: string; label: string }> = {
  DRAFT:        { badge: 'badge-gray',   label: 'Draft' },
  ISSUED:       { badge: 'badge-blue',   label: 'Diterbitkan' },
  PARTIAL_PAID: { badge: 'badge-yellow', label: 'Bayar Sebagian' },
  PAID:         { badge: 'badge-green',  label: 'Lunas' },
  OVERDUE:      { badge: 'badge-red',    label: 'Jatuh Tempo' },
  CANCELLED:    { badge: 'badge-gray',   label: 'Dibatalkan' },
};

export default function InvoicesPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [customerId, setCustomerId] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['invoices', page, status, customerId],
    queryFn: () => salesApi.getInvoices({ page, limit: 20, status }),
  });
  const { data: customersData } = useQuery({
    queryKey: ['customers-list'],
    queryFn: () => salesApi.getCustomers({ limit: 200 }),
  });

  const invoices = data?.data?.data || [];
  const meta = data?.data?.meta;
  const customers = customersData?.data?.data || [];

  // Summary
  const totalOutstanding = invoices.filter((i: any) => i.status !== 'PAID' && i.status !== 'CANCELLED')
    .reduce((s: number, i: any) => s + (i.totalAmount - i.paidAmount), 0);
  const overdueCount = invoices.filter((i: any) => i.status === 'OVERDUE').length;

  const columns = [
    { key: 'invoiceNo', header: 'No. Faktur', render: (r: any) => <span className="font-mono font-semibold text-primary-600">{r.invoiceNo}</span> },
    { key: 'customer', header: 'Pelanggan', render: (r: any) => <div><p className="font-medium">{r.customer?.name}</p><p className="text-xs text-gray-400">{r.customer?.code}</p></div> },
    { key: 'invoiceDate', header: 'Tgl Faktur', render: (r: any) => format(new Date(r.invoiceDate), 'dd MMM yyyy', { locale: id }) },
    {
      key: 'dueDate', header: 'Jatuh Tempo',
      render: (r: any) => {
        const overdue = differenceInDays(new Date(), new Date(r.dueDate));
        return (
          <div>
            <p className={`text-sm font-medium ${overdue > 0 && r.status !== 'PAID' ? 'text-red-600' : 'text-gray-700'}`}>
              {format(new Date(r.dueDate), 'dd MMM yyyy', { locale: id })}
            </p>
            {overdue > 0 && r.status !== 'PAID' && (
              <p className="text-xs text-red-500 flex items-center gap-1">
                <AlertTriangle size={10} /> {overdue} hari lewat
              </p>
            )}
          </div>
        );
      },
    },
    { key: 'totalAmount', header: 'Total', render: (r: any) => <span className="font-semibold">Rp {(r.totalAmount || 0).toLocaleString('id-ID')}</span>, className: 'text-right' },
    {
      key: 'paidAmount', header: 'Terbayar',
      render: (r: any) => <span className={`font-medium ${r.paidAmount >= r.totalAmount ? 'text-green-600' : 'text-yellow-600'}`}>
        Rp {(r.paidAmount || 0).toLocaleString('id-ID')}
      </span>,
      className: 'text-right',
    },
    {
      key: 'outstanding', header: 'Sisa',
      render: (r: any) => {
        const sisa = r.totalAmount - r.paidAmount;
        return <span className={`font-bold ${sisa > 0 ? 'text-red-600' : 'text-green-600'}`}>
          Rp {sisa.toLocaleString('id-ID')}
        </span>;
      },
      className: 'text-right',
    },
    {
      key: 'payments', header: 'Pembayaran',
      render: (r: any) => <span className="badge badge-gray">{r.payments?.length || 0}x</span>,
    },
    { key: 'status', header: 'Status', render: (r: any) => { const cfg = statusConfig[r.status] || { badge: 'badge-gray', label: r.status }; return <span className={`badge ${cfg.badge}`}>{cfg.label}</span>; } },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Faktur Penjualan</h1>
          <p className="text-sm text-gray-500">Kelola tagihan dan pembayaran pelanggan</p>
        </div>
      </div>

      {/* Alert banner */}
      {overdueCount > 0 && (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl mb-4">
          <AlertTriangle size={18} className="text-red-500 flex-shrink-0" />
          <div>
            <p className="font-semibold text-red-700">{overdueCount} faktur melewati jatuh tempo</p>
            <p className="text-sm text-red-500">Total outstanding: Rp {totalOutstanding.toLocaleString('id-ID')}</p>
          </div>
        </div>
      )}

      <div className="card mb-4">
        <div className="flex gap-3 flex-wrap">
          <select className="form-select w-44" value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
            <option value="">Semua Status</option>
            {Object.entries(statusConfig).map(([v, c]) => <option key={v} value={v}>{c.label}</option>)}
          </select>
          <select className="form-select w-48" value={customerId} onChange={e => { setCustomerId(e.target.value); setPage(1); }}>
            <option value="">Semua Pelanggan</option>
            {customers.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      </div>

      <div className="card p-0">
        <DataTable columns={columns} data={invoices} loading={isLoading} meta={meta} onPageChange={setPage} emptyText="Belum ada faktur" />
      </div>
    </div>
  );
}
