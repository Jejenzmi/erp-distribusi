import { Loader2, ChevronLeft, ChevronRight } from 'lucide-react';

interface Column<T> {
  key: string;
  header: string;
  render?: (row: T) => React.ReactNode;
  className?: string;
}

interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  loading?: boolean;
  meta?: PaginationMeta;
  onPageChange?: (page: number) => void;
  emptyText?: string;
  expandedRow?: string | null;
  renderExpanded?: (row: T) => React.ReactNode;
  rowKey?: (row: T) => string;
}

export default function DataTable<T extends Record<string, unknown>>({
  columns, data, loading, meta, onPageChange, emptyText = 'Tidak ada data',
  expandedRow, renderExpanded, rowKey,
}: DataTableProps<T>) {
  return (
    <div>
      <div className="table-container">
        <table className="table">
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key} className={col.className}>{col.header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="py-12 text-center">
                  <Loader2 size={24} className="animate-spin mx-auto text-primary-500" />
                  <p className="text-sm text-gray-400 mt-2">Memuat data...</p>
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="py-12 text-center text-gray-400 text-sm">
                  {emptyText}
                </td>
              </tr>
            ) : (
              data.map((row, i) => {
                const key = rowKey ? rowKey(row) : String((row as any).id || i);
                const isExpanded = expandedRow === key || expandedRow === (row as any).id;
                return (
                  <>
                    <tr key={key} className={isExpanded ? 'bg-primary-50/30' : ''}>
                      {columns.map((col) => (
                        <td key={col.key} className={col.className}>
                          {col.render ? col.render(row) : String(row[col.key] ?? '-')}
                        </td>
                      ))}
                    </tr>
                    {isExpanded && renderExpanded && (
                      <tr key={`${key}-expanded`}>
                        <td colSpan={columns.length} className="p-0">
                          {renderExpanded(row)}
                        </td>
                      </tr>
                    )}
                  </>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {meta && (
        <div className="flex items-center justify-between px-2 py-3">
          <p className="text-sm text-gray-500">
            Menampilkan {Math.min((meta.page - 1) * meta.limit + 1, meta.total)}–
            {Math.min(meta.page * meta.limit, meta.total)} dari {meta.total.toLocaleString('id-ID')} data
          </p>
          <div className="flex items-center gap-2">
            <button
              className="btn btn-secondary btn-sm"
              disabled={!meta.hasPrev}
              onClick={() => onPageChange?.(meta.page - 1)}
            >
              <ChevronLeft size={14} />
            </button>
            <span className="text-sm text-gray-600 font-medium px-2">
              {meta.page} / {meta.totalPages}
            </span>
            <button
              className="btn btn-secondary btn-sm"
              disabled={!meta.hasNext}
              onClick={() => onPageChange?.(meta.page + 1)}
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
