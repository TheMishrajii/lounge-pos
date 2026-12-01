import React from 'react';
import { useLounge } from '../../context/LoungeContext';
import {
  calculateCurrentCharge,
  formatCurrency,
  formatDateTime,
  formatDurationHMS,
  formatMinutesHuman,
  getElapsedSeconds,
} from '../../utils/pricing';
import {
  PlayCircle,
  Clock,
  SquareCheckBig,
  Plus,
  AlertTriangle,
  User,
  Phone,
  FileText,
  DollarSign,
  Flame,
} from 'lucide-react';
import { NotificationBanner } from '../common/NotificationBanner';

interface ActiveSessionsViewProps {
  onStartSession: (tableId?: string) => void;
  onEndSession: (tableId: string) => void;
}

export const ActiveSessionsView: React.FC<ActiveSessionsViewProps> = ({
  onStartSession,
  onEndSession,
}) => {
  const { activeSessions, currentTime, tables, settings, posOrders } = useLounge();

  const availableTablesCount = tables.filter((t) => t.isActive && t.status === 'available').length;

  return (
    <div className="space-y-6">
      <NotificationBanner onEndSessionClick={onEndSession} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Active Game Sessions
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-felt-500/10 text-felt-600 dark:text-felt-400 border border-felt-500/20">
              {activeSessions.length} Live
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Continuously updating timers, per-minute billing metrics, and overtime management
          </p>
        </div>

        <button
          onClick={() => onStartSession()}
          disabled={availableTablesCount === 0}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-felt-600 hover:bg-felt-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xs sm:text-sm shadow-sm transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Start New Session</span>
        </button>
      </div>

      {/* Active Sessions Grid / Cards */}
      {activeSessions.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm max-w-lg mx-auto">
          <div className="w-16 h-16 mx-auto rounded-3xl bg-felt-50 dark:bg-felt-950/50 text-felt-600 flex items-center justify-center mb-4">
            <PlayCircle className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            No tables currently in play
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
            There are {availableTablesCount} tables available for immediate play. Click the button below to allocate a table and start the digital meter.
          </p>
          <button
            onClick={() => onStartSession()}
            disabled={availableTablesCount === 0}
            className="mt-5 px-5 py-2.5 rounded-xl bg-felt-600 hover:bg-felt-700 text-white font-bold text-xs sm:text-sm shadow-md transition-all"
          >
            Start Session Now
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {activeSessions.map((session) => {
            const elapsedSec = getElapsedSeconds(session.startTime, currentTime.toISOString());
            const currentCharge = calculateCurrentCharge(
              elapsedSec,
              session.hourlyRate,
              session.advanceAmountPaid || 0,
              settings.billingCalculationMode,
              settings.minimumSessionCharge
            );

            const sessionFnbTotal = posOrders
              .filter(
                (o) =>
                  o.tableId === session.tableId &&
                  (o.paymentStatus === 'charged_to_session' || o.paymentMethod === 'BILLED_TO_TABLE') &&
                  o.status !== 'cancelled' &&
                  o.status !== 'settled'
              )
              .reduce((sum, o) => sum + o.finalAmount, 0);

            const isOvertime =
              session.plannedDurationMinutes > 0 &&
              elapsedSec >= session.plannedDurationMinutes * 60;

            const overtimeSec = isOvertime
              ? elapsedSec - session.plannedDurationMinutes * 60
              : 0;

            const plannedSeconds = session.plannedDurationMinutes * 60;
            const progressPercent =
              plannedSeconds > 0 ? Math.min(100, (elapsedSec / plannedSeconds) * 100) : 0;

            return (
              <div
                key={session.id}
                className={`rounded-3xl border transition-all overflow-hidden bg-white dark:bg-slate-900 shadow-md flex flex-col justify-between ${
                  isOvertime
                    ? 'border-amber-500 ring-2 ring-amber-500/30'
                    : 'border-slate-200 dark:border-slate-800 hover:border-felt-500'
                }`}
              >
                {/* Header */}
                <div
                  className={`p-5 border-b ${
                    isOvertime
                      ? 'bg-amber-500/10 border-amber-500/30'
                      : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2.5 h-2.5 rounded-full ${
                            isOvertime ? 'bg-amber-500 animate-ping' : 'bg-felt-500 animate-pulse'
                          }`}
                        />
                        <span className="text-[11px] font-bold uppercase tracking-wider text-felt-600 dark:text-felt-400">
                          {session.categoryName}
                        </span>
                      </div>
                      <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mt-1">
                        {session.tableName}
                      </h3>
                    </div>

                    <div className="text-right">
                      <span className="text-xs text-slate-500">Rate applied</span>
                      <p className="font-mono font-bold text-sm text-slate-900 dark:text-white">
                        {formatCurrency(session.hourlyRate)}/hr
                      </p>
                    </div>
                  </div>

                  {/* Overtime Alert Ribbon */}
                  {isOvertime && (
                    <div className="mt-3 p-2.5 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-900 dark:text-amber-200 text-xs font-semibold flex items-center justify-between animate-pulse">
                      <span className="flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-amber-600" />
                        Planned duration ({session.plannedDurationMinutes}m) exceeded!
                      </span>
                      <span className="font-mono font-bold">
                        +{formatDurationHMS(overtimeSec)} Overtime
                      </span>
                    </div>
                  )}
                </div>

                {/* Meter Body */}
                <div className="p-6 space-y-5">
                  {/* Digital Clock Counters */}
                  <div className="p-5 rounded-2xl bg-slate-950 text-white border border-slate-800 grid grid-cols-2 gap-4 items-center">
                    <div>
                      <div className="flex items-center gap-1.5 text-slate-400 text-xs font-semibold uppercase">
                        <Clock className="w-3.5 h-3.5 text-felt-400" />
                        <span>Elapsed Time</span>
                      </div>
                      <p className="font-mono text-2xl sm:text-3xl font-extrabold text-white mt-1 tracking-wider">
                        {formatDurationHMS(elapsedSec)}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {Math.max(1, Math.round(elapsedSec / 60))} mins played
                      </p>
                    </div>

                    <div className="text-right">
                      <div className="flex items-center justify-end gap-1.5 text-slate-400 text-xs font-semibold uppercase">
                        <DollarSign className="w-3.5 h-3.5 text-felt-400" />
                        <span>{sessionFnbTotal > 0 ? 'Total Due' : 'Running Charge'}</span>
                      </div>
                      <p className="font-mono text-2xl sm:text-3xl font-extrabold text-felt-400 mt-1">
                        {formatCurrency(currentCharge + sessionFnbTotal)}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {sessionFnbTotal > 0
                          ? `Time: ${formatCurrency(currentCharge)} + Café: ${formatCurrency(sessionFnbTotal)}`
                          : settings.billingCalculationMode === 'EXACT_PER_MINUTE'
                          ? 'Per-minute exact'
                          : 'Per lounge policy'}
                      </p>
                    </div>
                  </div>

                  {/* Duration Progress bar (if planned) */}
                  {session.plannedDurationMinutes > 0 && (
                    <div>
                      <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                        <span>
                          Target Duration: <strong>{session.plannedDurationMinutes} mins</strong>
                        </span>
                        <span>
                          {isOvertime ? (
                            <strong className="text-amber-500">Exceeded</strong>
                          ) : (
                            `${Math.max(0, Math.ceil((plannedSeconds - elapsedSec) / 60))} mins remaining`
                          )}
                        </span>
                      </div>
                      <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            isOvertime ? 'bg-amber-500' : 'bg-felt-500'
                          }`}
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Customer and Session Meta */}
                  <div className="text-xs space-y-2 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-slate-500">
                        <User className="w-3.5 h-3.5" /> Customer:
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {session.customerName || 'Walk-in Guest'}
                        {session.customerPhone && ` (${session.customerPhone})`}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Started At:</span>
                      <span className="font-mono font-medium">
                        {formatDateTime(session.startTime)}
                      </span>
                    </div>

                    {session.notes && (
                      <div className="pt-1 text-[11px] text-slate-500 italic">
                        Note: {session.notes}
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Action */}
                <div className="p-5 pt-0">
                  <button
                    onClick={() => onEndSession(session.tableId)}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-amber-600 hover:bg-amber-700 active:scale-98 text-white font-bold text-sm shadow-md transition-all"
                  >
                    <SquareCheckBig className="w-4 h-4" />
                    <span>Bill & End Session</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

