/**
 * Export Utilities — PDF & Excel
 * Dipakai oleh semua halaman laporan keuangan
 */

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

// ─────────────────────────────────────────────────────────────
// PDF Export
// ─────────────────────────────────────────────────────────────

export interface PdfColumn {
  header: string;
  dataKey: string;
  align?: 'left' | 'center' | 'right';
  width?: number;
}

export interface PdfOptions {
  title: string;           // e.g. "LAPORAN NERACA"
  subtitle?: string;       // e.g. "Per 31 Desember 2026"
  company?: string;        // e.g. "PT Zen Multimedia Indonesia"
  psak?: string;           // e.g. "PSAK 1 — Penyajian Laporan Keuangan"
  columns: PdfColumn[];
  rows: Record<string, string | number>[];
  summaryRows?: { label: string; value: string }[];
  orientation?: 'portrait' | 'landscape';
  filename?: string;
}

export function exportPdf(opts: PdfOptions) {
  const {
    title, subtitle, company = 'PT Zen Multimedia Indonesia',
    psak, columns, rows, summaryRows = [],
    orientation = 'portrait', filename,
  } = opts;

  const doc = new jsPDF({ orientation, unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  let y = 15;

  // ─── Header ───
  doc.setFontSize(8);
  doc.setTextColor(120);
  doc.text(company, pageW / 2, y, { align: 'center' });
  y += 6;

  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30);
  doc.text(title, pageW / 2, y, { align: 'center' });
  y += 6;

  if (subtitle) {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(80);
    doc.text(subtitle, pageW / 2, y, { align: 'center' });
    y += 5;
  }

  if (psak) {
    doc.setFontSize(7);
    doc.setTextColor(150);
    doc.text(psak, pageW / 2, y, { align: 'center' });
    y += 5;
  }

  // ─── Divider ───
  doc.setDrawColor(200);
  doc.line(14, y, pageW - 14, y);
  y += 4;

  // ─── Table ───
  const colStyles: Record<string, object> = {};
  columns.forEach((col, i) => {
    colStyles[i] = {
      halign: col.align || 'left',
      ...(col.width ? { cellWidth: col.width } : {}),
    };
  });

  autoTable(doc, {
    startY: y,
    head: [columns.map(c => c.header)],
    body: rows.map(row => columns.map(c => row[c.dataKey] ?? '')),
    styles: {
      fontSize: 8,
      cellPadding: 2,
      font: 'helvetica',
      textColor: [40, 40, 40],
    },
    headStyles: {
      fillColor: [37, 99, 235],
      textColor: 255,
      fontSize: 8,
      fontStyle: 'bold',
    },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: colStyles,
    margin: { left: 14, right: 14 },
    didDrawPage: (data) => {
      // Footer
      const pageCount = (doc as any).internal.getNumberOfPages();
      doc.setFontSize(7);
      doc.setTextColor(150);
      doc.text(
        `Halaman ${data.pageNumber} dari ${pageCount} — Dicetak: ${new Date().toLocaleString('id-ID')}`,
        pageW / 2,
        doc.internal.pageSize.getHeight() - 8,
        { align: 'center' }
      );
    },
  });

  // ─── Summary Rows ───
  if (summaryRows.length > 0) {
    const finalY = (doc as any).lastAutoTable?.finalY ?? y + 10;
    let sy = finalY + 4;
    doc.setFontSize(8);
    doc.setDrawColor(200);
    doc.line(14, sy, pageW - 14, sy);
    sy += 4;
    summaryRows.forEach(sr => {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30);
      doc.text(sr.label, 14, sy);
      doc.text(sr.value, pageW - 14, sy, { align: 'right' });
      sy += 5;
    });
  }

  doc.save(filename || `${title.toLowerCase().replace(/\s+/g, '-')}.pdf`);
}

// ─────────────────────────────────────────────────────────────
// Excel / CSV Export
// ─────────────────────────────────────────────────────────────

export interface ExcelOptions {
  filename: string;
  sheetName?: string;
  title?: string;
  subtitle?: string;
  headers: string[];
  rows: (string | number)[][];
  summaryRows?: [string, string | number][];
}

export function exportExcel(opts: ExcelOptions) {
  const { filename, sheetName = 'Laporan', title, subtitle, headers, rows, summaryRows = [] } = opts;

  const wb = XLSX.utils.book_new();
  const wsData: (string | number | null)[][] = [];

  // Title rows
  if (title) {
    wsData.push([title]);
    if (subtitle) wsData.push([subtitle]);
    wsData.push(['Dicetak: ' + new Date().toLocaleString('id-ID')]);
    wsData.push([]);
  }

  // Header row
  wsData.push(headers);

  // Data rows
  rows.forEach(r => wsData.push(r));

  // Summary rows
  if (summaryRows.length > 0) {
    wsData.push([]);
    summaryRows.forEach(([label, value]) => {
      wsData.push([label, value]);
    });
  }

  const ws = XLSX.utils.aoa_to_sheet(wsData);

  // Column widths
  const maxCols = headers.length;
  ws['!cols'] = Array.from({ length: maxCols }, (_, i) => ({
    wch: i === 0 ? 35 : i === 1 ? 30 : 18,
  }));

  // Bold header row
  const headerRowIdx = title ? (subtitle ? 4 : 3) : 0;
  headers.forEach((_, ci) => {
    const cellRef = XLSX.utils.encode_cell({ r: headerRowIdx, c: ci });
    if (ws[cellRef]) {
      ws[cellRef].s = { font: { bold: true }, fill: { fgColor: { rgb: '2563EB' } } };
    }
  });

  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

// ─────────────────────────────────────────────────────────────
// Print Utility — hanya cetak area laporan
// ─────────────────────────────────────────────────────────────

export function printReportArea(elementId: string, title = 'Laporan') {
  const el = document.getElementById(elementId);
  if (!el) {
    window.print();
    return;
  }

  const originalTitle = document.title;
  document.title = title;

  // Tambahkan class 'printing' ke body — CSS akan hide sidebar & header
  document.body.classList.add('printing');

  // Tandai area yang mau dicetak
  el.classList.add('print-target');

  window.print();

  document.body.classList.remove('printing');
  el.classList.remove('print-target');
  document.title = originalTitle;
}
