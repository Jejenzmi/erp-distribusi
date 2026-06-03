import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { auditApi } from '../../api/client';
import DataTable from '../../components/ui/DataTable';
import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';

const methodBadge: Record<string, string> = { POST: 'badge-green', PUT: 'badge-blue', PATCH: 'badge-yellow', DELETE: 'badge-red' };

export default function AuditPage() {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useQuery({ queryKey: ['audit', page], queryFn: () => auditApi.list({ page, limit: 30 }) });
  const rows = data?.data?.data?.data || [];
  const meta = data?.data?.data?.meta;

  const columns = [
    { key: 'createdAt', header: 'Waktu', render: (r: any) => format(new Date(r.createdAt), 'dd MMM yyyy HH:mm:ss', { locale: idLocale }) },
    { key: 'user', header: 'Pengguna', render: (r: any) => <div><p className="font-medium">{r.user?.fullName}</p><p className="text-xs text-gray-400">{r.user?.username}</p></div> },
    { key: 'action', header: 'Aksi', render: (r: any) => <span className={`badge ${methodBadge[r.action] || 'badge-gray'}`}>{r.action}</span> },
    { key: 'module', header: 'Modul', render: (r: any) => <span className="font-mono text-xs">{r.module}</span> },
    { key: 'recordId', header: 'Record', render: (r: any) => <span className="font-mono text-xs text-gray-400">{r.recordId || '-'}</span> },
    { key: 'ipAddress', header: 'IP', render: (r: any) => <span className="text-xs text-gray-400">{r.ipAddress || '-'}</span> },
  ];

  return (
    <div>
      <div className="page-header"><div><h1 className="page-title">Audit Log</h1><p className="text-sm text-gray-500">Jejak semua perubahan data (otomatis)</p></div></div>
      <div className="card p-0"><DataTable columns={columns} data={rows} loading={isLoading} meta={meta} onPageChange={setPage} emptyText="Belum ada aktivitas tercatat" /></div>
    </div>
  );
}
