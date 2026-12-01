import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
  TableCategory,
  LoungeTable,
  ActiveSession,
  CompletedSession,
  LoungeSettings,
  PaymentMethod,
  PricingRule,
  LoungeBooking,
  ProductCategory,
  Product,
  PosOrder,
  OrderItem,
  ResolvedRateInfo,
} from '../types';
import {
  INITIAL_CATEGORIES,
  INITIAL_TABLES,
  INITIAL_COMPLETED_SESSIONS,
  INITIAL_SETTINGS,
  INITIAL_PRICING_RULES,
  INITIAL_BOOKINGS,
  INITIAL_PRODUCT_CATEGORIES,
  INITIAL_PRODUCTS,
  INITIAL_POS_ORDERS,
} from './initialData';
import {
  calculateCurrentCharge,
  calculateFinalSessionSummary,
  resolveDynamicHourlyRate,
  getEffectiveHourlyRate,
  getElapsedSeconds,
} from '../utils/pricing';
import { playExpiryAlertSound, playStartSound, playCashSound } from '../utils/audio';

const STORAGE_KEYS = {
  CATEGORIES: 'cuedesk_categories_v1',
  TABLES: 'cuedesk_tables_v1',
  ACTIVE_SESSIONS: 'cuedesk_active_sessions_v1',
  COMPLETED_SESSIONS: 'cuedesk_completed_sessions_v1',
  SETTINGS: 'cuedesk_settings_v1',
  PRICING_RULES: 'cuedesk_pricing_rules_v1',
  BOOKINGS: 'cuedesk_bookings_v1',
  PRODUCT_CATEGORIES: 'cuedesk_product_categories_v1',
  PRODUCTS: 'cuedesk_products_v1',
  POS_ORDERS: 'cuedesk_pos_orders_v1',
};

export interface AlertNotification {
  id: string;
  tableId?: string;
  tableName?: string;
  message: string;
  type: 'session_expiry' | 'qr_order' | 'low_stock' | 'info';
  timestamp: string;
  dismissed: boolean;
}

interface LoungeContextType {
  categories: TableCategory[];
  tables: LoungeTable[];
  activeSessions: ActiveSession[];
  completedSessions: CompletedSession[];
  settings: LoungeSettings;
  pricingRules: PricingRule[];
  bookings: LoungeBooking[];
  productCategories: ProductCategory[];
  products: Product[];
  posOrders: PosOrder[];
  alerts: AlertNotification[];
  currentTime: Date;
  
  // Category Actions
  addCategory: (category: Omit<TableCategory, 'id' | 'createdAt'>) => TableCategory;
  updateCategory: (id: string, data: Partial<TableCategory>) => void;
  deleteCategory: (id: string) => { success: boolean; message?: string };
  
  // Table Actions
  addTable: (table: Omit<LoungeTable, 'id' | 'createdAt' | 'status' | 'currentSessionId'>) => LoungeTable;
  updateTable: (id: string, data: Partial<LoungeTable>) => void;
  deleteTable: (id: string) => { success: boolean; message?: string };
  toggleTableActive: (id: string) => void;

  // Advanced Pricing Actions
  addPricingRule: (rule: Omit<PricingRule, 'id' | 'createdAt'>) => PricingRule;
  updatePricingRule: (id: string, data: Partial<PricingRule>) => void;
  deletePricingRule: (id: string) => void;
  togglePricingRule: (id: string) => void;
  getDynamicRateForTable: (table: LoungeTable, targetTime?: Date) => ResolvedRateInfo;
  
  // Session Actions
  startSession: (params: {
    tableId: string;
    plannedDurationMinutes: number;
    customerName?: string;
    customerPhone?: string;
    notes?: string;
    linkedBookingId?: string;
    advanceAmountPaid?: number;
    customHourlyRate?: number;
  }) => { success: boolean; message?: string; session?: ActiveSession };
  
  endSession: (params: {
    sessionId: string;
    paymentMethod: PaymentMethod;
    staffName?: string;
    notes?: string;
    customFinalAmount?: number;
  }) => { success: boolean; message?: string; completedSession?: CompletedSession };

