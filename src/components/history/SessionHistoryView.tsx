import React, { useState } from 'react';
import { useLounge } from '../../context/LoungeContext';
import { CompletedSession } from '../../types';
import {
  formatCurrency,
  formatDateTime,
  formatMinutesHuman,
} from '../../utils/pricing';
import {
  ReceiptText,
  Search,
  Filter,
  Calendar,
  Eye,
  QrCode,
  Banknote,
} from 'lucide-react';
import { ExportMonthlySalesButton } from '../common/ExportMonthlySalesButton';

interface SessionHistoryViewProps {
  onViewBill: (session: CompletedSession) => void;
}

export const SessionHistoryView: React.FC<SessionHistoryViewProps> = ({ onViewBill }) => {
  const { completedSessions, currentTime } = useLounge();
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'yesterday' | 'week'>('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'CASH' | 'UPI'>('all');

  const todayStr = currentTime.toISOString().split('T')[0];
  const yesterday = new Date(currentTime.getTime() - 86400000);
  const yesterdayStr = yesterday.toISOString().split('T')[0];
  const oneWeekAgoMs = currentTime.getTime() - 86400000 * 7;

  const filteredSessions = completedSessions.filter((session) => {
    // Search
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      const matchTable = session.tableName.toLowerCase().includes(term);
      const matchCustomer = (session.customerName || '').toLowerCase().includes(term);
      const matchId = session.id.toLowerCase().includes(term);
      if (!matchTable && !matchCustomer && !matchId) return false;
    }

    // Payment Filter
    if (paymentFilter !== 'all' && session.paymentMethod !== paymentFilter) {
      return false;
    }

    // Date Filter
    if (dateFilter === 'today') {
      return session.completedAt.startsWith(todayStr);
    }
    if (dateFilter === 'yesterday') {
      return session.completedAt.startsWith(yesterdayStr);
    }
    if (dateFilter === 'week') {
      return new Date(session.completedAt).getTime() >= oneWeekAgoMs;
    }

    return true;
  });

  const totalFilteredRevenue = filteredSessions.reduce((sum, s) => sum + s.finalAmount, 0);
  const upiTotal = filteredSessions
    .filter((s) => s.paymentMethod === 'UPI')
    .reduce((sum, s) => sum + s.finalAmount, 0);
  const cashTotal = filteredSessions
    .filter((s) => s.paymentMethod === 'CASH')
    .reduce((sum, s) => sum + s.finalAmount, 0);

  return (
    <div className="space-y-6">
      {/* Header & Metric Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Session History & Billing Archive
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Audit settled sessions, view digital bills, and check cash / UPI payment splits
          </p>
        </div>

        {/* Revenue split badge & Monthly Excel Export */}
        <div className="flex flex-wrap items-center gap-3">
          <ExportMonthlySalesButton />
          <div className="px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm text-right">
            <span className="text-[11px] text-slate-500 uppercase font-semibold">Total Filtered</span>
            <p className="font-mono font-bold text-base text-felt-600 dark:text-felt-400">
              {formatCurrency(totalFilteredRevenue)}
            </p>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <span className="text-xs text-slate-500">Filtered Sessions</span>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            {filteredSessions.length}
          </p>
          <p className="text-[11px] text-slate-400">Settled and archived</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">UPI Collected</span>
            <QrCode className="w-4 h-4 text-felt-500" />
          </div>
          <p className="text-2xl font-bold text-felt-600 dark:text-felt-400 mt-1">
            {formatCurrency(upiTotal)}
          </p>
          <p className="text-[11px] text-slate-400">GPay, PhonePe, Paytm</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">Cash Collected</span>
            <Banknote className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            {formatCurrency(cashTotal)}
          </p>
          <p className="text-[11px] text-slate-400">Physical register cash</p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by table, customer, or receipt ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-felt-500"
          />
        </div>

        {/* Date and Payment Pills */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Date filter */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            {(['all', 'today', 'yesterday', 'week'] as const).map((df) => (
              <button
                key={df}
                onClick={() => setDateFilter(df)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                  dateFilter === df
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                {df === 'week' ? 'Past 7 Days' : df}
              </button>
            ))}
          </div>

          {/* Payment filter */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            {(['all', 'UPI', 'CASH'] as const).map((pf) => (
              <button
                key={pf}
                onClick={() => setPaymentFilter(pf)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase transition-colors ${
                  paymentFilter === pf
                    ? 'bg-felt-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                {pf}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* History Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        {filteredSessions.length === 0 ? (
          <div className="p-12 text-center text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            No session history records match your search criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-4">Receipt</th>
                  <th className="py-3.5 px-4">Table & Category</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Time Window</th>
                  <th className="py-3.5 px-4">Duration</th>
                  <th className="py-3.5 px-4">Rate</th>
                  <th className="py-3.5 px-4">Amount</th>
                  <th className="py-3.5 px-4">Payment</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredSessions.map((session) => (
                  <tr
                    key={session.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono font-bold text-xs text-slate-600 dark:text-slate-400">
                      #{session.id.slice(-6)}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {session.tableName}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {session.categoryName}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300">
                      {session.customerName || 'Walk-in'}
                    </td>

                    <td className="py-3.5 px-4 text-xs font-mono text-slate-600 dark:text-slate-400">
                      <div>{formatDateTime(session.startTime).split(',')[1]}</div>
                      <div className="text-[11px] text-slate-500">to {formatDateTime(session.endTime).split(',')[1]}</div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {formatMinutesHuman(session.durationMinutes)}
                      </span>
                      {session.overtimeMinutes > 0 && (
                        <div className="text-[11px] text-amber-600 font-medium">
                          +{session.overtimeMinutes}m OT
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 font-mono text-xs text-slate-500">
                      {formatCurrency(session.hourlyRate)}/hr
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="font-mono font-extrabold text-slate-900 dark:text-white text-sm">
                        {formatCurrency(session.finalAmount)}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          session.paymentMethod === 'UPI'
                            ? 'bg-felt-500/10 text-felt-700 dark:text-felt-300 border border-felt-500/20'
                            : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20'
                        }`}
                      >
                        {session.paymentMethod === 'UPI' ? (
                          <QrCode className="w-3 h-3" />
                        ) : (
                          <Banknote className="w-3 h-3" />
                        )}
                        {session.paymentMethod}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => onViewBill(session)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View Bill</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

