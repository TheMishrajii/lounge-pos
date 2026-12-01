import { CompletedSession, PosOrder } from '../types';

export interface MonthlySalesExportResult {
  csvContent: string;
  filename: string;
  transactionCount: number;
  sessionCount: number;
  posOrderCount: number;
  grandTotal: number;
  upiTotal: number;
  cashTotal: number;
}

export interface SaveFileResult {
  saved: boolean;
  cancelled?: boolean;
  method?: 'picker' | 'download';
}

interface SaveFilePickerWindow extends Window {
  showSaveFilePicker?: (options?: {
    suggestedName?: string;
    startIn?: 'desktop' | 'documents' | 'downloads' | 'music' | 'pictures' | 'videos';
    types?: Array<{
      description?: string;
      accept: Record<string, string[]>;
    }>;
  }) => Promise<{
    createWritable: () => Promise<{
      write: (data: Blob | string) => Promise<void>;
      close: () => Promise<void>;
    }>;
  }>;
}

/**
 * Returns local calendar year-month string ("YYYY-MM") for a Date or ISO timestamp.
 */
export function getLocalYearMonth(dateInput: string | Date): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

/**
 * Formats a "YYYY-MM" string as a readable month label, e.g. "December 2026".
 */
export function formatMonthLabel(yearMonth: string): string {
  const [yearStr, monthStr] = yearMonth.split('-');
  const year = Number(yearStr);
  const monthIndex = Number(monthStr) - 1;
  if (!year || monthIndex < 0 || monthIndex > 11) return yearMonth;
  return new Date(year, monthIndex, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });
}

/**
 * Escapes a single cell value for Excel-compatible CSV and prevents formula injection on text cells.
 */
export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : '';
  }

  let text = String(value);
  // Neutralize spreadsheet formula prefixes on free-form text cells
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }

  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function toCsvLine(cells: unknown[]): string {
  return cells.map(escapeCsvCell).join(',');
}

function formatLocalDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatLocalTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function sanitizeFilenamePart(name: string): string {
  const cleaned = name
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'CueMaster-Lounge';
}

function summarizeSessionFnb(session: CompletedSession): string {
  if (!session.fnbItems || session.fnbItems.length === 0) return '-';
  return session.fnbItems
    .map((item) => `${item.productName}${item.variantName ? ` (${item.variantName})` : ''} x${item.quantity}`)
    .join('; ');
}

function summarizeOrderItems(order: PosOrder): string {
  if (!order.items || order.items.length === 0) return '-';
  return order.items
    .map((item) => `${item.productName}${item.variantName ? ` (${item.variantName})` : ''} x${item.quantity}`)
    .join('; ');
}

interface NormalizedSaleRow {
  timestampMs: number;
  cells: unknown[];
}

/**
 * Builds an Excel-ready CSV string containing monthly table sessions, standalone POS orders,
 * and monthly financial totals for the selected "YYYY-MM" month.
 */