  // Booking Actions
  addBooking: (booking: Omit<LoungeBooking, 'id' | 'bookingReference' | 'createdAt'>) => {
    success: boolean;
    message?: string;
    booking?: LoungeBooking;
  };
  updateBooking: (id: string, data: Partial<LoungeBooking>) => { success: boolean; message?: string };
  cancelBooking: (id: string, reason?: string) => void;
  convertBookingToSession: (bookingId: string, assignedTableId?: string) => {
    success: boolean;
    message?: string;
    session?: ActiveSession;
  };
  checkBookingConflict: (params: {
    tableId: string;
    bookingDate: string;
    startTime: string;
    expectedDurationMinutes: number;
    excludeBookingId?: string;
  }) => { hasConflict: boolean; conflictingBooking?: LoungeBooking };

  // F&B Product & Category Actions
  addProductCategory: (cat: Omit<ProductCategory, 'id'>) => ProductCategory;
  updateProductCategory: (id: string, data: Partial<ProductCategory>) => void;
  deleteProductCategory: (id: string) => { success: boolean; message?: string };
  addProduct: (product: Omit<Product, 'id' | 'createdAt'>) => Product;
  updateProduct: (id: string, data: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  updateStock: (productId: string, deltaQuantity: number) => { success: boolean; message?: string };

  // POS Order Actions
  createPosOrder: (order: {
    tableId?: string | null;
    tableName?: string;
    customerName?: string;
    items: OrderItem[];
    paymentMethod?: PaymentMethod | 'BILLED_TO_TABLE';
    isSettledImmediately?: boolean;
    source?: 'pos_counter' | 'qr_ordering';
    notes?: string;
  }) => { success: boolean; message?: string; order?: PosOrder };
  settlePosOrder: (orderId: string, paymentMethod: PaymentMethod | 'BILLED_TO_TABLE') => void;
  approveQrOrder: (orderId: string) => { success: boolean; message?: string };
  cancelPosOrder: (orderId: string) => void;

  // Utility Actions
  dismissAlert: (id: string) => void;
  updateSettings: (newSettings: Partial<LoungeSettings>) => void;
  toggleTheme: () => void;
  resetToSampleData: () => void;
}

const LoungeContext = createContext<LoungeContextType | undefined>(undefined);

export const LoungeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Load state from localStorage or fallback to sample data
  const [categories, setCategories] = useState<TableCategory[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
      return stored ? JSON.parse(stored) : INITIAL_CATEGORIES;
    } catch {
      return INITIAL_CATEGORIES;
    }
  });

  const [tables, setTables] = useState<LoungeTable[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.TABLES);
      return stored ? JSON.parse(stored) : INITIAL_TABLES;
    } catch {
      return INITIAL_TABLES;
    }
  });

  const [pricingRules, setPricingRules] = useState<PricingRule[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.PRICING_RULES);
      return stored ? JSON.parse(stored) : INITIAL_PRICING_RULES;
    } catch {
      return INITIAL_PRICING_RULES;
    }
  });

  const [bookings, setBookings] = useState<LoungeBooking[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.BOOKINGS);
      return stored ? JSON.parse(stored) : INITIAL_BOOKINGS;
    } catch {
      return INITIAL_BOOKINGS;
    }
  });

  const [productCategories, setProductCategories] = useState<ProductCategory[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.PRODUCT_CATEGORIES);
      return stored ? JSON.parse(stored) : INITIAL_PRODUCT_CATEGORIES;
    } catch {
      return INITIAL_PRODUCT_CATEGORIES;
    }
  });

  const [products, setProducts] = useState<Product[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
      return stored ? JSON.parse(stored) : INITIAL_PRODUCTS;
    } catch {
      return INITIAL_PRODUCTS;
    }
  });

  const [posOrders, setPosOrders] = useState<PosOrder[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.POS_ORDERS);
      return stored ? JSON.parse(stored) : INITIAL_POS_ORDERS;
    } catch {
      return INITIAL_POS_ORDERS;
    }
  });

  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.ACTIVE_SESSIONS);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [completedSessions, setCompletedSessions] = useState<CompletedSession[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.COMPLETED_SESSIONS);
      return stored ? JSON.parse(stored) : INITIAL_COMPLETED_SESSIONS;
    } catch {
      return INITIAL_COMPLETED_SESSIONS;
    }
  });

  const [settings, setSettings] = useState<LoungeSettings>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      return stored ? JSON.parse(stored) : INITIAL_SETTINGS;
    } catch {
      return INITIAL_SETTINGS;
    }
  });

  const [alerts, setAlerts] = useState<AlertNotification[]>([]);
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  const soundCooldownRef = useRef<{ [key: string]: number }>({});

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.TABLES, JSON.stringify(tables));
  }, [tables]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PRICING_RULES, JSON.stringify(pricingRules));
  }, [pricingRules]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(bookings));
  }, [bookings]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PRODUCT_CATEGORIES, JSON.stringify(productCategories));
  }, [productCategories]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.POS_ORDERS, JSON.stringify(posOrders));
  }, [posOrders]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_SESSIONS, JSON.stringify(activeSessions));
  }, [activeSessions]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.COMPLETED_SESSIONS, JSON.stringify(completedSessions));
  }, [completedSessions]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    if (settings.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [settings]);

  // Main 1-second interval loop for live timers, expiry checks, and alerts
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTime(now);

      // 1. Check active sessions for expiry
      activeSessions.forEach((session) => {
        if (session.plannedDurationMinutes > 0) {
          const elapsedSec = getElapsedSeconds(session.startTime, now.toISOString());
          const plannedSec = session.plannedDurationMinutes * 60;

          if (elapsedSec >= plannedSec) {
            const lastAlertTime = soundCooldownRef.current[session.id] || 0;
            const nowMs = now.getTime();

            setAlerts((prevAlerts) => {
              const exists = prevAlerts.some((a) => a.tableId === session.tableId && !a.dismissed);
              if (!exists) {
                if (settings.enableSoundAlerts && nowMs - lastAlertTime > 60000) {
                  playExpiryAlertSound();
                  soundCooldownRef.current[session.id] = nowMs;
                }

                return [
                  ...prevAlerts,
                  {
                    id: `alert-${session.id}-${Date.now()}`,
                    tableId: session.tableId,
                    tableName: session.tableName,
                    type: 'session_expiry',
                    message: `Planned duration (${session.plannedDurationMinutes}m) reached on ${session.tableName}! Table remains occupied and overtime is being tracked.`,
                    timestamp: now.toISOString(),
                    dismissed: false,
                  },
                ];
              }
              return prevAlerts;
            });
          }
        }
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [activeSessions, settings.enableSoundAlerts]);

  // --- Category Management ---
  const addCategory = (categoryData: Omit<TableCategory, 'id' | 'createdAt'>): TableCategory => {
    const newCat: TableCategory = {
      ...categoryData,
      id: `cat-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setCategories((prev) => [...prev, newCat]);
    return newCat;
  };

  const updateCategory = (id: string, data: Partial<TableCategory>) => {
    setCategories((prev) =>
      prev.map((cat) => (cat.id === id ? { ...cat, ...data } : cat))
    );
  };

  const deleteCategory = (id: string): { success: boolean; message?: string } => {
    const hasTables = tables.some((tbl) => tbl.categoryId === id);
    if (hasTables) {
      return {
        success: false,
        message: 'Cannot delete category that has assigned tables. Reassign or delete those tables first.',
      };
    }
    setCategories((prev) => prev.filter((cat) => cat.id !== id));
    return { success: true };
  };

  // --- Table Management ---
  const addTable = (tableData: Omit<LoungeTable, 'id' | 'createdAt' | 'status' | 'currentSessionId'>): LoungeTable => {
    const newTable: LoungeTable = {
      ...tableData,
      id: `tbl-${Date.now()}`,
      status: 'available',
      currentSessionId: null,
      createdAt: new Date().toISOString(),
    };
    setTables((prev) => [...prev, newTable]);
    return newTable;
  };

  const updateTable = (id: string, data: Partial<LoungeTable>) => {
    setTables((prev) =>
      prev.map((tbl) => (tbl.id === id ? { ...tbl, ...data } : tbl))
    );
  };

  const deleteTable = (id: string): { success: boolean; message?: string } => {
    const table = tables.find((t) => t.id === id);
    if (!table) return { success: false, message: 'Table not found.' };

    if (table.status === 'occupied') {
      return {
        success: false,
        message: 'Cannot delete a table while it is occupied in an active session.',
      };
    }
    setTables((prev) => prev.filter((t) => t.id !== id));
    return { success: true };
  };

  const toggleTableActive = (id: string) => {
    setTables((prev) =>
      prev.map((tbl) => {
        if (tbl.id === id) {
          if (tbl.status === 'occupied') {
            return tbl;
          }
          const nextActive = !tbl.isActive;
          return {
            ...tbl,
            isActive: nextActive,
            status: nextActive ? 'available' : 'inactive',
          };
        }
        return tbl;
      })
    );
  };

  // --- Advanced Pricing Rules ---
  const addPricingRule = (ruleData: Omit<PricingRule, 'id' | 'createdAt'>): PricingRule => {
    const newRule: PricingRule = {
      ...ruleData,
      id: `rule-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setPricingRules((prev) => [...prev, newRule]);
    return newRule;
  };

  const updatePricingRule = (id: string, data: Partial<PricingRule>) => {
    setPricingRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...data } : r))
    );
  };

  const deletePricingRule = (id: string) => {
    setPricingRules((prev) => prev.filter((r) => r.id !== id));
  };

  const togglePricingRule = (id: string) => {
    setPricingRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, isActive: !r.isActive } : r))
    );
  };

  const getDynamicRateForTable = (table: LoungeTable, targetTime?: Date): ResolvedRateInfo => {
    return resolveDynamicHourlyRate(
      table,
      categories,
      pricingRules,
      targetTime || currentTime,
      settings
    );
  };

  // --- Booking Management ---
  const checkBookingConflict = (params: {
    tableId: string;
    bookingDate: string;
    startTime: string;
    expectedDurationMinutes: number;
    excludeBookingId?: string;
  }): { hasConflict: boolean; conflictingBooking?: LoungeBooking } => {
    const { tableId, bookingDate, startTime, expectedDurationMinutes, excludeBookingId } = params;

    const [reqHour, reqMin] = startTime.split(':').map(Number);
    const reqStartMin = reqHour * 60 + reqMin;
    const reqEndMin = reqStartMin + expectedDurationMinutes;

    for (const b of bookings) {
      if (excludeBookingId && b.id === excludeBookingId) continue;
      if (b.status === 'cancelled' || b.status === 'no_show') continue;
      if (b.tableId !== tableId) continue;
      if (b.bookingDate !== bookingDate) continue;

      const [bHour, bMin] = b.startTime.split(':').map(Number);
      const bStartMin = bHour * 60 + bMin;
      const bEndMin = bStartMin + b.expectedDurationMinutes;

      // Check overlap: (StartA < EndB) and (EndA > StartB)
      if (reqStartMin < bEndMin && reqEndMin > bStartMin) {
        return { hasConflict: true, conflictingBooking: b };
      }
    }

    return { hasConflict: false };
  };

  const addBooking = (
    bookingData: Omit<LoungeBooking, 'id' | 'bookingReference' | 'createdAt'>
  ): { success: boolean; message?: string; booking?: LoungeBooking } => {
    // Conflict check if assigned to a specific table
    if (bookingData.tableId) {
      const conflict = checkBookingConflict({
        tableId: bookingData.tableId,
        bookingDate: bookingData.bookingDate,
        startTime: bookingData.startTime,
        expectedDurationMinutes: bookingData.expectedDurationMinutes,
      });

      if (conflict.hasConflict && conflict.conflictingBooking) {
        return {
          success: false,
          message: `Conflict detected! Table is already booked by ${conflict.conflictingBooking.customerName} on ${conflict.conflictingBooking.bookingDate} at ${conflict.conflictingBooking.startTime} (${conflict.conflictingBooking.expectedDurationMinutes}m).`,
        };
      }
    }

    const refNum = Math.floor(1000 + Math.random() * 9000);
    const newBooking: LoungeBooking = {
      ...bookingData,
      id: `bk-${Date.now()}`,
      bookingReference: `BK-${refNum}`,
      createdAt: new Date().toISOString(),
    };

    setBookings((prev) => [newBooking, ...prev]);
    return { success: true, booking: newBooking };
  };

  const updateBooking = (id: string, data: Partial<LoungeBooking>): { success: boolean; message?: string } => {
    const existing = bookings.find((b) => b.id === id);
    if (!existing) return { success: false, message: 'Booking not found.' };

    const merged = { ...existing, ...data };
    if (merged.tableId) {
      const conflict = checkBookingConflict({
        tableId: merged.tableId,
        bookingDate: merged.bookingDate,
        startTime: merged.startTime,
        expectedDurationMinutes: merged.expectedDurationMinutes,
        excludeBookingId: id,
      });
      if (conflict.hasConflict && conflict.conflictingBooking) {
        return {
          success: false,
          message: `Cannot update booking! Conflict with existing booking #${conflict.conflictingBooking.bookingReference} on this table.`,
        };
      }
    }

    setBookings((prev) => prev.map((b) => (b.id === id ? merged : b)));
    return { success: true };
  };

  const cancelBooking = (id: string, reason?: string) => {
    setBookings((prev) =>
      prev.map((b) =>
        b.id === id
          ? { ...b, status: 'cancelled', notes: reason ? `${b.notes || ''} [Cancelled: ${reason}]` : b.notes }
          : b
      )
    );
  };

  const convertBookingToSession = (
    bookingId: string,
    assignedTableId?: string
  ): { success: boolean; message?: string; session?: ActiveSession } => {
    const booking = bookings.find((b) => b.id === bookingId);
    if (!booking) return { success: false, message: 'Booking not found.' };

    const targetTableId = assignedTableId || booking.tableId;
    if (!targetTableId) {
      return { success: false, message: 'Please select a specific table to check in this booking.' };
    }

    const table = tables.find((t) => t.id === targetTableId);
    if (!table) return { success: false, message: 'Table not found.' };
    if (table.status === 'occupied') {
      return { success: false, message: `Table "${table.name}" is currently occupied.` };
    }
    if (!table.isActive) {
      return { success: false, message: `Table "${table.name}" is currently inactive.` };
    }

    // Start session carrying advance payment
    const startRes = startSession({
      tableId: table.id,
      plannedDurationMinutes: booking.expectedDurationMinutes,
      customerName: booking.customerName,
      customerPhone: booking.contactNumber,
      notes: `Booking #${booking.bookingReference}${booking.notes ? ` - ${booking.notes}` : ''}`,
      linkedBookingId: booking.id,
      advanceAmountPaid: booking.advanceAmount || 0,
    });

    if (!startRes.success || !startRes.session) {
      return { success: false, message: startRes.message };
    }

    // Update booking status to checked_in
    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              status: 'checked_in',
              tableId: table.id,
              tableName: table.name,
              linkedSessionId: startRes.session!.id,
            }
          : b
      )
    );

    return { success: true, session: startRes.session };
  };

  // --- Session Management ---
  const startSession = (params: {
    tableId: string;
    plannedDurationMinutes: number;
    customerName?: string;
    customerPhone?: string;
    notes?: string;
    linkedBookingId?: string;
    advanceAmountPaid?: number;
    customHourlyRate?: number;
  }): { success: boolean; message?: string; session?: ActiveSession } => {
    const table = tables.find((t) => t.id === params.tableId);
    if (!table) return { success: false, message: 'Table not found.' };

    if (!table.isActive) {
      return { success: false, message: 'This table is currently inactive.' };
    }

    if (table.status === 'occupied') {
      return {
        success: false,
        message: 'This table is already occupied with an active session. Prevent duplicate sessions.',
      };
    }

    const category = categories.find((c) => c.id === table.categoryId);

    // Resolve dynamic hourly rate using Advanced Pricing Rules
    let resolvedRate = 0;
    let ruleNameApplied = '';

    if (params.customHourlyRate && params.customHourlyRate > 0) {
      resolvedRate = params.customHourlyRate;
      ruleNameApplied = 'Manual Rate Override';
    } else {
      const dynamicRateInfo = resolveDynamicHourlyRate(
        table,
        categories,
        pricingRules,
        new Date(),
        settings
      );
      resolvedRate = dynamicRateInfo.rate;
      ruleNameApplied = dynamicRateInfo.ruleName;
    }

    const sessionId = `sess-${Date.now()}`;
    const startTimeIso = new Date().toISOString();

    const newSession: ActiveSession = {
      id: sessionId,
      tableId: table.id,
      tableName: table.name,
      categoryName: category?.name || 'General',
      hourlyRate: resolvedRate,
      pricingRuleApplied: ruleNameApplied,
      startTime: startTimeIso,
      plannedDurationMinutes: params.plannedDurationMinutes,
      customerName: params.customerName?.trim() || 'Walk-in Guest',
      customerPhone: params.customerPhone?.trim(),
      notes: params.notes?.trim(),
      hasExpiredAlertShown: false,
      linkedBookingId: params.linkedBookingId,
      advanceAmountPaid: params.advanceAmountPaid || 0,
    };

    // Update table status to occupied
    setTables((prev) =>
      prev.map((tbl) =>
        tbl.id === table.id
          ? { ...tbl, status: 'occupied', currentSessionId: sessionId }
          : tbl
      )
    );

    setActiveSessions((prev) => [...prev, newSession]);

    if (settings.enableSoundAlerts) {
      playStartSound();
    }

    return { success: true, session: newSession };
  };

  const endSession = (params: {
    sessionId: string;
    paymentMethod: PaymentMethod;
    staffName?: string;
    notes?: string;
    customFinalAmount?: number;
  }): { success: boolean; message?: string; completedSession?: CompletedSession } => {
    const session = activeSessions.find((s) => s.id === params.sessionId);
    if (!session) return { success: false, message: 'Active session not found.' };

    const table = tables.find((t) => t.id === session.tableId);
    const endTimeIso = new Date().toISOString();

    // Query any unpaid F&B orders charged to this table/session
    const tableFnbOrders = posOrders.filter(
      (o) =>
        o.tableId === session.tableId &&
        (o.paymentStatus === 'charged_to_session' || o.paymentMethod === 'BILLED_TO_TABLE') &&
        o.status !== 'cancelled' &&
        o.status !== 'settled'
    );
    const fnbTotal = tableFnbOrders.reduce((sum, o) => sum + o.finalAmount, 0);
    const fnbItems = tableFnbOrders.flatMap((o) => o.items);

    const summary = calculateFinalSessionSummary({
      startTime: session.startTime,
      endTime: endTimeIso,
      plannedDurationMinutes: session.plannedDurationMinutes,
      hourlyRate: session.hourlyRate,
      advanceAmountPaid: session.advanceAmountPaid || 0,
      fnbAmount: fnbTotal,
      calculationMode: settings.billingCalculationMode,
      minimumSessionCharge: settings.minimumSessionCharge,
      customAmountOverride: params.customFinalAmount,
    });

    const completedSession: CompletedSession = {
      id: `comp-${Date.now()}`,
      tableId: session.tableId,
      tableName: session.tableName,
      categoryId: table?.categoryId || '',
      categoryName: session.categoryName,
      startTime: session.startTime,
      endTime: endTimeIso,
      durationMinutes: summary.totalMinutes,
      plannedDurationMinutes: session.plannedDurationMinutes,
      overtimeMinutes: summary.overtimeMinutes,
      hourlyRate: session.hourlyRate,
      pricingRuleApplied: session.pricingRuleApplied,
      grossAmount: summary.grossAmount,
      fnbAmount: fnbTotal > 0 ? fnbTotal : undefined,
      fnbItems: fnbItems.length > 0 ? fnbItems : undefined,
      advanceDeduction: summary.advanceDeduction,
      finalAmount: summary.finalAmount,
      customAmountOverride: summary.isCustomOverride ? params.customFinalAmount : undefined,
      originalCalculatedAmount: summary.calculatedFinalAmount,
      paymentMethod: params.paymentMethod,
      customerName: session.customerName,
      customerPhone: session.customerPhone,
      notes: params.notes || session.notes,
      staffName: params.staffName || 'Staff',
      linkedBookingId: session.linkedBookingId,
      completedAt: endTimeIso,
    };

    // Mark ongoing table F&B orders as settled
    if (tableFnbOrders.length > 0) {
      const settledOrderIds = new Set(tableFnbOrders.map((o) => o.id));
      setPosOrders((prev) =>
        prev.map((o) =>
          settledOrderIds.has(o.id)
            ? { ...o, status: 'settled', paymentStatus: 'paid', settledAt: endTimeIso }
            : o
        )
      );
    }

    // Remove from active sessions
    setActiveSessions((prev) => prev.filter((s) => s.id !== params.sessionId));

    // Release table back to available
    setTables((prev) =>
      prev.map((tbl) =>
        tbl.id === session.tableId
          ? { ...tbl, status: 'available', currentSessionId: null }
          : tbl
      )
    );

    // If session was linked to a booking, mark that booking as completed
    if (session.linkedBookingId) {
      setBookings((prev) =>
        prev.map((b) => (b.id === session.linkedBookingId ? { ...b, status: 'completed' } : b))
      );
    }

    // Dismiss any alerts related to this table
    setAlerts((prev) => prev.filter((a) => a.tableId !== session.tableId));

    // Append to completed sessions
    setCompletedSessions((prev) => [completedSession, ...prev]);

    if (settings.enableSoundAlerts) {
      playCashSound();
    }

    return { success: true, completedSession };
  };

  // --- F&B Product & Category Management ---
  const addProductCategory = (catData: Omit<ProductCategory, 'id'>): ProductCategory => {
    const newCat: ProductCategory = {
      ...catData,
      id: `fnb-cat-${Date.now()}`,
    };
    setProductCategories((prev) => [...prev, newCat]);
    return newCat;
  };

  const updateProductCategory = (id: string, data: Partial<ProductCategory>) => {
    setProductCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...data } : c))
    );
  };

  const deleteProductCategory = (id: string): { success: boolean; message?: string } => {
    const hasProducts = products.some((p) => p.categoryId === id);
    if (hasProducts) {
      return {
        success: false,
        message: 'Cannot delete F&B category that contains products. Reassign or delete those products first.',
      };
    }
    setProductCategories((prev) => prev.filter((c) => c.id !== id));
    return { success: true };
  };

  const addProduct = (prodData: Omit<Product, 'id' | 'createdAt'>): Product => {
    const newProd: Product = {
      ...prodData,
      id: `prod-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setProducts((prev) => [...prev, newProd]);
    return newProd;
  };

  const updateProduct = (id: string, data: Partial<Product>) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...data } : p))
    );
  };

  const deleteProduct = (id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
  };

  const updateStock = (productId: string, deltaQuantity: number): { success: boolean; message?: string } => {
    const product = products.find((p) => p.id === productId);
    if (!product) return { success: false, message: 'Product not found.' };

    const newStock = product.stockQuantity + deltaQuantity;
    if (newStock < 0 && !settings.allowNegativeStock) {
      return {
        success: false,
        message: `Insufficient stock! Current stock is ${product.stockQuantity}. Cannot reduce by ${Math.abs(deltaQuantity)}.`,
      };
    }

    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, stockQuantity: newStock } : p))
    );

    return { success: true };
  };

  // --- F&B POS Orders Management ---
  const createPosOrder = (orderData: {
    tableId?: string | null;
    tableName?: string;
    customerName?: string;
    items: OrderItem[];
    paymentMethod?: PaymentMethod | 'BILLED_TO_TABLE';
    isSettledImmediately?: boolean;
    source?: 'pos_counter' | 'qr_ordering';
    notes?: string;
  }): { success: boolean; message?: string; order?: PosOrder } => {
    if (!orderData.items || orderData.items.length === 0) {
      return { success: false, message: 'Order must contain at least one item.' };
    }

    // 1. Stock Validation Check
    if (!settings.allowNegativeStock) {
      for (const item of orderData.items) {
        const prod = products.find((p) => p.id === item.productId);
        if (prod) {
          if (prod.stockQuantity < item.quantity) {
            return {
              success: false,
              message: `Insufficient inventory for "${prod.name}"! Available stock is only ${prod.stockQuantity}, but ${item.quantity} requested.`,
            };
          }
        }
      }
    }

    // 2. Automatically Deduct Inventory
    setProducts((prevProducts) =>
      prevProducts.map((prod) => {
        const orderItem = orderData.items.find((it) => it.productId === prod.id);
        if (orderItem) {
          const updatedStock = prod.stockQuantity - orderItem.quantity;
          return { ...prod, stockQuantity: updatedStock };
        }
        return prod;
      })
    );

    // 3. Compute Totals
    const subtotal = orderData.items.reduce((sum, it) => sum + it.totalPrice, 0);
    const taxRate = (settings.defaultTaxPercent || 5) / 100;
    const taxAmount = Math.round(subtotal * taxRate);
    const discountAmount = 0;
    const finalAmount = subtotal + taxAmount - discountAmount;

    const isQr = orderData.source === 'qr_ordering';
    const isSettled = orderData.isSettledImmediately ?? (!isQr);

    const orderNum = Math.floor(1000 + Math.random() * 9000);
    const nowIso = new Date().toISOString();

    const newOrder: PosOrder = {
      id: `ord-${Date.now()}`,
      orderNumber: `ORD-${orderNum}`,
      tableId: orderData.tableId || null,
      tableName: orderData.tableName || 'Counter Walk-in',
      customerName: orderData.customerName || 'Walk-in Guest',
      items: orderData.items,
      subtotal,
      taxAmount,
      discountAmount,
      finalAmount,
      paymentMethod: orderData.paymentMethod || 'UPI',
      paymentStatus: isSettled ? 'paid' : 'pending',
      status: isQr ? (settings.autoApproveQrOrders ? 'preparing' : 'pending_approval') : 'settled',
      source: orderData.source || 'pos_counter',
      notes: orderData.notes,
      createdAt: nowIso,
      settledAt: isSettled ? nowIso : undefined,
    };

    setPosOrders((prev) => [newOrder, ...prev]);

    // Sound alert for incoming QR order
    if (isQr && settings.enableSoundAlerts) {
      playStartSound();
      setAlerts((prev) => [
        ...prev,
        {
          id: `alert-qr-${newOrder.id}`,
          tableName: newOrder.tableName,
          type: 'qr_order',
          message: `New QR Food & Beverage Order received from ${newOrder.tableName}! Order #${newOrder.orderNumber}`,
          timestamp: nowIso,
          dismissed: false,
        },
      ]);
    } else if (isSettled && settings.enableSoundAlerts) {
      playCashSound();
    }

    return { success: true, order: newOrder };
  };

  const settlePosOrder = (orderId: string, paymentMethod: PaymentMethod | 'BILLED_TO_TABLE') => {
    const nowIso = new Date().toISOString();
    setPosOrders((prev) =>
      prev.map((ord) =>
        ord.id === orderId
          ? {
              ...ord,
              paymentMethod,
              paymentStatus: 'paid',
              status: 'settled',
              settledAt: nowIso,
            }
          : ord
      )
    );
    if (settings.enableSoundAlerts) {
      playCashSound();
    }
  };

  const approveQrOrder = (orderId: string): { success: boolean; message?: string } => {
    setPosOrders((prev) =>
      prev.map((ord) =>
        ord.id === orderId ? { ...ord, status: 'preparing' } : ord
      )
    );
    return { success: true };
  };

  const cancelPosOrder = (orderId: string) => {
    const order = posOrders.find((o) => o.id === orderId);
    if (!order) return;

    // Return stock when order cancelled
    setProducts((prevProducts) =>
      prevProducts.map((prod) => {
        const item = order.items.find((it) => it.productId === prod.id);
        if (item) {
          return { ...prod, stockQuantity: prod.stockQuantity + item.quantity };
        }
        return prod;
      })
    );

    setPosOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'cancelled' } : o))
    );
  };

  const dismissAlert = (id: string) => {
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, dismissed: true } : a)));
  };

  const updateSettings = (newSettings: Partial<LoungeSettings>) => {
    setSettings((prev) => ({ ...prev, ...newSettings }));
  };

  const toggleTheme = () => {
    setSettings((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const resetToSampleData = () => {
    setCategories(INITIAL_CATEGORIES);
    setTables(INITIAL_TABLES);
    setPricingRules(INITIAL_PRICING_RULES);
    setBookings(INITIAL_BOOKINGS);
    setProductCategories(INITIAL_PRODUCT_CATEGORIES);
    setProducts(INITIAL_PRODUCTS);
    setPosOrders(INITIAL_POS_ORDERS);
    setActiveSessions([]);
    setCompletedSessions(INITIAL_COMPLETED_SESSIONS);
    setSettings(INITIAL_SETTINGS);
    setAlerts([]);
    localStorage.removeItem(STORAGE_KEYS.ACTIVE_SESSIONS);
  };

  return (
    <LoungeContext.Provider
      value={{
        categories,
        tables,
        activeSessions,
        completedSessions,
        settings,
        pricingRules,
        bookings,
        productCategories,
        products,
        posOrders,
        alerts: alerts.filter((a) => !a.dismissed),
        currentTime,
        addCategory,
        updateCategory,
        deleteCategory,
        addTable,
        updateTable,
        deleteTable,
        toggleTableActive,
        addPricingRule,
        updatePricingRule,
        deletePricingRule,
        togglePricingRule,
        getDynamicRateForTable,
        startSession,
        endSession,
        addBooking,
        updateBooking,
        cancelBooking,
        convertBookingToSession,
        checkBookingConflict,
        addProductCategory,
        updateProductCategory,
        deleteProductCategory,
        addProduct,
        updateProduct,
        deleteProduct,
        updateStock,
        createPosOrder,
        settlePosOrder,
        approveQrOrder,
        cancelPosOrder,
        dismissAlert,
        updateSettings,
        toggleTheme,
        resetToSampleData,
      }}
    >
      {children}
    </LoungeContext.Provider>
  );
};

export const useLounge = () => {
  const context = useContext(LoungeContext);
  if (!context) {
    throw new Error('useLounge must be used within a LoungeProvider');
  }
  return context;
};
