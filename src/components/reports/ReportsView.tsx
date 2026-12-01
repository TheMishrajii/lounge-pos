import React, { useState } from 'react';
import { useLounge } from '../../context/LoungeContext';
import { formatCurrency, formatMinutesHuman } from '../../utils/pricing';
import {
  BarChart3,
  TrendingUp,
  Calendar,
  Grid,
  Clock,
  UtensilsCrossed,
  CalendarCheck,
  DollarSign,
  QrCode,
  Banknote,
  Percent,
} from 'lucide-react';
import { ExportMonthlySalesButton } from '../common/ExportMonthlySalesButton';

export const ReportsView: React.FC = () => {
  const { completedSessions, posOrders, tables, categories, bookings, currentTime } = useLounge();

  // Time Window Selector
  const [dateRangeFilter, setDateRangeFilter] = useState<'today' | 'yesterday' | 'week' | 'month' | 'custom'>('week');

  const todayStr = currentTime.toISOString().split('T')[0];
  const [customStart, setCustomStart] = useState(todayStr);
  const [customEnd, setCustomEnd] = useState(todayStr);

  // Calculate Date Bounds
  const getFilterBounds = () => {
    const now = currentTime.getTime();
    if (dateRangeFilter === 'today') {
      const start = new Date(currentTime);
      start.setHours(0, 0, 0, 0);
      return { startMs: start.getTime(), endMs: now, label: 'Today' };
    }
    if (dateRangeFilter === 'yesterday') {
      const yStart = new Date(now - 86400000);
      yStart.setHours(0, 0, 0, 0);
      const yEnd = new Date(now - 86400000);
      yEnd.setHours(23, 59, 59, 999);
      return { startMs: yStart.getTime(), endMs: yEnd.getTime(), label: 'Yesterday' };
    }
    if (dateRangeFilter === 'week') {
      return { startMs: now - 86400000 * 7, endMs: now, label: 'Past 7 Days' };
    }
    if (dateRangeFilter === 'month') {
      return { startMs: now - 86400000 * 30, endMs: now, label: 'Past 30 Days' };
    }
    // Custom
    const cStart = new Date(`${customStart}T00:00:00`).getTime();
    const cEnd = new Date(`${customEnd}T23:59:59`).getTime();
    return { startMs: cStart, endMs: cEnd, label: `${customStart} to ${customEnd}` };
  };

  const { startMs, endMs, label } = getFilterBounds();

  // Filter Completed Sessions
  const filteredSessions = completedSessions.filter((s) => {
    const timeMs = new Date(s.completedAt).getTime();
    return timeMs >= startMs && timeMs <= endMs;
  });

  // Filter Settled POS Orders
  const filteredOrders = posOrders.filter((o) => {
    if (o.status === 'cancelled') return false;
    const timeMs = new Date(o.createdAt).getTime();
    return timeMs >= startMs && timeMs <= endMs;
  });

  // Filter Bookings
  const filteredBookings = bookings.filter((b) => {
    const timeMs = new Date(b.createdAt).getTime();
    return timeMs >= startMs && timeMs <= endMs;
  });

  // 1. REVENUE TOTALS
  const tableSessionRevenue = filteredSessions.reduce((sum, s) => sum + s.finalAmount, 0);
  const fnbRevenue = filteredOrders.reduce((sum, o) => sum + o.finalAmount, 0);
  const totalCombinedRevenue = tableSessionRevenue + fnbRevenue;

  // Payment Breakdown
  const upiRevenue =
    filteredSessions.filter((s) => s.paymentMethod === 'UPI').reduce((sum, s) => sum + s.finalAmount, 0) +
    filteredOrders.filter((o) => o.paymentMethod === 'UPI').reduce((sum, o) => sum + o.finalAmount, 0);

  const cashRevenue =
    filteredSessions.filter((s) => s.paymentMethod === 'CASH').reduce((sum, s) => sum + s.finalAmount, 0) +
    filteredOrders.filter((o) => o.paymentMethod === 'CASH').reduce((sum, o) => sum + o.finalAmount, 0);

  // 2. TABLE UTILIZATION METRICS
  const totalMinutesPlayed = filteredSessions.reduce((sum, s) => sum + s.durationMinutes, 0);
  const totalHoursPlayed = (totalMinutesPlayed / 60).toFixed(1);
  const avgSessionDuration = filteredSessions.length > 0 ? Math.round(totalMinutesPlayed / filteredSessions.length) : 0;

  // 3. REVENUE BY TABLE CATEGORY
  const categoryRevenueMap: { [catId: string]: { name: string; amount: number; count: number } } = {};
  categories.forEach((c) => {
    categoryRevenueMap[c.id] = { name: c.name, amount: 0, count: 0 };
  });

  filteredSessions.forEach((s) => {
    if (s.categoryId && categoryRevenueMap[s.categoryId]) {
      categoryRevenueMap[s.categoryId].amount += s.finalAmount;
      categoryRevenueMap[s.categoryId].count += 1;
    }
  });

  // 4. PEAK BUSINESS HOURS DISTRIBUTION
  // Split day into 4-hour slots: 00-04, 04-08, 08-12, 12-16, 16-20, 20-24
  const hourSlots = [
    { label: 'Night (00:00 - 08:00)', count: 0, revenue: 0 },
    { label: 'Morning (08:00 - 12:00)', count: 0, revenue: 0 },
    { label: 'Afternoon (12:00 - 16:00)', count: 0, revenue: 0 },
    { label: 'Evening Prime (16:00 - 20:00)', count: 0, revenue: 0 },
    { label: 'Late Peak (20:00 - 24:00)', count: 0, revenue: 0 },
  ];

  filteredSessions.forEach((s) => {
    const hour = new Date(s.startTime).getHours();
    if (hour < 8) {
      hourSlots[0].count += 1;
      hourSlots[0].revenue += s.finalAmount;
    } else if (hour < 12) {
      hourSlots[1].count += 1;
      hourSlots[1].revenue += s.finalAmount;
    } else if (hour < 16) {
      hourSlots[2].count += 1;
      hourSlots[2].revenue += s.finalAmount;
    } else if (hour < 20) {
      hourSlots[3].count += 1;
      hourSlots[3].revenue += s.finalAmount;
    } else {
      hourSlots[4].count += 1;
      hourSlots[4].revenue += s.finalAmount;
    }
  });

  const maxSlotCount = Math.max(...hourSlots.map((h) => h.count), 1);

  // 5. F&B TOP SELLING ITEMS
  const itemSalesMap: { [name: string]: { qty: number; revenue: number } } = {};
  filteredOrders.forEach((ord) => {
    ord.items.forEach((it) => {
      if (!itemSalesMap[it.productName]) {
        itemSalesMap[it.productName] = { qty: 0, revenue: 0 };
      }
      itemSalesMap[it.productName].qty += it.quantity;
      itemSalesMap[it.productName].revenue += it.totalPrice;
    });
  });

  const topFnbItems = Object.entries(itemSalesMap)
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  // 6. BOOKINGS CONVERSION STATS
  const totalBookings = filteredBookings.length;
  const confirmedBookings = filteredBookings.filter((b) => b.status === 'confirmed').length;
  const checkedInBookings = filteredBookings.filter((b) => b.status === 'checked_in' || b.status === 'completed').length;
  const cancelledBookings = filteredBookings.filter((b) => b.status === 'cancelled').length;

  return (
    <div className="space-y-6">
      {/* Header & Date Range Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-felt-600" />
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Business Performance & Operations Reports
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Real-time analytics computed strictly from saved session and F&B transaction data
          </p>
        </div>

        {/* Time Selector Pills & Monthly Excel Export */}
        <div className="flex flex-col items-stretch sm:items-end gap-2.5">
          <ExportMonthlySalesButton compact />
          <div className="flex items-center gap-1.5 p-1 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex-wrap">
            {(['today', 'yesterday', 'week', 'month', 'custom'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setDateRangeFilter(r)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition-all ${
                  dateRangeFilter === r
                    ? 'bg-felt-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                {r === 'week' ? 'Past 7 Days' : r === 'month' ? 'Past 30 Days' : r}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Custom Date Inputs if custom selected */}
      {dateRangeFilter === 'custom' && (
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center gap-3">
          <Calendar className="w-4 h-4 text-slate-400" />
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">From:</span>
          <input
            type="date"
            value={customStart}
            onChange={(e) => setCustomStart(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
          />
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">To:</span>
          <input
            type="date"
            value={customEnd}
            onChange={(e) => setCustomEnd(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
          />
        </div>
      )}

      {/* Primary KPI Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Combined Revenue</span>
            <DollarSign className="w-4 h-4 text-felt-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1 font-mono">
            {formatCurrency(totalCombinedRevenue)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">Sessions + F&B ({label})</p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Table Session Sales</span>
            <Grid className="w-4 h-4 text-blue-500" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-blue-600 dark:text-blue-400 tracking-tight mt-1 font-mono">
            {formatCurrency(tableSessionRevenue)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">{filteredSessions.length} billed sessions</p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Café & F&B Sales</span>
            <UtensilsCrossed className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-amber-600 dark:text-amber-400 tracking-tight mt-1 font-mono">
            {formatCurrency(fnbRevenue)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">{filteredOrders.length} orders settled</p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Playtime</span>
            <Clock className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 tracking-tight mt-1 font-mono">
            {totalHoursPlayed} hrs
          </p>
          <p className="text-[11px] text-slate-400 mt-1">Avg {avgSessionDuration}m per session</p>
        </div>
      </div>

      {/* Payment Split & Booking Health */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Payment Collection Channels */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-felt-600" />
              <span>Settlement Collection Channels</span>
            </h3>
            <span className="text-xs text-slate-400">Total: {formatCurrency(totalCombinedRevenue)}</span>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <QrCode className="w-4 h-4 text-felt-500" /> UPI Digital Payments
                </span>
                <span className="font-mono font-bold text-felt-600 dark:text-felt-400">
                  {formatCurrency(upiRevenue)} (
                  {totalCombinedRevenue > 0 ? Math.round((upiRevenue / totalCombinedRevenue) * 100) : 0}%)
                </span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-felt-600 h-full rounded-full"
                  style={{
                    width: `${totalCombinedRevenue > 0 ? (upiRevenue / totalCombinedRevenue) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Banknote className="w-4 h-4 text-emerald-500" /> Physical Cash Counter
                </span>
                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  {formatCurrency(cashRevenue)} (
                  {totalCombinedRevenue > 0 ? Math.round((cashRevenue / totalCombinedRevenue) * 100) : 0}%)
                </span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-emerald-600 h-full rounded-full"
                  style={{
                    width: `${totalCombinedRevenue > 0 ? (cashRevenue / totalCombinedRevenue) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Booking Conversion Health */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-2">
              <CalendarCheck className="w-4 h-4 text-felt-600" />
              <span>Reservation Conversion Statistics</span>
            </h3>
            <span className="text-xs text-slate-400">{totalBookings} Total Bookings</span>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
              <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
                Checked-In
              </span>
              <p className="text-2xl font-black text-emerald-700 dark:text-emerald-300 mt-1">
                {checkedInBookings}
              </p>
              <p className="text-[10px] text-emerald-600 mt-0.5">
                {totalBookings > 0 ? Math.round((checkedInBookings / totalBookings) * 100) : 0}% played
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800">
              <span className="text-[11px] text-blue-700 dark:text-blue-400 font-semibold">
                Confirmed Waiting
              </span>
              <p className="text-2xl font-black text-blue-700 dark:text-blue-300 mt-1">
                {confirmedBookings}
              </p>
              <p className="text-[10px] text-blue-600 mt-0.5">Upcoming</p>
            </div>

            <div className="p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800">
              <span className="text-[11px] text-red-700 dark:text-red-400 font-semibold">
                Cancelled / No-show
              </span>
              <p className="text-2xl font-black text-red-700 dark:text-red-300 mt-1">
                {cancelledBookings}
              </p>
              <p className="text-[10px] text-red-600 mt-0.5">Dropped</p>
            </div>
          </div>
        </div>
      </div>

      {/* Category Breakdown & Peak Hours */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Peak Hours (7 cols) */}
        <div className="lg:col-span-7 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                Peak Business Hours Activity
              </h3>
              <p className="text-xs text-slate-500">Distribution of customer play sessions across the day</p>
            </div>
            <Clock className="w-4 h-4 text-slate-400" />
          </div>

          <div className="space-y-3">
            {hourSlots.map((slot, idx) => {
              const barPercent = Math.round((slot.count / maxSlotCount) * 100);

              return (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {slot.label}
                    </span>
                    <span className="text-slate-500">
                      <strong>{slot.count} sessions</strong> · {formatCurrency(slot.revenue)}
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        idx >= 3 ? 'bg-felt-600' : 'bg-slate-400'
                      }`}
                      style={{ width: `${barPercent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Revenue by Category (5 cols) */}
        <div className="lg:col-span-5 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                Revenue by Category
              </h3>
              <p className="text-xs text-slate-500">Performance across game types</p>
            </div>
            <Grid className="w-4 h-4 text-slate-400" />
          </div>

          <div className="space-y-3">
            {Object.values(categoryRevenueMap).map((cat, idx) => {
              const share =
                tableSessionRevenue > 0 ? Math.round((cat.amount / tableSessionRevenue) * 100) : 0;

              return (
                <div key={idx} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                  <div className="flex justify-between text-xs">
                    <span className="font-bold text-slate-900 dark:text-white">{cat.name}</span>
                    <span className="font-mono font-bold text-felt-600">{formatCurrency(cat.amount)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                    <span>{cat.count} completed sessions</span>
                    <span>{share}% of table sales</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Top Selling Food & Beverages */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-2">
              <UtensilsCrossed className="w-4 h-4 text-felt-600" />
              <span>Top-Selling Food & Beverages</span>
            </h3>
            <p className="text-xs text-slate-500">Highest grossing café items by units sold and revenue</p>
          </div>
          <span className="text-xs font-mono font-bold text-felt-600">
            Total F&B: {formatCurrency(fnbRevenue)}
          </span>
        </div>

        {topFnbItems.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            No food or beverage sales logged during this period.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {topFnbItems.map((item, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40"
              >
                <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                  <span>#{idx + 1} Best Seller</span>
                  <span className="font-bold text-slate-700 dark:text-slate-300">{item.qty} units</span>
                </div>
                <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                  {item.name}
                </h4>
                <p className="font-mono font-extrabold text-sm text-felt-600 mt-2">
                  {formatCurrency(item.revenue)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

