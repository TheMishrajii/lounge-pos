import React, { useState } from 'react';
import { useLounge } from '../../context/LoungeContext';
import { ActiveSession, CompletedSession, PaymentMethod } from '../../types';
import {
  calculateFinalSessionSummary,
  formatCurrency,
  formatDurationHMS,
  formatMinutesHuman,
  formatDateTime,
} from '../../utils/pricing';
import { UpiPaymentQrCard } from '../common/UpiPaymentQrCard';
import {
  X,
  CheckCircle,
  CreditCard,
  Banknote,
  QrCode,
  AlertCircle,
  Clock,
  Sparkles,
  ArrowRight,
  FileText,
  ShieldCheck,
  Edit3,
  Calculator,
  RotateCcw,
} from 'lucide-react';

interface EndSessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: ActiveSession | null;
  onSessionEnded: (completedSession: CompletedSession) => void;
}

export const EndSessionModal: React.FC<EndSessionModalProps> = ({
  isOpen,
  onClose,
  session,
  onSessionEnded,
}) => {
  const { endSession, currentTime, settings, posOrders } = useLounge();
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [staffName, setStaffName] = useState<string>('Front Desk');
  const [notes, setNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Manual Owner Custom Amount Override
  const [isCustomAmountActive, setIsCustomAmountActive] = useState<boolean>(false);
  const [customAmountInput, setCustomAmountInput] = useState<string>('');

  // Manual Owner / Counter Verification State for UPI
  const [isUpiVerified, setIsUpiVerified] = useState<boolean>(false);
  const [utrNumber, setUtrNumber] = useState<string>('');
  const [showVerificationAlert, setShowVerificationAlert] = useState<boolean>(false);

  // Cash tendered calculator
  const [cashTendered, setCashTendered] = useState<string>('');

  if (!isOpen || !session) return null;

  const nowIso = currentTime.toISOString();

  // Find any active F&B orders charged to this table
  const tableFnbOrders = posOrders.filter(
    (o) =>
      o.tableId === session.tableId &&
      (o.paymentStatus === 'charged_to_session' || o.paymentMethod === 'BILLED_TO_TABLE') &&
      o.status !== 'cancelled' &&
      o.status !== 'settled'
  );
  const fnbTotal = tableFnbOrders.reduce((sum, o) => sum + o.finalAmount, 0);

  const customOverrideValue =
    isCustomAmountActive && customAmountInput.trim() !== ''
      ? Math.max(0, Number(customAmountInput))
      : undefined;

  const summary = calculateFinalSessionSummary({
    startTime: session.startTime,
    endTime: nowIso,
    plannedDurationMinutes: session.plannedDurationMinutes,
    hourlyRate: session.hourlyRate,
    advanceAmountPaid: session.advanceAmountPaid || 0,
    fnbAmount: fnbTotal,
    calculationMode: settings.billingCalculationMode,
    minimumSessionCharge: settings.minimumSessionCharge,
    customAmountOverride: customOverrideValue,
  });

  const handleEndSession = () => {
    // If UPI is chosen, verify that owner/staff has checked the verification box
    if (paymentMethod === 'UPI' && !isUpiVerified) {
      setShowVerificationAlert(true);
      return;
    }

    setIsSubmitting(true);
    setShowVerificationAlert(false);

    // Build comprehensive settlement notes
    const auditNotes = [
      notes.trim(),
      summary.isCustomOverride
        ? `Owner Custom Amount: ₹${summary.finalAmount} (Auto-calculated: ₹${summary.calculatedFinalAmount})`
        : null,
      paymentMethod === 'UPI'
        ? `UPI Verified by ${staffName}${utrNumber ? ` (UTR: ${utrNumber})` : ''}`
        : `Cash collected by ${staffName}${cashTendered ? ` (Tendered: ₹${cashTendered})` : ''}`,
    ]
      .filter(Boolean)
      .join(' | ');

    const res = endSession({
      sessionId: session.id,
      paymentMethod,
      staffName,
      notes: auditNotes,
      customFinalAmount: summary.isCustomOverride ? summary.finalAmount : undefined,
    });

    setIsSubmitting(false);
    if (res.success && res.completedSession) {
      onClose();
      // Directly transition to displaying the Digital Bill
      onSessionEnded(res.completedSession);
    }
  };

  const cashChangeReturn =
    paymentMethod === 'CASH' && Number(cashTendered) > summary.finalAmount
      ? Number(cashTendered) - summary.finalAmount
      : 0;

  const getStrategyLabel = () => {
    switch (settings.billingCalculationMode) {
      case 'ROUND_UP_15_MIN':
        return '15-Min Slots';
      case 'ROUND_UP_30_MIN':
        return '30-Min Slots';
      case 'ROUND_NEAREST_10_INR':
        return 'Nearest ₹10';
      case 'EXACT_PER_MINUTE':
      default:
        return 'Per-Minute Exact';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col my-auto max-h-[94vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                End Session & Bill Table
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {session.tableName} · {session.categoryName}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5">
          {/* Billing Calculation Box */}
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 text-white border border-slate-800 shadow-xl">
            <div className="flex items-center justify-between text-xs text-slate-400 pb-3 border-b border-slate-800">
              <span>
                Customer: <strong className="text-white">{session.customerName || 'Walk-in'}</strong>
              </span>
              <span>
                Rate: <strong className="text-felt-400">{formatCurrency(session.hourlyRate)}/hr</strong>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 my-3 items-center">
              <div>
                <p className="text-[11px] text-slate-400 uppercase font-semibold">Total Playtime</p>
                <p className="text-xl sm:text-2xl font-mono font-bold text-white mt-0.5">
                  {formatDurationHMS(summary.totalSeconds)}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  ({formatMinutesHuman(summary.totalMinutes)})
                  {summary.billableMinutes !== summary.totalMinutes && (
                    <span className="text-felt-400 ml-1">
                      &rarr; {summary.billableMinutes}m billable
                    </span>
                  )}
                </p>
              </div>

              <div className="text-right">
                <div className="flex items-center justify-end gap-1.5">
                  <p className="text-[11px] text-slate-400 uppercase font-semibold">Net Payable</p>
                  {!isCustomAmountActive ? (
                    <button
                      type="button"
                      onClick={() => {
                        setIsCustomAmountActive(true);
                        setCustomAmountInput(String(summary.calculatedFinalAmount));
                      }}
                      className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-felt-600 text-felt-300 hover:text-white text-[10px] font-semibold flex items-center gap-1 transition-colors"
                      title="Set custom amount manually"
                    >
                      <Edit3 className="w-2.5 h-2.5" />
                      <span>Custom</span>
                    </button>
                  ) : (
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold uppercase">
                      Manual Override
                    </span>
                  )}
                </div>

                <p className={`text-2xl sm:text-3xl font-extrabold font-mono mt-0.5 ${summary.isCustomOverride ? 'text-amber-400' : 'text-felt-400'}`}>
                  {formatCurrency(summary.finalAmount)}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {summary.isCustomOverride ? (
                    <span className="text-amber-300">
                      Auto: {formatCurrency(summary.calculatedFinalAmount)}
                    </span>
                  ) : (
                    getStrategyLabel()
                  )}
                </p>
              </div>
            </div>

            {/* Custom Amount Editor Panel */}
            {isCustomAmountActive && (
              <div className="my-2 p-3 rounded-xl bg-amber-950/40 border border-amber-500/40 text-amber-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold flex items-center gap-1.5 text-amber-300">
                    <Edit3 className="w-3.5 h-3.5" />
                    Owner Manual Amount Override:
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsCustomAmountActive(false);
                      setCustomAmountInput('');
                    }}
                    className="text-[11px] text-slate-300 hover:text-white flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset to Auto</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">
                      ₹
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={10}
                      value={customAmountInput}
                      onChange={(e) => setCustomAmountInput(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 text-sm font-bold font-mono rounded-lg border border-amber-400/50 bg-slate-900 text-white focus:outline-none focus:ring-1 focus:ring-amber-400"
                      placeholder="Enter custom amount..."
                      autoFocus
                    />
                  </div>

                  {/* Quick Round buttons */}
                  <button
                    type="button"
                    onClick={() =>
                      setCustomAmountInput(
                        String(Math.round(summary.calculatedFinalAmount / 50) * 50)
                      )
                    }
                    className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 transition-colors"
                  >
                    Round ₹50
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCustomAmountInput(
                        String(Math.round(summary.calculatedFinalAmount / 100) * 100)
                      )
                    }
                    className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 transition-colors"
                  >
                    Round ₹100
                  </button>
                </div>

                <p className="text-[10px] text-slate-300 leading-tight">
                  The dynamic UPI QR code, verification amount, and final invoice bill will automatically use this custom amount.
                </p>
              </div>
            )}

            {/* Breakdown lines */}
            <div className="space-y-1.5 pt-2 border-t border-slate-800/80 text-xs">
              <div className="flex justify-between text-slate-300">
                <span>
                  Table Time Charge ({summary.totalMinutes}m
                  {summary.billableMinutes !== summary.totalMinutes ? ` billed as ${summary.billableMinutes}m` : ''}):
                </span>
                <span>{formatCurrency(summary.grossAmount)}</span>
              </div>

              {summary.fnbAmount > 0 && (
                <div className="flex justify-between text-amber-300">
                  <span>+ F&B Café Orders Charged to Table:</span>
                  <span className="font-semibold">{formatCurrency(summary.fnbAmount)}</span>
                </div>
              )}

              {summary.advanceDeduction > 0 && (
                <div className="flex justify-between text-felt-400 font-medium">
                  <span>- Booking Advance Credited:</span>
                  <span>- {formatCurrency(summary.advanceDeduction)}</span>
                </div>
              )}

              {summary.overtimeMinutes > 0 && (
                <div className="flex justify-between text-amber-400 text-[11px]">
                  <span>Overtime Duration:</span>
                  <span>+ {formatMinutesHuman(summary.overtimeMinutes)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Payment Method Selector */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
              Payment Method <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setPaymentMethod('UPI');
                  setShowVerificationAlert(false);
                }}
                className={`p-3.5 rounded-2xl border flex items-center justify-center gap-2.5 transition-all font-semibold text-sm ${
                  paymentMethod === 'UPI'
                    ? 'border-felt-500 bg-felt-500/10 dark:bg-felt-950/40 text-felt-700 dark:text-felt-300 ring-2 ring-felt-500/30 shadow-md'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                }`}
              >
                <QrCode className="w-5 h-5 text-felt-600" />
                <span>UPI QR (GPay / PhonePe)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPaymentMethod('CASH');
                  setShowVerificationAlert(false);
                }}
                className={`p-3.5 rounded-2xl border flex items-center justify-center gap-2.5 transition-all font-semibold text-sm ${
                  paymentMethod === 'CASH'
                    ? 'border-felt-500 bg-felt-500/10 dark:bg-felt-950/40 text-felt-700 dark:text-felt-300 ring-2 ring-felt-500/30 shadow-md'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                }`}
              >
                <Banknote className="w-5 h-5 text-emerald-600" />
                <span>Cash Payment</span>
              </button>
            </div>
          </div>

          {/* DYNAMIC UPI QR CODE & MANUAL OWNER VERIFICATION CARD */}
          {paymentMethod === 'UPI' && (
            <div className="space-y-3">
              <UpiPaymentQrCard
                amount={summary.finalAmount}
                tableName={session.tableName}
                sessionRef={`SESS-${session.id.slice(-6)}`}
                upiId={settings.upiId || 'breakpointlounge@okaxis'}
                payeeName={settings.upiPayeeName || settings.loungeName}
                isVerified={isUpiVerified}
                onVerificationChange={(val) => {
                  setIsUpiVerified(val);
                  if (val) setShowVerificationAlert(false);
                }}
                utrNumber={utrNumber}
                onUtrNumberChange={setUtrNumber}
              />

              {showVerificationAlert && !isUpiVerified && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs font-semibold flex items-center gap-2 animate-shake">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>
                    Owner / Staff manual payment verification is required! Please confirm payment received on your merchant device and check the box above.
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Cash Payment Details */}
          {paymentMethod === 'CASH' && (
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 dark:bg-emerald-950/20 text-slate-800 dark:text-slate-200 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                  <Banknote className="w-4 h-4" />
                  Collect Cash at Counter:
                </span>
                <span className="text-base font-extrabold text-emerald-600 font-mono">
                  {formatCurrency(summary.finalAmount)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Cash Tendered (₹)
                  </label>
                  <input
                    type="number"
                    value={cashTendered}
                    onChange={(e) => setCashTendered(e.target.value)}
                    placeholder={`e.g. ${summary.finalAmount}`}
                    className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Change to Return
                  </label>
                  <div className="px-3 py-1.5 text-xs rounded-xl bg-slate-100 dark:bg-slate-800 font-mono font-bold text-slate-900 dark:text-white">
                    {cashChangeReturn > 0 ? formatCurrency(cashChangeReturn) : '₹0'}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Staff and notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Processed By Staff
              </label>
              <input
                type="text"
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-felt-500"
                placeholder="Front Desk Staff"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Settlement Notes
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-felt-500"
                placeholder="e.g. Table cleared, balls returned"
              />
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Continue Playing
          </button>

          <button
            type="button"
            onClick={handleEndSession}
            disabled={isSubmitting}
            className={`flex items-center gap-2 px-6 py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-all shadow-lg active:scale-95 ${
              paymentMethod === 'UPI' && !isUpiVerified
                ? 'bg-amber-600 hover:bg-amber-700 text-white'
                : 'bg-felt-600 hover:bg-felt-700 text-white ring-2 ring-felt-500/30'
            }`}
          >
            {paymentMethod === 'UPI' ? (
              isUpiVerified ? (
                <>
                  <FileText className="w-4 h-4 text-felt-300" />
                  <span>Proceed to Bill ({formatCurrency(summary.finalAmount)})</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 text-amber-300" />
                  <span>Verify Payment & Proceed to Bill</span>
                </>
              )
            ) : (
              <>
                <FileText className="w-4 h-4 text-felt-300" />
                <span>Confirm Cash & Proceed to Bill ({formatCurrency(summary.finalAmount)})</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
