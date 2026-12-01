import React, { useState, useEffect } from 'react';
import { useLounge } from '../../context/LoungeContext';
import { LoungeBooking, BookingStatus, BookingSource, PaymentMethod } from '../../types';
import { formatCurrency } from '../../utils/pricing';
import { X, Calendar, Clock, User, Phone, CheckCircle, AlertTriangle, ShieldCheck } from 'lucide-react';

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  bookingToEdit?: LoungeBooking | null;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  isOpen,
  onClose,
  bookingToEdit,
}) => {
  const { categories, tables, addBooking, updateBooking, currentTime } = useLounge();

  const todayStr = currentTime.toISOString().split('T')[0];

  const [customerName, setCustomerName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [tableId, setTableId] = useState<string>('');
  const [bookingDate, setBookingDate] = useState(todayStr);
  const [startTime, setStartTime] = useState('19:00');
  const [expectedDuration, setExpectedDuration] = useState<number>(60);
  const [advanceAmount, setAdvanceAmount] = useState<number>(0);
  const [advancePaymentMethod, setAdvancePaymentMethod] = useState<PaymentMethod>('UPI');
  const [advancePaymentVerified, setAdvancePaymentVerified] = useState<boolean>(true);
  const [source, setSource] = useState<BookingSource>('phone');
  const [status, setStatus] = useState<BookingStatus>('confirmed');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setError('');
      if (bookingToEdit) {
        setCustomerName(bookingToEdit.customerName);
        setContactNumber(bookingToEdit.contactNumber);
        setCategoryId(bookingToEdit.categoryId);
        setTableId(bookingToEdit.tableId || '');
        setBookingDate(bookingToEdit.bookingDate);
        setStartTime(bookingToEdit.startTime);
        setExpectedDuration(bookingToEdit.expectedDurationMinutes);
        setAdvanceAmount(bookingToEdit.advanceAmount || 0);
        setAdvancePaymentMethod((bookingToEdit.advancePaymentMethod as PaymentMethod) || 'UPI');
        setAdvancePaymentVerified(bookingToEdit.advancePaymentVerified ?? true);
        setSource(bookingToEdit.source);
        setStatus(bookingToEdit.status);
        setNotes(bookingToEdit.notes || '');
      } else {
        setCustomerName('');
        setContactNumber('');
        setCategoryId(categories[0]?.id || '');
        setTableId('');
        setBookingDate(todayStr);
        setStartTime('19:30');
        setExpectedDuration(60);
        setAdvanceAmount(0);
        setAdvancePaymentMethod('UPI');
        setAdvancePaymentVerified(true);
        setSource('phone');
        setStatus('confirmed');
        setNotes('');
      }
    }
  }, [isOpen, bookingToEdit, categories, todayStr]);

  if (!isOpen) return null;

  // Filter tables by selected category
  const filteredTables = tables.filter((t) => !categoryId || t.categoryId === categoryId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      setError('Please provide customer name.');
      return;
    }
    if (!contactNumber.trim()) {
      setError('Please provide contact phone number.');
      return;
    }
    if (!categoryId) {
      setError('Please select category preference.');
      return;
    }
    if (!startTime) {
      setError('Please select a booking start time.');
      return;
    }

    const categoryObj = categories.find((c) => c.id === categoryId);
    const tableObj = tables.find((t) => t.id === tableId);

    const payload = {
      customerName: customerName.trim(),
      contactNumber: contactNumber.trim(),
      categoryId,
      categoryName: categoryObj?.name || 'Snooker / Pool',
      tableId: tableId || null,
      tableName: tableObj?.name || undefined,
      bookingDate,
      startTime,
      expectedDurationMinutes: expectedDuration,
      advanceAmount: Number(advanceAmount) || 0,
      advancePaymentMethod: Number(advanceAmount) > 0 ? advancePaymentMethod : undefined,
      advancePaymentVerified: Number(advanceAmount) > 0 ? advancePaymentVerified : false,
      status,
      source,
      notes: notes.trim(),
    };

    if (bookingToEdit) {
      const res = updateBooking(bookingToEdit.id, payload);
      if (!res.success) {
        setError(res.message || 'Failed to update booking.');
        return;
      }
    } else {
      const res = addBooking(payload);
      if (!res.success) {
        setError(res.message || 'Failed to create booking.');
        return;
      }
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-felt-600 text-white">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                {bookingToEdit ? `Edit Booking (${bookingToEdit.bookingReference})` : 'Create Table Reservation'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Log reservations from phone, walk-in, or web requests
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
          {error && (
            <div className="p-3 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl">
              {error}
            </div>
          )}

          {/* Customer Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Customer Name <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  placeholder="e.g. Ramesh Patel"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-felt-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Contact Number <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="tel"
                  required
                  placeholder="+91 98765 43210"
                  value={contactNumber}
                  onChange={(e) => setContactNumber(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-felt-500"
                />
              </div>
            </div>
          </div>

          {/* Booking Source & Status */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Booking Source
              </label>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value as BookingSource)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="phone">📞 Phone Call</option>
                <option value="walk_in">🚶 Walk-in Advance</option>
                <option value="online">🌐 Online / Website Request</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Booking Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as BookingStatus)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="confirmed">Confirmed</option>
                <option value="pending">Pending</option>
                <option value="checked_in">Checked in</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
                <option value="no_show">No-Show</option>
              </select>
            </div>
          </div>

          {/* Table Allocation & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Category Preference <span className="text-red-500">*</span>
              </label>
              <select
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  setTableId(''); // reset table when category changes
                }}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Assigned Table (Optional)
              </label>
              <select
                value={tableId}
                onChange={(e) => setTableId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="">Any Available in Category</option>
                {filteredTables.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Date, Time & Expected Duration */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                required
                value={bookingDate}
                onChange={(e) => setBookingDate(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Start Time <span className="text-red-500">*</span>
              </label>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Duration (mins)
              </label>
              <select
                value={expectedDuration}
                onChange={(e) => setExpectedDuration(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value={30}>30 mins</option>
                <option value={60}>60 mins (1 hr)</option>
                <option value={90}>90 mins (1.5 hrs)</option>
                <option value={120}>120 mins (2 hrs)</option>
                <option value={180}>180 mins (3 hrs)</option>
              </select>
            </div>
          </div>

          {/* Advance Payment Section */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Advance Deposit Amount (₹)
                </span>
                <p className="text-[11px] text-slate-500">
                  Credited and deducted from the session's final bill
                </p>
              </div>
              <div className="w-28 relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-bold">
                  ₹
                </span>
                <input
                  type="number"
                  min="0"
                  step="50"
                  value={advanceAmount}
                  onChange={(e) => setAdvanceAmount(Number(e.target.value))}
                  className="w-full pl-6 pr-2 py-1 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-right"
                />
              </div>
            </div>

            {Number(advanceAmount) > 0 && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-400">Payment Collection Mode:</span>
                <div className="flex items-center gap-2">
                  <select
                    value={advancePaymentMethod}
                    onChange={(e) => setAdvancePaymentMethod(e.target.value as PaymentMethod)}
                    className="px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                  >
                    <option value="UPI">UPI (GPay/PhonePe)</option>
                    <option value="CASH">Physical Cash</option>
                  </select>
                </div>
              </div>
            )}

            {source === 'online' && (
              <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-300">
                <strong>Online Request Notice:</strong> Payment gateway verification requires a connected Razorpay/PayU merchant account. Unverified online screenshots are not auto-confirmed.
              </div>
            )}
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
              Booking Notes
            </label>
            <input
              type="text"
              placeholder="e.g. Birthday reservation / tournament match practice"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          {/* Submit */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-bold rounded-xl bg-felt-600 hover:bg-felt-700 text-white shadow-sm"
            >
              {bookingToEdit ? 'Save Changes' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

