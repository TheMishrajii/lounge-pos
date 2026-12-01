import React from 'react';
import { CompletedSession } from '../../types';
import { useLounge } from '../../context/LoungeContext';
import {
  formatCurrency,
  formatDateTime,
  formatMinutesHuman,
} from '../../utils/pricing';
import { X, Printer, CheckCircle2, QrCode, Banknote, Share2 } from 'lucide-react';

interface DigitalBillModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: CompletedSession | null;
}

export const DigitalBillModal: React.FC<DigitalBillModalProps> = ({
  isOpen,
  onClose,
  session,
}) => {
  const { settings } = useLounge();

  if (!isOpen || !session) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Top Control Bar */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-felt-500 animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Official Tax Invoice / Bill
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex items-center gap-1 text-xs font-medium"
              title="Print Receipt"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">Print</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Bill Area */}
        <div id="printable-bill" className="p-6 overflow-y-auto space-y-6 text-slate-800 dark:text-slate-100">
          {/* Lounge Header */}
          <div className="text-center pb-4 border-b border-dashed border-slate-300 dark:border-slate-700">
            {settings.logoDataUrl ? (
              <img
                src={settings.logoDataUrl}
                alt="Lounge Logo"
                className="w-14 h-14 mx-auto mb-2 object-contain rounded-full border border-felt-500"
              />
            ) : (
              <div className="w-12 h-12 mx-auto mb-2 rounded-2xl bg-gradient-to-tr from-felt-600 to-felt-800 text-white flex items-center justify-center text-xl shadow-md">
                🎱
              </div>
            )}
            <h2 className="text-lg font-black tracking-tight text-slate-900 dark:text-white">
              {settings.loungeName}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {settings.tagline}
            </p>
            <p className="text-[11px] text-slate-400 mt-1 max-w-xs mx-auto leading-relaxed">
              {settings.address}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300 font-semibold mt-1">
              Ph: {settings.phone}
            </p>
          </div>

          {/* Receipt Meta */}
          <div className="flex justify-between text-xs py-2 border-b border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400">
            <div>
              <span>Receipt ID:</span>
              <p className="font-mono font-bold text-slate-900 dark:text-white uppercase">
                #{session.id.slice(-8)}
              </p>
            </div>
            <div className="text-right">
              <span>Date & Time:</span>
              <p className="font-medium text-slate-800 dark:text-slate-200">
                {formatDateTime(session.completedAt)}
              </p>
            </div>
          </div>

          {/* Session Details Table */}
          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800/80">
              <span className="text-slate-500 dark:text-slate-400">Table:</span>
              <span className="font-bold text-slate-900 dark:text-white">{session.tableName}</span>
            </div>

            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800/80">
              <span className="text-slate-500 dark:text-slate-400">Category:</span>
              <span className="font-medium text-slate-700 dark:text-slate-300">
                {session.categoryName}
              </span>
            </div>

            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800/80">
              <span className="text-slate-500 dark:text-slate-400">Guest / Player:</span>
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {session.customerName || 'Walk-in Guest'}
                {session.customerPhone && ` (${session.customerPhone})`}
              </span>
            </div>

            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800/80">
              <span className="text-slate-500 dark:text-slate-400">Session Start:</span>
              <span className="font-mono text-slate-800 dark:text-slate-200">
                {formatDateTime(session.startTime)}
              </span>
            </div>

            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800/80">
              <span className="text-slate-500 dark:text-slate-400">Session End:</span>
              <span className="font-mono text-slate-800 dark:text-slate-200">
                {formatDateTime(session.endTime)}
              </span>
            </div>

            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800/80">
              <span className="text-slate-500 dark:text-slate-400">Total Duration:</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {formatMinutesHuman(session.durationMinutes)}
              </span>
            </div>

            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800/80">
              <span className="text-slate-500 dark:text-slate-400">Hourly Rate Applied:</span>
              <span className="font-mono font-medium text-slate-800 dark:text-slate-200">
                {formatCurrency(session.hourlyRate)}/hr
                {session.pricingRuleApplied && (
                  <span className="text-[10px] text-felt-600 block sm:inline sm:ml-1">
                    ({session.pricingRuleApplied})
                  </span>
                )}
              </span>
            </div>

            {session.grossAmount != null && session.advanceDeduction > 0 && (
              <>
                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800/80 text-slate-600">
                  <span>Gross Session Amount:</span>
                  <span className="font-mono font-medium">{formatCurrency(session.grossAmount)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800/80 text-felt-600 font-semibold">
                  <span>Advance Payment Credited:</span>
                  <span className="font-mono">- {formatCurrency(session.advanceDeduction)}</span>
                </div>
              </>
            )}

            {session.overtimeMinutes > 0 && (
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800/80 text-amber-600 dark:text-amber-400">
                <span>Additional Overtime:</span>
                <span className="font-bold">+{formatMinutesHuman(session.overtimeMinutes)}</span>
              </div>
            )}

            {/* Itemized F&B Café Orders Charged to Table */}
            {session.fnbAmount && session.fnbAmount > 0 && (
              <div className="pt-2 border-t border-dashed border-slate-200 dark:border-slate-700">
                <div className="flex justify-between items-center text-xs font-bold text-amber-600 dark:text-amber-400 mb-1.5">
                  <span>Café & Refreshments Consumed:</span>
                  <span className="font-mono">+{formatCurrency(session.fnbAmount)}</span>
                </div>
                {session.fnbItems && session.fnbItems.length > 0 && (
                  <div className="space-y-1 pl-2 border-l-2 border-amber-500/30 text-[11px] text-slate-600 dark:text-slate-400">
                    {session.fnbItems.map((item, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span>
                          {item.quantity}x {item.productName}
                          {item.variantName ? ` (${item.variantName})` : ''}
                        </span>
                        <span className="font-mono font-medium">{formatCurrency(item.totalPrice)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Custom Amount Adjustment if set by owner */}
            {session.customAmountOverride != null && (
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between text-amber-600 dark:text-amber-400 text-xs font-semibold">
                <span>Owner Custom Price Adjustment:</span>
                <span>
                  Fixed at {formatCurrency(session.finalAmount)}
                  {session.originalCalculatedAmount && (
                    <span className="text-[10px] text-slate-400 block sm:inline sm:ml-1 line-through">
                      ({formatCurrency(session.originalCalculatedAmount)})
                    </span>
                  )}
                </span>
              </div>
            )}
          </div>

          {/* Grand Total Highlight */}
          <div className="p-4 rounded-2xl bg-felt-500/10 dark:bg-felt-950/40 border border-felt-500/30">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs uppercase font-bold text-felt-700 dark:text-felt-300">
                  Total Amount Paid
                </span>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {session.customAmountOverride != null
                    ? 'Agreed custom settlement rate'
                    : 'Calculated accurately per lounge policy'}
                </p>
              </div>
              <div className="text-right">
                <span className="text-2xl sm:text-3xl font-extrabold text-felt-600 dark:text-felt-400">
                  {formatCurrency(session.finalAmount)}
                </span>
              </div>
            </div>

            <div className="mt-3 pt-2.5 border-t border-felt-500/20 flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                {session.paymentMethod === 'UPI' ? (
                  <QrCode className="w-4 h-4 text-felt-600" />
                ) : (
                  <Banknote className="w-4 h-4 text-emerald-600" />
                )}
                Payment Mode:{' '}
                <strong className="text-slate-900 dark:text-white">
                  {session.paymentMethod === 'UPI' ? 'UPI (Verified Digital Receipt)' : 'Cash in Hand'}
                </strong>
              </span>
              <span className="flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full text-[11px]">
                <CheckCircle2 className="w-3.5 h-3.5" /> Paid & Settled
              </span>
            </div>
          </div>

          {/* Notes or Attendant */}
          <div className="text-center text-[11px] text-slate-400 dark:text-slate-500 pt-2 border-t border-dashed border-slate-200 dark:border-slate-800">
            <p>Billed by: {session.staffName || 'Staff'}</p>
            {session.notes && <p className="italic mt-0.5">Note: "{session.notes}"</p>}
            <p className="font-semibold text-slate-600 dark:text-slate-400 mt-2">
              Thank you for playing at {settings.loungeName}!
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between">
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Print Receipt</span>
          </button>
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs sm:text-sm font-bold rounded-xl bg-felt-600 hover:bg-felt-700 text-white shadow-sm transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

