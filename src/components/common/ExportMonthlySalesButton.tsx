import React, { useState } from 'react';
import { FileSpreadsheet, Download, CheckCircle2, Calendar } from 'lucide-react';
import { useLounge } from '../../context/LoungeContext';
import {
  buildMonthlySalesCsv,
  formatMonthLabel,
  getLocalYearMonth,
  saveCsvToDocuments,
} from '../../utils/exportCsv';
import { formatCurrency } from '../../utils/pricing';

interface ExportMonthlySalesButtonProps {
  compact?: boolean;
}

/**
 * Shared toolbar control allowing the owner to pick a month and export an Excel-ready
 * monthly sales CSV sheet directly to their PC's Documents folder.
 */
export const ExportMonthlySalesButton: React.FC<ExportMonthlySalesButtonProps> = ({
  compact = false,
}) => {
  const { completedSessions, posOrders, settings, currentTime } = useLounge();
  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    getLocalYearMonth(currentTime)
  );
  const [isExporting, setIsExporting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleExport = async () => {
    if (isExporting) return;
    setIsExporting(true);
    setStatusMessage(null);

    try {
      const targetMonth = selectedMonth || getLocalYearMonth(currentTime);
      const report = buildMonthlySalesCsv({
        month: targetMonth,
        completedSessions,
        posOrders,
        loungeName: settings.loungeName,
      });

      const result = await saveCsvToDocuments(report.csvContent, report.filename);
      if (result.cancelled) {
        return;
      }

      const monthName = formatMonthLabel(targetMonth);
      const locationNote =
        result.method === 'picker'
          ? 'Saved to your selected folder (Documents)'
          : 'Downloaded CSV to your browser downloads folder';

      setStatusMessage(
        `${locationNote}: ${report.filename} — ${report.transactionCount} transactions (${formatCurrency(report.grandTotal)}) for ${monthName}`
      );
      setTimeout(() => setStatusMessage(null), 6000);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex flex-col items-stretch sm:items-end gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <label
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-sm"
          title="Select month for sales sheet export"
        >
          <Calendar className="w-3.5 h-3.5 text-felt-600 shrink-0" />
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            aria-label="Sales export month"
            className="bg-transparent focus:outline-none text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
          />
        </label>

        <button
          type="button"
          onClick={handleExport}
          disabled={isExporting}
          className={`inline-flex items-center justify-center gap-2 rounded-xl bg-felt-600 hover:bg-felt-500 active:scale-[0.98] disabled:opacity-60 text-white font-bold shadow-sm transition-all ${
            compact ? 'px-3.5 py-2 text-xs' : 'px-4 py-2 text-xs sm:text-sm'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4 shrink-0" />
          <span>{isExporting ? 'Preparing Sheet...' : 'Export Sales to Excel (CSV)'}</span>
          <Download className="w-3.5 h-3.5 shrink-0 opacity-85" />
        </button>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 max-w-md"
        >
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}
    </div>
  );
};
