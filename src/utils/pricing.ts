import {
  TableCategory,
  LoungeTable,
  PricingRule,
  ResolvedRateInfo,
  LoungeSettings,
  BillingCalculationMode,
} from '../types';

/**
 * Parses "HH:MM" into minutes from midnight (0 - 1439)
 */
function parseTimeToMinutes(timeStr: string): number {
  if (!timeStr) return 0;
  const parts = timeStr.split(':');
  const h = parseInt(parts[0], 10) || 0;
  const m = parseInt(parts[1], 10) || 0;
  return h * 60 + m;
}

/**
 * Advanced Dynamic Pricing Engine
 * Evaluates:
 * 1. Specific Table Pricing Rules (Weekday/Weekend + Peak/Off-peak/Custom + Effective Dates)
 * 2. Specific Category Pricing Rules (Weekday/Weekend + Peak/Off-peak/Custom + Effective Dates)
 * 3. Table Individual Rate Override
 * 4. Category Baseline Default Rate
 *
 * Avoids conflicts by matching strictly and sorting by priority.
 */
export function resolveDynamicHourlyRate(
  table: LoungeTable,
  categories: TableCategory[],
  pricingRules: PricingRule[] = [],
  dateTime: Date = new Date(),
  settings?: Partial<LoungeSettings>
): ResolvedRateInfo {
  const category = categories.find((c) => c.id === table.categoryId);
  const defaultBaseRate = category ? category.defaultHourlyRate : 200;

  // 1. Determine Day Type
  const dayOfWeek = dateTime.getDay(); // 0 is Sunday, 6 is Saturday
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
  const isWeekday = !isWeekend;

  // 2. Determine Time & Peak Status
  const peakStartStr = settings?.peakHourStart || '18:00';
  const peakEndStr = settings?.peakHourEnd || '23:00';
  const peakStartMin = parseTimeToMinutes(peakStartStr);
  const peakEndMin = parseTimeToMinutes(peakEndStr);

  const currentHours = dateTime.getHours();
  const currentMins = dateTime.getMinutes();
  const currentTotalMins = currentHours * 60 + currentMins;

  const isPeak = currentTotalMins >= peakStartMin && currentTotalMins < peakEndMin;

  // 3. Current Date String for Effective Date check (YYYY-MM-DD in local time)
  const year = dateTime.getFullYear();
  const month = String(dateTime.getMonth() + 1).padStart(2, '0');
  const day = String(dateTime.getDate()).padStart(2, '0');
  const dateStr = `${year}-${month}-${day}`;

  // 4. Filter Applicable Active Rules
  const applicableRules = pricingRules.filter((rule) => {
    if (!rule.isActive) return false;

    // Effective Date Window Check
    if (rule.effectiveStartDate && dateStr < rule.effectiveStartDate) return false;
    if (rule.effectiveEndDate && dateStr > rule.effectiveEndDate) return false;

    // Day of Week Matching
    if (rule.dayType === 'weekday' && !isWeekday) return false;
    if (rule.dayType === 'weekend' && !isWeekend) return false;

    // Time Matching
    if (rule.timeType === 'peak' && !isPeak) return false;
    if (rule.timeType === 'offpeak' && isPeak) return false;
    if (rule.timeType === 'custom') {
      const cStart = parseTimeToMinutes(rule.customStartTime || '00:00');
      const cEnd = parseTimeToMinutes(rule.customEndTime || '23:59');
      if (currentTotalMins < cStart || currentTotalMins >= cEnd) return false;
    }

    // Scope Matching
    if (rule.scope === 'table') {
      return rule.tableId === table.id;
    } else if (rule.scope === 'category') {
      return rule.categoryId === table.categoryId;
    }

    return false;
  });

  // Sort rules: Table scope first (priority boost 1000), then rule.priority descending
  applicableRules.sort((a, b) => {
    const aScopeWeight = a.scope === 'table' ? 1000 : 0;
    const bScopeWeight = b.scope === 'table' ? 1000 : 0;
    return (b.priority + bScopeWeight) - (a.priority + aScopeWeight);
  });

  // If a matching advanced pricing rule exists, apply it
  if (applicableRules.length > 0) {
    const winner = applicableRules[0];
    return {
      rate: winner.ratePerHour,
      ruleName: winner.name,
      ruleId: winner.id,
      isPeak,
      isWeekend,
    };
  }

  // Fallback to table hourlyRateOverride if configured
  if (table.hourlyRateOverride != null && table.hourlyRateOverride > 0) {
    return {
      rate: table.hourlyRateOverride,
      ruleName: 'Individual Table Override',
      isPeak,
      isWeekend,
    };
  }

  // Fallback to category baseline default
  return {
    rate: defaultBaseRate,
    ruleName: `${category?.name || 'Category'} Standard Rate`,
    isPeak,
    isWeekend,
  };
}

/**
 * Backward-compatible helper for basic contexts
 */
export function getEffectiveHourlyRate(
  table: LoungeTable,
  categories: TableCategory[]
): number {
  if (table.hourlyRateOverride != null && table.hourlyRateOverride > 0) {
    return table.hourlyRateOverride;
  }
  const category = categories.find((c) => c.id === table.categoryId);
  return category ? category.defaultHourlyRate : 200;
}

