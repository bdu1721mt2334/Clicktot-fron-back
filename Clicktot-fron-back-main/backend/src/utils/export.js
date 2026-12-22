import ExcelJS from 'exceljs';
// Neutralise spreadsheet formula injection (=, +, -, @, tab, CR at start of a cell)
export const safeCell = (v) => {
  if (v == null) return '';
  const s = v instanceof Date ? v.toISOString() : String(v);
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
};
export const toCsv = (cols, rows) => {
  const esc = (v) => `"${safeCell(v).replace(/"/g, '""')}"`;
  return '\ufeff' + [cols.map((c) => esc(c.header)).join(','), ...rows.map((r) => cols.map((c) => esc(r[c.key])).join(','))].join('\r\n');
};
export async function toXlsx(cols, rows, sheet = 'Export') {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(sheet);
  ws.columns = cols.map((c) => ({ header: c.header, key: c.key, width: c.width || 22 }));
  rows.forEach((r) => ws.addRow(Object.fromEntries(cols.map((c) => [c.key, safeCell(r[c.key])]))));
  ws.getRow(1).font = { bold: true };
  return wb.xlsx.writeBuffer();
}
