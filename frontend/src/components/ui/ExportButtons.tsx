import { Printer, FileText, FileSpreadsheet, Loader2 } from 'lucide-react';

interface ExportButtonsProps {
  onPrint: () => void;
  onPdf: () => void;
  onExcel: () => void;
  loading?: boolean;
  disabled?: boolean;
}

/**
 * Tombol Print / PDF / Excel untuk halaman laporan keuangan.
 * Dipakai bersama di semua halaman laporan.
 */
export default function ExportButtons({ onPrint, onPdf, onExcel, loading, disabled }: ExportButtonsProps) {
  return (
    <div className="flex items-center gap-2 no-print">
      <button
        className="btn btn-secondary"
        onClick={onExcel}
        disabled={disabled || loading}
        title="Export ke Excel (.xlsx)"
      >
        {loading
          ? <Loader2 size={14} className="animate-spin" />
          : <FileSpreadsheet size={14} className="text-green-600" />}
        Excel
      </button>
      <button
        className="btn btn-secondary"
        onClick={onPdf}
        disabled={disabled || loading}
        title="Export ke PDF"
      >
        <FileText size={14} className="text-red-500" />
        PDF
      </button>
      <button
        className="btn btn-secondary"
        onClick={onPrint}
        title="Cetak laporan (tanpa sidebar)"
      >
        <Printer size={14} />
        Cetak
      </button>
    </div>
  );
}
