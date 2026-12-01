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
  Grid,
  PlayCircle,
  CheckCircle2,
  TrendingUp,
  Clock,
  Sparkles,
  ReceiptText,
  AlertCircle,
  Plus,
  Play,
  QrCode,
  Banknote,
  SquareCheckBig,
} from 'lucide-react';
import { NotificationBanner } from '../common/NotificationBanner';
import { CompletedSession } from '../../types';

interface DashboardViewProps {
  onStartSession: (tableId?: string) => void;
  onEndSession: (tableId: string) => void;
  onViewBill: (session: CompletedSession) => void;
  onNavigateToTables: () => void;
  onNavigateToSessions: () => void;
  onNavigateToHistory: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onStartSession,
  onEndSession,
  onViewBill,
  onNavigateToTables,
  onNavigateToSessions,
  onNavigateToHistory,
}) => {
  const { tables, activeSessions, completedSessions, bookings, posOrders, currentTime, settings } = useLounge();

  // Compute live actual metrics
  const totalTablesCount = tables.length;
  const availableTablesCount = tables.filter((t) => t.status === 'available' && t.isActive).length;
  const occupiedTablesCount = tables.filter((t) => t.status === 'occupied').length;
  const inactiveTablesCount = tables.filter((t) => !t.isActive || t.status === 'inactive').length;

  // Filter completed sessions for "Today" (local date match)
  const todayIsoPrefix = currentTime.toISOString().split('T')[0];
  const todayCompletedSessions = completedSessions.filter((s) => {
    return s.completedAt.startsWith(todayIsoPrefix);
  });

  const todaySessionRevenue = todayCompletedSessions.reduce((sum, s) => sum + s.finalAmount, 0);

  const todayOrders = posOrders.filter(
    (o) => o.createdAt.startsWith(todayIsoPrefix) && o.status !== 'cancelled'
  );
  const todayFnbRevenue = todayOrders.reduce((sum, o) => sum + o.finalAmount, 0);
  const todayTotalRevenue = todaySessionRevenue + todayFnbRevenue;

  const todayConfirmedBookings = bookings.filter(
    (b) => b.bookingDate === todayIsoPrefix && b.status === 'confirmed'
  );

  // Live estimated revenue from currently running active sessions
  const liveActiveRevenue = activeSessions.reduce((sum, s) => {
    const elapsedSec = getElapsedSeconds(s.startTime, currentTime.toISOString());
    return sum + calculateCurrentCharge(elapsedSec, s.hourlyRate);
  }, 0);

  const kpis = [
    {
      title: 'Total Tables',
      value: totalTablesCount,
      subtext: `${availableTablesCount} ready to play`,
      icon: Grid,
      color: 'blue',
      onClick: onNavigateToTables,
    },
    {
      title: 'Active Sessions',
      value: activeSessions.length,
      subtext: `~${formatCurrency(liveActiveRevenue)} live meter`,
      icon: PlayCircle,
      color: 'amber',
      onClick: onNavigateToSessions,
    },
    {
      title: "Today's Total Revenue",
      value: formatCurrency(todayTotalRevenue),
      subtext: `Tables: ${formatCurrency(todaySessionRevenue)} · F&B: ${formatCurrency(todayFnbRevenue)}`,
      icon: TrendingUp,
      color: 'green',
      onClick: onNavigateToHistory,
    },
    {
      title: "Today's Bookings",
      value: todayConfirmedBookings.length,
      subtext: `${bookings.length} reservations on file`,
      icon: CheckCircle2,
      color: 'emerald',
      onClick: onNavigateToTables,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Alert Banner for any expired sessions */}
      <NotificationBanner onEndSessionClick={onEndSession} />

      {/* Welcome & Quick Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-felt-950 text-white shadow-xl border border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">🎱</span>
            <span className="text-xs uppercase tracking-widest text-felt-400 font-bold">
              Desk Operations Hub
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">
            Welcome to {settings.loungeName}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
            Real-time table allocation, precision per-minute billing, and automated overtime alerts.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => onStartSession()}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-felt-600 hover:bg-felt-500 active:scale-95 text-white font-bold text-sm shadow-lg shadow-felt-900/40 transition-all"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>New Session</span>
          </button>
        </div>
      </div>

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <div
              key={idx}
              onClick={kpi.onClick}
              className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {kpi.title}
                </span>
                <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 group-hover:bg-felt-500 group-hover:text-white transition-colors">
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-2">
                <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  {kpi.value}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {kpi.subtext}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Grid: Active Sessions (Left) & Recently Completed (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Active Sessions List (7 cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col">
          <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-felt-500 animate-ping" />
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                Current Active Sessions ({activeSessions.length})
              </h3>
            </div>
            {activeSessions.length > 0 && (
              <button
                onClick={onNavigateToSessions}
                className="text-xs font-semibold text-felt-600 dark:text-felt-400 hover:underline"
              >
                View all live
              </button>
            )}
          </div>

          <div className="p-5 flex-1">
            {activeSessions.length === 0 ? (
              <div className="text-center py-12 px-4">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mb-3">
                  <Clock className="w-6 h-6" />
                </div>
                <h4 className="font-semibold text-slate-800 dark:text-slate-200 text-sm">
                  No active sessions right now
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                  All active tables are idle. Start a session when players check in at the counter.
                </p>
                <button
                  onClick={() => onStartSession()}
                  className="mt-4 px-4 py-2 rounded-xl bg-felt-600 hover:bg-felt-700 text-white font-semibold text-xs shadow-sm transition-colors inline-flex items-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Start First Session</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {activeSessions.map((session) => {
                  const elapsedSec = getElapsedSeconds(session.startTime, currentTime.toISOString());
                  const charge = calculateCurrentCharge(elapsedSec, session.hourlyRate);
                  const isOvertime =
                    session.plannedDurationMinutes > 0 &&
                    elapsedSec >= session.plannedDurationMinutes * 60;

                  return (
                    <div
                      key={session.id}
                      className={`p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isOvertime
                          ? 'border-amber-500/50 bg-amber-500/10'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 hover:border-slate-300'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 dark:text-white text-sm sm:text-base">
                            {session.tableName}
                          </span>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                            {session.categoryName}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Player: <strong className="text-slate-700 dark:text-slate-300">{session.customerName || 'Walk-in'}</strong> · Rate: {formatCurrency(session.hourlyRate)}/hr
                        </p>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4">
                        <div className="text-right">
                          <p className="font-mono text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                            {formatDurationHMS(elapsedSec)}
                          </p>
                          <p className="text-xs font-extrabold text-felt-600 dark:text-felt-400 font-mono">
                            {formatCurrency(charge)}
                          </p>
                        </div>

                        <button
                          onClick={() => onEndSession(session.tableId)}
                          className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 active:scale-95 transition-all"
                        >
                          <SquareCheckBig className="w-3.5 h-3.5" />
                          <span>Bill & End</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Recently Completed Sessions (5 cols) */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col">
          <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ReceiptText className="w-4 h-4 text-felt-500" />
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                Recent Completed Sessions
              </h3>
            </div>
            <button
              onClick={onNavigateToHistory}
              className="text-xs font-semibold text-felt-600 dark:text-felt-400 hover:underline"
            >
              Full History
            </button>
          </div>

          <div className="p-5 flex-1 overflow-y-auto max-h-[420px]">
            {completedSessions.length === 0 ? (
              <div className="text-center py-12 text-xs text-slate-500">
                No completed sessions logged yet.
              </div>
            ) : (
              <div className="space-y-3">
                {completedSessions.slice(0, 6).map((session) => (
                  <div
                    key={session.id}
                    onClick={() => onViewBill(session)}
                    className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 hover:border-felt-400 dark:hover:border-felt-700 bg-white dark:bg-slate-800/40 transition-all cursor-pointer group flex items-center justify-between"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="font-semibold text-xs sm:text-sm text-slate-900 dark:text-white truncate group-hover:text-felt-600 dark:group-hover:text-felt-400 transition-colors">
                        {session.tableName}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {formatMinutesHuman(session.durationMinutes)} · {session.customerName || 'Walk-in'}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="font-mono font-bold text-xs sm:text-sm text-slate-900 dark:text-white">
                        {formatCurrency(session.finalAmount)}
                      </p>
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                        {session.paymentMethod === 'UPI' ? (
                          <QrCode className="w-2.5 h-2.5 text-felt-500" />
                        ) : (
                          <Banknote className="w-2.5 h-2.5 text-emerald-500" />
                        )}
                        {session.paymentMethod}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

