import React, { useState } from 'react';
import { useLounge } from '../../context/LoungeContext';
import { LoungeBooking, BookingStatus } from '../../types';
import { BookingModal } from './BookingModal';
import { formatCurrency } from '../../utils/pricing';
import {
  CalendarCheck,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  User,
  Phone,
  Play,
  XCircle,
  AlertCircle,
  Edit2,
  QrCode,
  Banknote,
  Globe,
} from 'lucide-react';

export const BookingsView: React.FC = () => {
  const { bookings, tables, convertBookingToSession, cancelBooking, currentTime } = useLounge();

  const todayStr = currentTime.toISOString().split('T')[0];
  const tomorrow = new Date(currentTime.getTime() + 86400000);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'tomorrow' | 'upcoming'>('today');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [bookingToEdit, setBookingToEdit] = useState<LoungeBooking | null>(null);
  const [actionMessage, setActionMessage] = useState<{ text: string; isError?: boolean } | null>(null);

  const filteredBookings = bookings.filter((b) => {
    // Search
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      const matchName = b.customerName.toLowerCase().includes(term);
      const matchPhone = b.contactNumber.includes(term);
      const matchRef = b.bookingReference.toLowerCase().includes(term);
      const matchTable = (b.tableName || '').toLowerCase().includes(term);
      if (!matchName && !matchPhone && !matchRef && !matchTable) return false;
    }

    // Status filter
    if (statusFilter !== 'all' && b.status !== statusFilter) {
      return false;
    }

    // Date filter
    if (dateFilter === 'today' && b.bookingDate !== todayStr) {
      return false;
    }
    if (dateFilter === 'tomorrow' && b.bookingDate !== tomorrowStr) {
      return false;
    }
    if (dateFilter === 'upcoming' && b.bookingDate < todayStr) {
      return false;
    }

    return true;
  });

  const handleOpenAdd = () => {
    setBookingToEdit(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (booking: LoungeBooking) => {
    setBookingToEdit(booking);
    setIsModalOpen(true);
  };

  const handleCheckIn = (booking: LoungeBooking) => {
    const res = convertBookingToSession(booking.id, booking.tableId || undefined);
    if (!res.success) {
      setActionMessage({ text: res.message || 'Could not check in booking.', isError: true });
    } else {
      setActionMessage({ text: `Booking #${booking.bookingReference} checked in! Live session started.` });
    }
    setTimeout(() => setActionMessage(null), 4000);
  };

  const handleCancel = (booking: LoungeBooking) => {
    if (window.confirm(`Cancel booking #${booking.bookingReference} for ${booking.customerName}?`)) {
      cancelBooking(booking.id, 'Cancelled by counter staff');
      setActionMessage({ text: `Booking #${booking.bookingReference} cancelled.` });
      setTimeout(() => setActionMessage(null), 3000);
    }
  };

  const getStatusBadge = (status: BookingStatus) => {
    switch (status) {
      case 'confirmed':
        return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20';
      case 'pending':
        return 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20';
      case 'checked_in':
        return 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/20';
      case 'completed':
        return 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300';
      case 'cancelled':
        return 'bg-red-500/10 text-red-700 dark:text-red-400 border border-red-500/20';
      case 'no_show':
        return 'bg-purple-500/10 text-purple-700 dark:text-purple-400';
      default:
        return 'bg-slate-100 text-slate-700';
    }
  };

  return (
    <div className="space-y-6">
      {/* Action Banner */}
      {actionMessage && (
        <div
          className={`p-3 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-between ${
            actionMessage.isError
              ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
              : 'bg-felt-500/10 border-felt-500/30 text-felt-700 dark:text-felt-300'
          }`}
        >
          <span>{actionMessage.text}</span>
          <button onClick={() => setActionMessage(null)} className="p-1">
            ✕
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Table Bookings & Reservations
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-felt-500/10 text-felt-600 dark:text-felt-400 border border-felt-500/20">
              {bookings.filter((b) => b.status === 'confirmed').length} Confirmed
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Manage advance reservations, prevent double-bookings, and convert directly to active play
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-felt-600 hover:bg-felt-700 text-white font-bold text-xs sm:text-sm shadow-sm transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>New Reservation</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by customer name, phone, or reference..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-felt-500"
          />
        </div>

        {/* Date Filter Pills */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            {(['today', 'tomorrow', 'upcoming', 'all'] as const).map((df) => (
              <button
                key={df}
                onClick={() => setDateFilter(df)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                  dateFilter === df
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                {df === 'upcoming' ? 'Upcoming All' : df}
              </button>
            ))}
          </div>

          {/* Status selector */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
          >
            <option value="all">All Statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="pending">Pending</option>
            <option value="checked_in">Checked in</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Bookings List / Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        {filteredBookings.length === 0 ? (
          <div className="p-12 text-center text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            No reservations found matching the filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-4">Ref #</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Category & Table</th>
                  <th className="py-3.5 px-4">Scheduled Slot</th>
                  <th className="py-3.5 px-4">Duration</th>
                  <th className="py-3.5 px-4">Advance Paid</th>
                  <th className="py-3.5 px-4">Source</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredBookings.map((b) => {
                  const isToday = b.bookingDate === todayStr;
                  const canCheckIn = b.status === 'confirmed' || b.status === 'pending';

                  return (
                    <tr
                      key={b.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono font-bold text-xs text-slate-700 dark:text-slate-300">
                        {b.bookingReference}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {b.customerName}
                        </div>
                        <div className="text-[11px] text-slate-500">{b.contactNumber}</div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">
                          {b.tableName || 'Any in Category'}
                        </div>
                        <div className="text-[11px] text-slate-500">{b.categoryName}</div>
                      </td>

                      <td className="py-3.5 px-4 font-mono text-xs">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {b.bookingDate}
                        </div>
                        <div className="text-slate-500">at {b.startTime}</div>
                      </td>

                      <td className="py-3.5 px-4 font-medium text-slate-700 dark:text-slate-300">
                        {b.expectedDurationMinutes} mins
                      </td>

                      <td className="py-3.5 px-4">
                        {b.advanceAmount > 0 ? (
                          <div>
                            <span className="font-mono font-bold text-felt-600 dark:text-felt-400">
                              {formatCurrency(b.advanceAmount)}
                            </span>
                            <div className="text-[10px] text-slate-400">
                              {b.advancePaymentMethod || 'UPI'}
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-xs">None (₹0)</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-400 capitalize">
                          {b.source === 'phone' ? '📞 Phone' : b.source === 'walk_in' ? '🚶 Walk-in' : '🌐 Online'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${getStatusBadge(
                            b.status
                          )}`}
                        >
                          {b.status.replace('_', ' ')}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {canCheckIn && (
                            <button
                              onClick={() => handleCheckIn(b)}
                              className="px-2.5 py-1.5 rounded-lg bg-felt-600 hover:bg-felt-700 text-white font-bold text-xs shadow-sm flex items-center gap-1 transition-all"
                              title="Start Live Session from this booking"
                            >
                              <Play className="w-3.5 h-3.5 fill-current" />
                              <span>Check-In</span>
                            </button>
                          )}

                          <button
                            onClick={() => handleOpenEdit(b)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                            title="Edit Booking"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {b.status !== 'cancelled' && b.status !== 'completed' && (
                            <button
                              onClick={() => handleCancel(b)}
                              className="p-1.5 rounded-lg text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40"
                              title="Cancel Booking"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <BookingModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        bookingToEdit={bookingToEdit}
      />
    </div>
  );
};

