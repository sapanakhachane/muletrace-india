import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export function exportToCSV(filename, columns, rows) {
  if (!rows || rows.length === 0) return;
  const keys = Object.keys(rows[0]);
  const header = (columns && columns.length === keys.length ? columns : keys)
    .map((h) => `"${String(h).replace(/"/g, '""')}"`)
    .join(',');

  const body = rows.map((row) =>
    keys
      .map((k) => {
        const val = row[k] === null || row[k] === undefined ? '' : String(row[k]);
        return `"${val.replace(/"/g, '""')}"`;
      })
      .join(',')
  );

  const csv = [header, ...body].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportToPDF(filename, title, columns, rows, note) {
  if (!rows || rows.length === 0) return;
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const keys = Object.keys(rows[0]);
  const headers = columns && columns.length === keys.length ? columns : keys;

  doc.setFillColor(5, 8, 20);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 78, 'F');

  doc.setTextColor(0, 229, 255);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('MuleTrace India', 40, 34);

  doc.setTextColor(226, 232, 240);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.text(title, 40, 56);

  doc.setTextColor(148, 163, 184);
  doc.setFontSize(9);
  doc.text(
    `Generated: ${new Date().toLocaleString('en-IN')} | SYNTHETIC DEMO REPORT — Requires Human Analyst Review`,
    40,
    70
  );

  autoTable(doc, {
    startY: 96,
    head: [headers],
    body: rows.map((r) => keys.map((k) => String(r[k] ?? ''))),
    theme: 'grid',
    styles: {
      fontSize: 8.5,
      cellPadding: 6,
      textColor: [30, 41, 59],
    },
    headStyles: {
      fillColor: [14, 23, 46],
      textColor: [0, 229, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [241, 245, 249],
    },
  });

  if (note) {
    const finalY = doc.lastAutoTable?.finalY || 140;
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(note, 40, finalY + 24);
  }

  doc.save(`${filename}.pdf`);
}
