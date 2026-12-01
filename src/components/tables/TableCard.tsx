import React from 'react';
import { LoungeTable, TableCategory } from '../../types';
import { useLounge } from '../../context/LoungeContext';
import {
  calculateCurrentCharge,
  formatCurrency,
  formatDurationHMS,
  getEffectiveHourlyRate,
  getElapsedSeconds,
} from '../../utils/pricing';
import {
  Clock,
  Play,
  SquareCheckBig,
  Edit2,
  Power,
  Flame,
  AlertTriangle,
  User,
} from 'lucide-react';

interface TableCardProps {
  table: LoungeTable;
  category?: TableCategory;
  onStartSession: (tableId: string) => void;
  onEndSession: (tableId: string) => void;
  onEditTable: (table: LoungeTable) => void;
}

export const TableCard: React.FC<TableCardProps> = ({
  table,
  category,
  onStartSession,
  onEndSession,
  onEditTable,
}) => {
  const {
    activeSessions,
    categories,
    toggleTableActive,
    currentTime,
    getDynamicRateForTable,
    settings,
    posOrders,
  } = useLounge();

  const activeSession = activeSessions.find((s) => s.tableId === table.id);
  const dynamicRateInfo = getDynamicRateForTable(table, currentTime);
  const effectiveRate = activeSession ? activeSession.hourlyRate : dynamicRateInfo.rate;

  let elapsedSec = 0;
  let currentCharge = 0;
  let tableFnbTotal = 0;
  let isOvertime = false;

  if (activeSession) {
    elapsedSec = getElapsedSeconds(activeSession.startTime, currentTime.toISOString());
    currentCharge = calculateCurrentCharge(
      elapsedSec,
      activeSession.hourlyRate,
      activeSession.advanceAmountPaid || 0,
      settings.billingCalculationMode,
      settings.minimumSessionCharge
    );
    if (activeSession.plannedDurationMinutes > 0) {
      isOvertime = elapsedSec >= activeSession.plannedDurationMinutes * 60;
    }

    tableFnbTotal = posOrders
      .filter(
        (o) =>
          o.tableId === table.id &&
          (o.paymentStatus === 'charged_to_session' || o.paymentMethod === 'BILLED_TO_TABLE') &&
          o.status !== 'cancelled' &&
          o.status !== 'settled'
      )
      .reduce((sum, o) => sum + o.finalAmount, 0);
  }

  // Visual cues based on status
  const isOccupied = table.status === 'occupied';
  const isInactive = !table.isActive || table.status === 'inactive';
  const isAvailable = table.isActive && table.status === 'available';

  return (
    <div
      className={`relative rounded-2xl border transition-all duration-200 overflow-hidden flex flex-col justify-between ${
        isOccupied
          ? isOvertime
            ? 'border-amber-500 bg-amber-500/5 dark:bg-amber-950/20 shadow-md ring-1 ring-amber-500/30'
            : 'border-felt-500 bg-felt-500/5 dark:bg-felt-950/30 shadow-md ring-1 ring-felt-500/30'
          : isInactive
          ? 'border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-slate-900/40 opacity-75'
          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-felt-400 hover:shadow-md'
      }`}
    >
      {/* Top Banner & Status Indicator */}
      <div className="p-4 sm:p-5 pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  isOccupied
                    ? isOvertime
                      ? 'bg-amber-500 animate-ping'
                      : 'bg-felt-500 animate-pulse'
                    : isInactive
                    ? 'bg-slate-400'
                    : 'bg-emerald-500'
                }`}
              />
              <span
                className={`text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                  isOccupied
                    ? isOvertime
                      ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                      : 'bg-felt-500/20 text-felt-700 dark:text-felt-300 border border-felt-500/30'
                    : isInactive
                    ? 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                    : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20'
                }`}
              >
                {isOccupied ? (isOvertime ? 'Occupied (Overtime)' : 'Occupied') : isInactive ? 'Inactive' : 'Available'}
              </span>
            </div>

            <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white mt-1.5 truncate">
              {table.name}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {category?.name || 'Standard Table'}
            </p>
          </div>

          <button
            onClick={() => onEditTable(table)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Edit Table"
          >
            <Edit2 className="w-4 h-4" />
          </button>
        </div>

        {/* Pricing tag */}
        <div className="mt-3 flex items-center justify-between text-xs py-1.5 px-3 rounded-xl bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300">
          <span className="truncate pr-1">
            {activeSession?.pricingRuleApplied ? activeSession.pricingRuleApplied : dynamicRateInfo.ruleName}:
          </span>
          <span className="font-bold text-slate-900 dark:text-white shrink-0">
            {formatCurrency(effectiveRate)}/hr
          </span>
        </div>
      </div>

      {/* Middle: Active Session Live Metrics OR Table Specs */}
      <div className="px-4 sm:px-5 py-2">
        {isOccupied && activeSession ? (
          <div className="p-3.5 rounded-xl bg-slate-900 text-white border border-slate-800 shadow-inner">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span className="flex items-center gap-1 truncate max-w-[140px]">
                <User className="w-3.5 h-3.5 text-felt-400 shrink-0" />
                <span className="truncate">{activeSession.customerName || 'Walk-in'}</span>
              </span>
              <span className="font-mono text-felt-400 font-semibold">
                {formatCurrency(activeSession.hourlyRate)}/hr
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 items-center">
              <div>
                <span className="text-[10px] uppercase font-semibold text-slate-400">
                  Elapsed Time
                </span>
                <p className="font-mono text-lg sm:text-xl font-bold text-white tracking-wider">
                  {formatDurationHMS(elapsedSec)}
                </p>
              </div>

              <div className="text-right">
                <span className="text-[10px] uppercase font-semibold text-slate-400">
                  {tableFnbTotal > 0 ? 'Total Due' : 'Est. Amount'}
                </span>
                <p className="text-lg sm:text-xl font-extrabold text-felt-400 font-mono">
                  {formatCurrency(currentCharge + tableFnbTotal)}
                </p>
                {tableFnbTotal > 0 && (
                  <p className="text-[10px] text-amber-400 font-medium">
                    (Time: {formatCurrency(currentCharge)} + Café: {formatCurrency(tableFnbTotal)})
                  </p>
                )}
              </div>
            </div>

            {/* Planned vs Overtime Indicator */}
            {activeSession.plannedDurationMinutes > 0 && (
              <div className="mt-2 pt-2 border-t border-slate-800 flex items-center justify-between text-[11px]">
                <span className="text-slate-400">
                  Target: {activeSession.plannedDurationMinutes}m
                </span>
                {isOvertime ? (
                  <span className="flex items-center gap-1 font-bold text-amber-400">
                    <AlertTriangle className="w-3 h-3" />
                    Overtime Active
                  </span>
                ) : (
                  <span className="text-felt-400 font-medium">
                    {Math.max(0, Math.ceil((activeSession.plannedDurationMinutes * 60 - elapsedSec) / 60))}m left
                  </span>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="py-3 px-1 text-xs text-slate-500 dark:text-slate-400 space-y-1">
            <p className="italic line-clamp-2">
              {table.notes || 'Ready for play. Select Start Session to allocate player.'}
            </p>
          </div>
        )}
      </div>

      {/* Card Action Footer */}
      <div className="p-4 sm:p-5 pt-3 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/50">
        {isOccupied ? (
          <button
            onClick={() => onEndSession(table.id)}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs sm:text-sm shadow-md active:scale-98 transition-all"
          >
            <SquareCheckBig className="w-4 h-4" />
            <span>Bill & End Session</span>
          </button>
        ) : isAvailable ? (
          <button
            onClick={() => onStartSession(table.id)}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-felt-600 hover:bg-felt-700 text-white font-bold text-xs sm:text-sm shadow-sm active:scale-98 transition-all"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Start Session</span>
          </button>
        ) : (
          <button
            onClick={() => toggleTableActive(table.id)}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs sm:text-sm transition-all"
          >
            <Power className="w-4 h-4" />
            <span>Activate Table</span>
          </button>
        )}
      </div>
    </div>
  );
};