/**
 * Calculates elapsed time in seconds from ISO start string to now or given end time
 */
export function getElapsedSeconds(startTimeIso: string, endTimeIso?: string): number {
  const start = new Date(startTimeIso).getTime();
  const end = endTimeIso ? new Date(endTimeIso).getTime() : Date.now();
  const diffSec = Math.max(0, Math.floor((end - start) / 1000));
  return diffSec;
}

/**
 * Helper to compute gross playtime charge under owner-configured billing calculation mode
 */
export function computePlaytimeGross(
  minutes: number,
  hourlyRate: number,
  mode: BillingCalculationMode = 'EXACT_PER_MINUTE',
  minimumCharge: number = 0
): { grossAmount: number; billableMinutes: number } {
  let billableMinutes = Math.max(1, Math.round(minutes));

  switch (mode) {
    case 'ROUND_UP_15_MIN':
      billableMinutes = Math.max(15, Math.ceil(billableMinutes / 15) * 15);
      break;
    case 'ROUND_UP_30_MIN':
      billableMinutes = Math.max(30, Math.ceil(billableMinutes / 30) * 30);
      break;
    case 'ROUND_NEAREST_10_INR':
    case 'EXACT_PER_MINUTE':
    default:
      // standard per-minute
      break;
  }

  const ratePerMinute = hourlyRate / 60;
  let charge = Math.round(billableMinutes * ratePerMinute);

  if (mode === 'ROUND_NEAREST_10_INR') {
    charge = Math.round(charge / 10) * 10;
  }

  if (minimumCharge > 0) {
    charge = Math.max(minimumCharge, charge);
  }

  return { grossAmount: Math.max(10, charge), billableMinutes };
}

/**
 * Calculates current estimated charge based on elapsed seconds and hourly rate.
 */
export function calculateCurrentCharge(
  elapsedSeconds: number,
  hourlyRate: number,
  advancePaid: number = 0,
  calculationMode: BillingCalculationMode = 'EXACT_PER_MINUTE',
  minimumSessionCharge: number = 0
): number {
  if (elapsedSeconds <= 0) return 0;
  const minutes = Math.max(1, elapsedSeconds / 60);
  const { grossAmount } = computePlaytimeGross(
    minutes,
    hourlyRate,
    calculationMode,
    minimumSessionCharge
  );
  return Math.max(0, grossAmount - advancePaid);
}

/**
 * Calculates final session details when ending a session,
 * deducting any booking advance payment and applying owner custom amount override if set.
 */
export function calculateFinalSessionSummary(params: {
  startTime: string;
  endTime: string;
  plannedDurationMinutes: number;
  hourlyRate: number;
  advanceAmountPaid?: number;
  fnbAmount?: number;
  calculationMode?: BillingCalculationMode;
  minimumSessionCharge?: number;
  customAmountOverride?: number;
}) {
  const {
    startTime,
    endTime,
    plannedDurationMinutes,
    hourlyRate,
    advanceAmountPaid = 0,
    fnbAmount = 0,
    calculationMode = 'EXACT_PER_MINUTE',
    minimumSessionCharge = 0,
    customAmountOverride,
  } = params;
  const totalSeconds = getElapsedSeconds(startTime, endTime);
  const totalMinutes = Math.max(1, Math.round(totalSeconds / 60));

  let overtimeMinutes = 0;
  if (plannedDurationMinutes > 0 && totalMinutes > plannedDurationMinutes) {
    overtimeMinutes = totalMinutes - plannedDurationMinutes;
  }

  const { grossAmount, billableMinutes } = computePlaytimeGross(
    totalMinutes,
    hourlyRate,
    calculationMode,
    minimumSessionCharge
  );

  const calculatedFinalAmount = Math.max(0, grossAmount + fnbAmount - advanceAmountPaid);
  const isCustomOverride =
    customAmountOverride != null &&
    !isNaN(customAmountOverride) &&
    customAmountOverride >= 0;

  const finalAmount = isCustomOverride ? customAmountOverride : calculatedFinalAmount;

  return {
    totalSeconds,
    totalMinutes,
    billableMinutes,
    overtimeMinutes,
    hourlyRate,
    grossAmount,
    fnbAmount,
    advanceDeduction: advanceAmountPaid,
    calculatedFinalAmount,
    finalAmount,
    isCustomOverride,
    calculationMode,
  };
}

/**
 * Format currency in Indian Rupee (₹)
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Format seconds into HH:MM:SS
 */
export function formatDurationHMS(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  const pad = (n: number) => n.toString().padStart(2, '0');
  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

/**
 * Format minutes into readable duration string (e.g. "1 hr 35 mins")
 */
export function formatMinutesHuman(totalMinutes: number): string {
  if (totalMinutes < 60) {
    return `${totalMinutes} min${totalMinutes === 1 ? '' : 's'}`;
  }
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (mins === 0) {
    return `${hrs} hr${hrs === 1 ? '' : 's'}`;
  }
  return `${hrs} hr${hrs === 1 ? '' : 's'} ${mins} min${mins === 1 ? '' : 's'}`;
}

/**
 * Format ISO datetime string for Indian standard time display
 */
export function formatDateTime(isoString: string): string {
  if (!isoString) return '-';
  const d = new Date(isoString);
  return (
    d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }) +
    ', ' +
    d.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    })
  );
}
