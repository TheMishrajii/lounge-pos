import React, { useState, useMemo } from 'react';
import { buildUpiPaymentUri, getUpiQrImageUrl, encodeQrData } from '../../utils/qrCode';
import { formatCurrency } from '../../utils/pricing';
import {
  QrCode,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Smartphone,
  ShieldCheck,
  ExternalLink,
} from 'lucide-react';

interface UpiPaymentQrCardProps {
  amount: number;
  tableName: string;
  sessionRef?: string;
  upiId?: string;
  payeeName?: string;
  isVerified: boolean;
  onVerificationChange: (verified: boolean) => void;
  utrNumber: string;
  onUtrNumberChange: (utr: string) => void;
}

export const UpiPaymentQrCard: React.FC<UpiPaymentQrCardProps> = ({
  amount,
  tableName,
  sessionRef,
  upiId = 'breakpointlounge@okaxis',
  payeeName = 'The Break Point Snooker Lounge',
  isVerified,
  onVerificationChange,
  utrNumber,
  onUtrNumberChange,
}) => {
  const [copied, setCopied] = useState<boolean>(false);
  const [imgLoadFailed, setImgLoadFailed] = useState<boolean>(false);

  // Generate UPI URI
  const upiUri = useMemo(() => {
    return buildUpiPaymentUri({
      vpa: upiId,
      payeeName,
      amount,
      transactionNote: `${tableName} Session Bill`,
      transactionRef: sessionRef,
    });
  }, [upiId, payeeName, amount, tableName, sessionRef]);

  // Offline SVG QR Matrix fallback
  const offlineQr = useMemo(() => {
    try {
      return encodeQrData(upiUri);
    } catch (e) {
      console.warn('Offline QR generation error:', e);
      return null;
    }
  }, [upiUri]);

  const handleCopyVpa = () => {
    navigator.clipboard?.writeText(upiId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-2xl border-2 border-felt-500/40 bg-gradient-to-b from-felt-950/20 via-slate-900 to-slate-950 p-4 sm:p-5 text-white shadow-xl space-y-4">
      {/* Header bar */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-felt-500/20 text-felt-400">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
              <span>UPI Instant Payment QR</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-felt-500/20 text-felt-300 font-mono font-medium">
                Dynamic
              </span>
            </h4>
            <p className="text-[11px] text-slate-400">
              Scan with Google Pay, PhonePe, Paytm, or BHIM
            </p>
          </div>
        </div>

        {/* Amount Badge */}
        <div className="text-right">
          <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
            Payable Amount
          </p>
          <p className="text-lg sm:text-xl font-extrabold text-felt-400 font-mono">
            {formatCurrency(amount)}
          </p>
        </div>
      </div>

      {/* QR Code Presentation Box */}
      <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6 bg-slate-900/90 p-4 rounded-xl border border-slate-800">
        {/* QR Display */}
        <div className="relative group shrink-0">
          <div className="p-2.5 bg-white rounded-xl shadow-lg border-2 border-felt-500 flex items-center justify-center">
            {!imgLoadFailed ? (
              <img
                src={getUpiQrImageUrl(upiUri, 180)}
                alt="UPI Payment QR"
                className="w-36 h-36 object-contain"
                onError={() => setImgLoadFailed(true)}
              />
            ) : offlineQr ? (
              /* Pure Offline SVG QR Renderer */
              <svg
                viewBox={`0 0 ${offlineQr.size} ${offlineQr.size}`}
                className="w-36 h-36"
                shapeRendering="crispEdges"
              >
                <rect width={offlineQr.size} height={offlineQr.size} fill="#ffffff" />
                {offlineQr.matrix.map((row, r) =>
                  row.map((col, c) =>
                    col ? (
                      <rect
                        key={`${r}-${c}`}
                        x={c}
                        y={r}
                        width={1}
                        height={1}
                        fill="#0b0f17"
                      />
                    ) : null
                  )
                )}
              </svg>
            ) : (
              <div className="w-36 h-36 flex items-center justify-center text-slate-800 text-xs font-mono">
                QR Render Error
              </div>
            )}
          </div>
          <div className="absolute -bottom-2 inset-x-0 flex justify-center">
            <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-slate-900 text-slate-200 border border-slate-700 shadow-sm uppercase tracking-wide">
              {tableName}
            </span>
          </div>
        </div>

        {/* Payment Meta & Instructions */}
        <div className="flex-1 space-y-2.5 text-xs w-full">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400">Payee Business</p>
            <p className="font-semibold text-white text-sm">{payeeName}</p>
          </div>

          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400">Merchant UPI ID (VPA)</p>
            <div className="flex items-center gap-2 mt-0.5">
              <code className="px-2 py-1 rounded-lg bg-slate-800 text-felt-300 font-mono text-xs border border-slate-700">
                {upiId}
              </code>
              <button
                type="button"
                onClick={handleCopyVpa}
                className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                title="Copy UPI ID"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Supported UPI Apps Pills */}
          <div className="pt-1">
            <p className="text-[10px] text-slate-400 mb-1">Supported Payment Apps:</p>
            <div className="flex flex-wrap gap-1">
              <span className="px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 text-[10px] font-medium">
                Google Pay
              </span>
              <span className="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 text-[10px] font-medium">
                PhonePe
              </span>
              <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 text-[10px] font-medium">
                Paytm
              </span>
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-medium">
                BHIM UPI
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Manual Owner / Counter Staff Verification Section */}
      <div
        className={`p-3.5 rounded-xl border transition-all ${
          isVerified
            ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
            : 'bg-amber-950/30 border-amber-500/40 text-amber-200'
        }`}
      >
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 shrink-0">
            {isVerified ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            ) : (
              <AlertCircle className="w-5 h-5 text-amber-400" />
            )}
          </div>

          <div className="flex-1 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold">
                {isVerified
                  ? 'Payment Verified by Owner / Staff'
                  : 'Awaiting Staff / Owner Manual Verification'}
              </p>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                  isVerified
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                }`}
              >
                {isVerified ? 'VERIFIED' : 'PENDING CHECK'}
              </span>
            </div>

            <p className="text-[11px] text-slate-300 leading-relaxed">
              {isVerified
                ? `You have confirmed receipt of ${formatCurrency(amount)} in the business account. Click "Proceed to Bill" below to finalize.`
                : `Ask customer to scan and pay ${formatCurrency(amount)}. Check your Soundbox, SMS, or UPI business app, then mark verified below.`}
            </p>

            {/* Verification Checkbox */}
            <label className="flex items-center gap-2.5 pt-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isVerified}
                onChange={(e) => onVerificationChange(e.target.checked)}
                className="w-4 h-4 rounded border-slate-700 bg-slate-800 text-felt-600 focus:ring-felt-500 focus:ring-offset-slate-900 cursor-pointer"
              />
              <span className="text-xs font-bold text-white hover:text-felt-300 transition-colors">
                I have manually verified payment receipt of {formatCurrency(amount)}
              </span>
            </label>

            {/* Optional UTR / Reference Input */}
            {isVerified && (
              <div className="pt-2 flex items-center gap-2">
                <span className="text-[10px] uppercase font-bold text-slate-400 shrink-0">
                  UTR / Ref No:
                </span>
                <input
                  type="text"
                  value={utrNumber}
                  onChange={(e) => onUtrNumberChange(e.target.value)}
                  placeholder="Optional 12-digit UPI UTR"
                  className="px-2.5 py-1 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white font-mono placeholder:text-slate-500 focus:outline-none focus:border-felt-500 w-full max-w-xs"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