export function buildMonthlySalesCsv(params: {
  month: string;
  completedSessions: CompletedSession[];
  posOrders: PosOrder[];
  loungeName: string;
}): MonthlySalesExportResult {
  const { month, completedSessions, posOrders, loungeName } = params;

  const monthlySessions = completedSessions.filter(
    (s) => getLocalYearMonth(s.completedAt) === month
  );

  // Exclude BILLED_TO_TABLE orders because their revenue is already captured in CompletedSession.fnbAmount
  const monthlyPosOrders = posOrders.filter((o) => {
    if (o.status === 'cancelled') return false;
    if (o.paymentMethod === 'BILLED_TO_TABLE') return false;
    if (o.paymentStatus !== 'paid' && o.status !== 'settled') return false;
    return getLocalYearMonth(o.settledAt || o.createdAt) === month;
  });

  const rows: NormalizedSaleRow[] = [];

  for (const session of monthlySessions) {
    const fnbAmount = session.fnbAmount || 0;
    const timestamp = session.completedAt || session.endTime;
    rows.push({
      timestampMs: new Date(timestamp).getTime(),
      cells: [
        formatLocalDate(timestamp),
        formatLocalTime(timestamp),
        `#${session.id.slice(-6)}`,
        'Table Session',
        session.tableName,
        session.categoryName,
        session.customerName || 'Walk-in',
        session.customerPhone || '',
        session.durationMinutes,
        session.hourlyRate,
        session.grossAmount,
        summarizeSessionFnb(session),
        fnbAmount,
        0,
        0,
        session.advanceDeduction || 0,
        session.finalAmount,
        session.paymentMethod,
        [session.staffName, session.notes].filter(Boolean).join(' | '),
      ],
    });
  }

  for (const order of monthlyPosOrders) {
    const timestamp = order.settledAt || order.createdAt;
    rows.push({
      timestampMs: new Date(timestamp).getTime(),
      cells: [
        formatLocalDate(timestamp),
        formatLocalTime(timestamp),
        order.orderNumber,
        'F&B POS Order',
        order.tableName || 'Counter Walk-in',
        order.source === 'qr_ordering' ? 'QR Menu Order' : 'POS Counter',
        order.customerName || 'Walk-in Guest',
        '',
        0,
        0,
        0,
        summarizeOrderItems(order),
        order.subtotal,
        order.taxAmount,
        order.discountAmount,
        0,
        order.finalAmount,
        order.paymentMethod || 'CASH',
        order.notes || '',
      ],
    });
  }

  rows.sort((a, b) => a.timestampMs - b.timestampMs);

  const sessionTotal = monthlySessions.reduce((sum, s) => sum + s.finalAmount, 0);
  const tableGrossTotal = monthlySessions.reduce((sum, s) => sum + s.grossAmount, 0);
  const sessionFnbTotal = monthlySessions.reduce((sum, s) => sum + (s.fnbAmount || 0), 0);
  const advanceTotal = monthlySessions.reduce((sum, s) => sum + (s.advanceDeduction || 0), 0);
  const posTotal = monthlyPosOrders.reduce((sum, o) => sum + o.finalAmount, 0);
  const grandTotal = sessionTotal + posTotal;

  const upiTotal =
    monthlySessions
      .filter((s) => s.paymentMethod === 'UPI')
      .reduce((sum, s) => sum + s.finalAmount, 0) +
    monthlyPosOrders
      .filter((o) => o.paymentMethod === 'UPI')
      .reduce((sum, o) => sum + o.finalAmount, 0);

  const cashTotal =
    monthlySessions
      .filter((s) => s.paymentMethod === 'CASH')
      .reduce((sum, s) => sum + s.finalAmount, 0) +
    monthlyPosOrders
      .filter((o) => o.paymentMethod === 'CASH')
      .reduce((sum, o) => sum + o.finalAmount, 0);

  const monthLabel = formatMonthLabel(month);
  const lines: string[] = [
    toCsvLine(['Lounge Name', loungeName]),
    toCsvLine(['Report Title', 'Monthly Sales Sheet']),
    toCsvLine(['Sales Month', `${monthLabel} (${month})`]),
    toCsvLine(['Exported At', new Date().toLocaleString('en-IN')]),
    '',
    toCsvLine([
      'Date',
      'Time',
      'Receipt / Order ID',
      'Transaction Type',
      'Table / Counter',
      'Category / Source',
      'Customer Name',
      'Customer Phone',
      'Duration (Mins)',
      'Hourly Rate (INR)',
      'Table Charge (INR)',
      'F&B Items',
      'F&B Subtotal (INR)',
      'Tax (INR)',
      'Discount (INR)',
      'Advance Deducted (INR)',
      'Final Amount (INR)',
      'Payment Method',
      'Staff / Notes',
    ]),
    ...rows.map((r) => toCsvLine(r.cells)),
    '',
    toCsvLine(['MONTHLY SUMMARY']),
    toCsvLine(['Completed Table Sessions', monthlySessions.length]),
    toCsvLine(['Table Playtime Charges (INR)', tableGrossTotal]),
    toCsvLine(['Session-Billed F&B (INR)', sessionFnbTotal]),
    toCsvLine(['Advance Deductions (INR)', advanceTotal]),
    toCsvLine(['Standalone F&B POS Orders', monthlyPosOrders.length]),
    toCsvLine(['Standalone F&B Sales (INR)', posTotal]),
    toCsvLine(['UPI Collections (INR)', upiTotal]),
    toCsvLine(['Cash Collections (INR)', cashTotal]),
    toCsvLine(['GRAND TOTAL SALES (INR)', grandTotal]),
  ];

  const filename = `${sanitizeFilenamePart(loungeName)}-Monthly-Sales-${month}.csv`;

  return {
    csvContent: lines.join('\r\n'),
    filename,
    transactionCount: rows.length,
    sessionCount: monthlySessions.length,
    posOrderCount: monthlyPosOrders.length,
    grandTotal,
    upiTotal,
    cashTotal,
  };
}

/**
 * Prompts the user to save the CSV directly into their PC's Documents folder using the
 * File System Access API when supported, falling back to a standard browser download.
 */
export async function saveCsvToDocuments(
  csvContent: string,
  filename: string
): Promise<SaveFileResult> {
  // Prepend UTF-8 BOM so Microsoft Excel on Windows displays ₹ and Unicode text properly
  const blob = new Blob(['\uFEFF' + csvContent], {
    type: 'text/csv;charset=utf-8;',
  });

  const pickerWin = window as SaveFilePickerWindow;
  if (typeof pickerWin.showSaveFilePicker === 'function') {
    try {
      const fileHandle = await pickerWin.showSaveFilePicker({
        suggestedName: filename,
        startIn: 'documents',
        types: [
          {
            description: 'Excel CSV Spreadsheet (*.csv)',
            accept: { 'text/csv': ['.csv'] },
          },
        ],
      });
      const writable = await fileHandle.createWritable();
      await writable.write(blob);
      await writable.close();
      return { saved: true, method: 'picker' };
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return { saved: false, cancelled: true };
      }
      // Fall through to standard anchor download if picker is blocked/unsupported in context
    }
  }

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return { saved: true, method: 'download' };
}
