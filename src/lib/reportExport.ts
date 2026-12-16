import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface ExportTablePayload {
  institutionName: string;
  institutionAddress?: string;
  title: string;
  subtitle?: string;
  dateRange: string;
  columns: string[];
  rows: (string | number)[][];
  summaryLines?: string[];
  filenameBase: string;
}

export function exportToExcel(payload: ExportTablePayload): void {
  const wb = XLSX.utils.book_new();
  const sheetData: (string | number)[][] = [
    [payload.institutionName],
    [payload.title],
    [`Date Range: ${payload.dateRange}`],
    [],
    payload.columns,
    ...payload.rows,
  ];
  if (payload.summaryLines && payload.summaryLines.length > 0) {
    sheetData.push([]);
    payload.summaryLines.forEach((line) => sheetData.push([line]));
  }
  const ws = XLSX.utils.aoa_to_sheet(sheetData);
  XLSX.utils.book_append_sheet(wb, ws, 'Attendance Report');
  XLSX.writeFile(wb, `${payload.filenameBase}.xlsx`);
}

export function exportToCSV(payload: ExportTablePayload): void {
  const escape = (val: string | number) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const lines = [
    payload.columns.map(escape).join(','),
    ...payload.rows.map((r) => r.map(escape).join(',')),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${payload.filenameBase}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportToPDF(payload: ExportTablePayload): void {
  const doc = new jsPDF({
    orientation: payload.columns.length > 7 ? 'landscape' : 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  doc.setFillColor(15, 41, 74);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 68, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.text(payload.institutionName, 40, 28);
  doc.setFontSize(10);
  doc.text(payload.title, 40, 46);
  doc.text(`Period: ${payload.dateRange}`, doc.internal.pageSize.getWidth() - 40, 46, {
    align: 'right',
  });

  if (payload.subtitle) {
    doc.setTextColor(71, 85, 105);
    doc.setFontSize(9);
    doc.text(payload.subtitle, 40, 86);
  }

  autoTable(doc, {
    startY: payload.subtitle ? 98 : 86,
    head: [payload.columns],
    body: payload.rows.map((r) => r.map((c) => String(c ?? ''))),
    styles: { fontSize: 8, cellPadding: 5 },
    headStyles: { fillColor: [15, 41, 74], textColor: [255, 255, 255] },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 400;
  let y = finalY + 24;

  if (payload.summaryLines && payload.summaryLines.length > 0) {
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(9);
    payload.summaryLines.forEach((line) => {
      doc.text(line, 40, y);
      y += 14;
    });
  }

  y += 28;
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setDrawColor(148, 163, 184);
  doc.line(40, y, 200, y);
  doc.line(pageWidth - 200, y, pageWidth - 40, y);
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('Faculty / Coordinator Signature', 40, y + 14);
  doc.text('Head of Department / Principal', pageWidth - 200, y + 14);

  doc.save(`${payload.filenameBase}.pdf`);
}
