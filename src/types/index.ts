export type TableStatus = 'available' | 'occupied' | 'inactive';

export type PaymentMethod = 'CASH' | 'UPI';

export interface TableCategory {
  id: string;
  name: string;
  description?: string;
  defaultHourlyRate: number; // in INR (₹)
  colorTag?: string;
  createdAt: string;
}

export interface LoungeTable {
  id: string;
  name: string;
  categoryId: string;
  status: TableStatus;
  isActive: boolean; // whether table is enabled/active in the lounge
  hourlyRateOverride?: number | null; // if set, overrides category hourly rate
  currentSessionId?: string | null;
  notes?: string;
  createdAt: string;
}

// --- Advanced Pricing Rules ---
export type DayTypeRule = 'all' | 'weekday' | 'weekend';
export type TimeTypeRule = 'all' | 'peak' | 'offpeak' | 'custom';
export type RuleScope = 'category' | 'table';

export interface PricingRule {
  id: string;
  name: string;
  scope: RuleScope;
  categoryId?: string; // target category if scope === 'category'
  tableId?: string; // target table if scope === 'table'
  dayType: DayTypeRule; // 'weekday' (Mon-Fri) or 'weekend' (Sat-Sun) or 'all'
  timeType: TimeTypeRule; // 'peak', 'offpeak', 'all', or 'custom'
  customStartTime?: string; // e.g. "18:00"
  customEndTime?: string; // e.g. "23:00"
  ratePerHour: number; // in INR (₹)
  effectiveStartDate?: string; // e.g. "2026-11-01" (optional date window)
  effectiveEndDate?: string; // e.g. "2026-12-31"
  priority: number; // higher priority wins in tie-break
  isActive: boolean;
  createdAt: string;
}

export interface ResolvedRateInfo {
  rate: number;
  ruleName: string;
  ruleId?: string;
  isPeak: boolean;
  isWeekend: boolean;
}

export interface ActiveSession {
  id: string;
  tableId: string;
  tableName: string;
  categoryName: string;
  hourlyRate: number;
  pricingRuleApplied?: string;
  startTime: string; // ISO string
  plannedDurationMinutes: number; // 0 if open-ended, otherwise 30, 60, 90, 120 etc.
  customerName?: string;
  customerPhone?: string;
  notes?: string;
  hasExpiredAlertShown?: boolean;
  linkedBookingId?: string;
  advanceAmountPaid?: number; // advance paid during booking if converted
}

export interface CompletedSession {
  id: string;
  tableId: string;
  tableName: string;
  categoryId: string;
  categoryName: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  plannedDurationMinutes: number;
  overtimeMinutes: number;
  hourlyRate: number;
  pricingRuleApplied?: string;
  grossAmount: number; // table playtime charge
  fnbAmount?: number; // additional food and beverage orders billed to this session
  fnbItems?: OrderItem[]; // itemized café items
  advanceDeduction: number;
  finalAmount: number; // (grossAmount + fnbAmount) - advanceDeduction
  customAmountOverride?: number; // owner manual override during billing if used
  originalCalculatedAmount?: number; // original system-computed amount before override
  paymentMethod: PaymentMethod;
  customerName?: string;
  customerPhone?: string;
  notes?: string;
  staffName?: string;
  linkedBookingId?: string;
  completedAt: string;
}

// --- Player Directory & Membership ---
export type MembershipTier = 'REGULAR' | 'SILVER' | 'GOLD' | 'VIP';

export interface CustomerMember {
  id: string;
  name: string;
  phone: string;
  membershipTier: MembershipTier;
  discountPercent: number;
  totalVisits: number;
  totalSpend: number;
  notes?: string;
  createdAt: string;
}

// --- Booking Management ---
export type BookingStatus =
  | 'pending'
  | 'confirmed'
  | 'checked_in'
  | 'completed'
  | 'cancelled'
  | 'no_show';

export type BookingSource = 'walk_in' | 'phone' | 'online';

export interface LoungeBooking {
  id: string;
  bookingReference: string; // e.g. "BK-8421"
  customerName: string;
  contactNumber: string;
  categoryId: string;
  categoryName: string;
  tableId?: string | null; // specific assigned table or null for general category
  tableName?: string;
  bookingDate: string; // "YYYY-MM-DD"
  startTime: string; // "HH:MM" e.g. "19:30"
  expectedDurationMinutes: number; // e.g. 60, 90, 120
  advanceAmount: number; // in INR (₹)
  advancePaymentMethod?: PaymentMethod | 'ONLINE_GATEWAY';
  advancePaymentVerified: boolean;
  status: BookingStatus;
  source: BookingSource;
  notes?: string;
  linkedSessionId?: string;
  createdAt: string;
}

// --- Food & Beverage POS and Inventory ---
export interface ProductCategory {
  id: string;
  name: string;
  description?: string;
}

export interface ProductVariant {
  id: string;
  name: string; // e.g. "Regular", "Large", "330ml Can", "500ml Bottle"
  price: number; // selling price for this variant
}

export interface ProductAddon {
  id: string;
  name: string; // e.g. "Extra Cheese", "Peri Peri Seasoning", "Mint Chutney"
  price: number;
}

export interface Product {
  id: string;
  name: string;
  categoryId: string;
  basePrice: number;
  variants: ProductVariant[];
  addons: ProductAddon[];
  stockQuantity: number;
  lowStockThreshold: number; // default: 5
  imageUrl?: string;
  isAvailable: boolean;
  createdAt: string;
}

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  variantId?: string;
  variantName?: string;
  selectedAddons: { id: string; name: string; price: number }[];
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export type OrderPaymentStatus = 'paid' | 'pending' | 'charged_to_session';
export type OrderSource = 'pos_counter' | 'qr_ordering';

export interface PosOrder {
  id: string;
  orderNumber: string; // e.g. "ORD-104"
  tableId?: string | null;
  tableName?: string;
  customerName?: string;
  items: OrderItem[];
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  finalAmount: number;
  paymentMethod?: PaymentMethod | 'BILLED_TO_TABLE';
  paymentStatus: OrderPaymentStatus;
  status: 'pending_approval' | 'preparing' | 'served' | 'settled' | 'cancelled';
  source: OrderSource;
  notes?: string;
  createdAt: string;
  settledAt?: string;
}

export type BillingCalculationMode =
  | 'EXACT_PER_MINUTE'
  | 'ROUND_UP_15_MIN'
  | 'ROUND_UP_30_MIN'
  | 'ROUND_NEAREST_10_INR';

// --- Lounge Settings ---
export interface LoungeSettings {
  loungeName: string;
  tagline: string;
  phone: string;
  address: string;
  currency: string;
  currencySymbol: string;
  logoDataUrl?: string;
  enableSoundAlerts: boolean;
  theme: 'dark' | 'light';
  gracePeriodMinutes: number; // grace period before overtime begins
  // Advanced Pricing Config
  peakHourStart: string; // e.g. "18:00"
  peakHourEnd: string; // e.g. "23:00"
  // Billing Calculation Strategy
  billingCalculationMode: BillingCalculationMode;
  minimumSessionCharge: number; // in INR (e.g. 0, 50, 100)
  // F&B and Inventory Config
  allowNegativeStock: boolean;
  autoApproveQrOrders: boolean;
  defaultTaxPercent: number; // e.g. 5% GST
  // UPI Digital Payments Config
  upiId?: string;
  upiPayeeName?: string;
}
