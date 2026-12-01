import React, { useState } from 'react';
import { useLounge } from '../../context/LoungeContext';
import {
  Settings,
  Upload,
  Building,
  Phone,
  MapPin,
  Moon,
  Sun,
  Volume2,
  RotateCcw,
  CheckCircle,
  HelpCircle,
  Save,
  Clock,
  Package,
  QrCode,
  Percent,
  Calculator,
  Banknote,
} from 'lucide-react';

export const SettingsView: React.FC = () => {
  const { settings, updateSettings, toggleTheme, resetToSampleData } = useLounge();

  const [loungeName, setLoungeName] = useState(settings.loungeName);
  const [tagline, setTagline] = useState(settings.tagline);
  const [phone, setPhone] = useState(settings.phone);
  const [address, setAddress] = useState(settings.address);
  const [logoPreview, setLogoPreview] = useState(settings.logoDataUrl || '');

  // Advanced Pricing Settings
  const [peakHourStart, setPeakHourStart] = useState(settings.peakHourStart || '18:00');
  const [peakHourEnd, setPeakHourEnd] = useState(settings.peakHourEnd || '23:00');

  // F&B Settings
  const [allowNegativeStock, setAllowNegativeStock] = useState(settings.allowNegativeStock || false);
  const [autoApproveQrOrders, setAutoApproveQrOrders] = useState(settings.autoApproveQrOrders || false);
  const [defaultTaxPercent, setDefaultTaxPercent] = useState(settings.defaultTaxPercent || 5);

  // UPI Digital Payments Settings
  const [upiId, setUpiId] = useState(settings.upiId || 'breakpointlounge@okaxis');
  const [upiPayeeName, setUpiPayeeName] = useState(
    settings.upiPayeeName || 'The Break Point Snooker & Pool Lounge'
  );

  // Billing Calculation Strategy Settings
  const [billingCalculationMode, setBillingCalculationMode] = useState(
    settings.billingCalculationMode || 'EXACT_PER_MINUTE'
  );
  const [minimumSessionCharge, setMinimumSessionCharge] = useState<number>(
    settings.minimumSessionCharge || 0
  );

  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setLogoPreview(result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveLogo = () => {
    setLogoPreview('');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      loungeName: loungeName.trim() || 'Cue Lounge',
      tagline: tagline.trim(),
      phone: phone.trim(),
      address: address.trim(),
      logoDataUrl: logoPreview,
      peakHourStart,
      peakHourEnd,
      billingCalculationMode,
      minimumSessionCharge: Math.max(0, Number(minimumSessionCharge) || 0),
      allowNegativeStock,
      autoApproveQrOrders,
      defaultTaxPercent: Number(defaultTaxPercent) || 0,
      upiId: upiId.trim() || 'breakpointlounge@okaxis',
      upiPayeeName: upiPayeeName.trim() || loungeName.trim(),
    });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleResetData = () => {
    if (
      window.confirm(
        'Are you sure you want to restore initial demo data? This will repopulate tables, advanced pricing rules, bookings, and sample records.'
      )
    ) {
      resetToSampleData();
      setLoungeName('The Break Point Snooker & Pool Lounge');
      setTagline('Premium Cue Sports & Gaming Lounge');
      setPhone('+91 98765 43210');
      setAddress('Plot 42, 2nd Floor, Grand Arena Mall, Indiranagar, Bengaluru - 560038');
      setLogoPreview('');
      setPeakHourStart('18:00');
      setPeakHourEnd('23:00');
      setBillingCalculationMode('EXACT_PER_MINUTE');
      setMinimumSessionCharge(0);
      setAllowNegativeStock(false);
      setAutoApproveQrOrders(false);
      setDefaultTaxPercent(5);
      setUpiId('breakpointlounge@okaxis');
      setUpiPayeeName('The Break Point Snooker & Pool Lounge');
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          Lounge Settings & Profile
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Configure business details, peak-hour definitions, and F&B inventory safeguards
        </p>
      </div>

      {savedSuccess && (
        <div className="p-3.5 rounded-2xl bg-felt-500/10 border border-felt-500/30 text-felt-700 dark:text-felt-300 text-xs sm:text-sm font-semibold flex items-center gap-2 shadow-sm">
          <CheckCircle className="w-4 h-4 text-felt-600" />
          <span>Settings saved successfully to offline browser storage!</span>
        </div>
      )}

      {/* Main Settings Form */}
      <form onSubmit={handleSave} className="space-y-6">
        {/* Business Profile */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <Building className="w-4 h-4 text-felt-600" />
            <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
              Business Identity
            </h3>
          </div>

          {/* Logo upload */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
              Lounge Logo (Printed on Bills)
            </label>
            <div className="flex items-center gap-4">
              {logoPreview ? (
                <div className="relative group">
                  <img
                    src={logoPreview}
                    alt="Logo Preview"
                    className="w-16 h-16 rounded-2xl object-cover border border-slate-300 dark:border-slate-700 shadow-sm"
                  />
                  <button
                    type="button"
                    onClick={handleRemoveLogo}
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-600 text-white text-[10px] flex items-center justify-center shadow-md hover:bg-red-700"
                  >
                    ✕
                  </button>
                </div>
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 border-2 border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-400">
                  <Upload className="w-6 h-6" />
                </div>
              )}

              <div>
                <label className="px-3.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer inline-flex items-center gap-1.5 transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Logo Image</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
                <p className="text-[11px] text-slate-400 mt-1">
                  PNG, JPG or SVG. Converted to offline data URL.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Lounge Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={loungeName}
                onChange={(e) => setLoungeName(e.target.value)}
                className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-felt-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Tagline / Subheading
              </label>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-felt-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Contact Phone Number
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-felt-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Operating Currency
              </label>
              <input
                type="text"
                disabled
                value="Indian Rupee (INR - ₹)"
                className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 cursor-not-allowed font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
              Physical Lounge Address
            </label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-felt-500"
            />
          </div>
        </div>

        {/* UPI Digital Payments & QR Configuration */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <QrCode className="w-4 h-4 text-felt-600" />
            <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
              UPI Digital Payments & Billing QR Code
            </h3>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Configure your merchant UPI VPA. When ending a session, a dynamic payment QR code with the exact bill amount will be presented to the customer.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Merchant UPI ID (VPA) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="e.g. breakpointlounge@okaxis"
                className="w-full px-3.5 py-2 text-xs sm:text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-felt-500"
                required
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Works with Google Pay, PhonePe, Paytm, BHIM, CRED
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Merchant / Business Name on UPI
              </label>
              <input
                type="text"
                value={upiPayeeName}
                onChange={(e) => setUpiPayeeName(e.target.value)}
                placeholder="e.g. The Break Point Lounge"
                className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-felt-500"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Displayed on customer's phone when scanning QR
              </p>
            </div>
          </div>
        </div>

        {/* Net Payable & Billing Calculation Strategy */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <Calculator className="w-4 h-4 text-felt-600" />
            <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
              Net Payable & Billing Calculation Options
            </h3>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Control how playtime duration is converted into the net payable bill amount when ending sessions:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Playtime Calculation Strategy
              </label>
              <select
                value={billingCalculationMode}
                onChange={(e) => setBillingCalculationMode(e.target.value as any)}
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-felt-500"
              >
                <option value="EXACT_PER_MINUTE">
                  Exact Per-Minute (Fair exact minutes calculation)
                </option>
                <option value="ROUND_UP_15_MIN">
                  Round Up to Next 15-Minute Slot (e.g. 18 min &rarr; 30 min)
                </option>
                <option value="ROUND_UP_30_MIN">
                  Round Up to Next 30-Minute Slot (e.g. 20 min &rarr; 30 min, 35 min &rarr; 60 min)
                </option>
                <option value="ROUND_NEAREST_10_INR">
                  Round Net Amount to Nearest ₹10 (e.g. ₹134 &rarr; ₹130, ₹137 &rarr; ₹140)
                </option>
              </select>
              <p className="text-[11px] text-slate-400 mt-1.5">
                Note: Counter staff can still override the amount manually on the spot during billing.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Minimum Session Charge Threshold (₹)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">
                  ₹
                </span>
                <input
                  type="number"
                  min={0}
                  step={10}
                  value={minimumSessionCharge}
                  onChange={(e) => setMinimumSessionCharge(Number(e.target.value))}
                  placeholder="0 (No minimum)"
                  className="w-full pl-8 pr-3.5 py-2 text-xs sm:text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-felt-500"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1.5">
                Minimum bill charge even if player leaves early (e.g. ₹50 or ₹100). Set 0 to disable.
              </p>
            </div>
          </div>

          {/* Quick Explanation Banner */}
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 flex items-center justify-between">
            <span className="font-medium">
              Active Mode:{' '}
              <strong className="text-felt-600 dark:text-felt-400">
                {billingCalculationMode === 'EXACT_PER_MINUTE' && 'Per-Minute Exact'}
                {billingCalculationMode === 'ROUND_UP_15_MIN' && '15-Minute Block Rounding'}
                {billingCalculationMode === 'ROUND_UP_30_MIN' && '30-Minute Half-Hour Block Rounding'}
                {billingCalculationMode === 'ROUND_NEAREST_10_INR' && 'Nearest ₹10 Cash Friendly'}
              </strong>
            </span>
            <span className="text-[11px] text-slate-500">
              {minimumSessionCharge > 0 ? `Min ₹${minimumSessionCharge}` : 'No minimum charge'}
            </span>
          </div>
        </div>

        {/* Peak Hours Configuration */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <Clock className="w-4 h-4 text-felt-600" />
            <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
              Peak Hours Dynamic Rate Window
            </h3>
          </div>

          <p className="text-xs text-slate-500">
            Pricing rules targeting "Peak Hours" automatically activate when a session begins inside this time bracket:
          </p>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Peak Hours Start
              </label>
              <input
                type="time"
                value={peakHourStart}
                onChange={(e) => setPeakHourStart(e.target.value)}
                className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Peak Hours End
              </label>
              <input
                type="time"
                value={peakHourEnd}
                onChange={(e) => setPeakHourEnd(e.target.value)}
                className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>
        </div>

        {/* F&B POS and Inventory Settings */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <Package className="w-4 h-4 text-felt-600" />
            <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
              Food & Beverage POS & Inventory Policy
            </h3>
          </div>

          {/* Negative Stock Toggle */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
            <div>
              <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                Permit Negative Stock Overdraft
              </p>
              <p className="text-[11px] text-slate-500">
                When disabled, sales are strictly blocked if item inventory reaches 0
              </p>
            </div>
            <input
              type="checkbox"
              checked={allowNegativeStock}
              onChange={(e) => setAllowNegativeStock(e.target.checked)}
              className="w-4 h-4 text-felt-600 rounded border-slate-300 focus:ring-felt-500"
            />
          </div>

          {/* Auto-Approve QR Orders */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
            <div>
              <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                Auto-Approve Customer QR Orders
              </p>
              <p className="text-[11px] text-slate-500">
                When enabled, QR orders immediately dispatch to kitchen without counter review
              </p>
            </div>
            <input
              type="checkbox"
              checked={autoApproveQrOrders}
              onChange={(e) => setAutoApproveQrOrders(e.target.checked)}
              className="w-4 h-4 text-felt-600 rounded border-slate-300 focus:ring-felt-500"
            />
          </div>

          {/* Default GST / Tax % */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
            <div>
              <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                F&B GST / Sales Tax Rate (%)
              </p>
              <p className="text-[11px] text-slate-500">
                Standard restaurant tax applied at checkout (Default: 5% GST)
              </p>
            </div>
            <div className="w-24 relative">
              <input
                type="number"
                min="0"
                max="28"
                value={defaultTaxPercent}
                onChange={(e) => setDefaultTaxPercent(Number(e.target.value))}
                className="w-full pr-7 pl-3 py-1.5 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-right"
              />
              <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-bold">
                %
              </span>
            </div>
          </div>
        </div>

        {/* Preferences and Theme */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <Sun className="w-4 h-4 text-felt-600" />
            <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
              App Preferences
            </h3>
          </div>

          {/* Theme switch */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
            <div>
              <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                Interface Color Theme
              </p>
              <p className="text-[11px] text-slate-500">
                Currently using {settings.theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
              </p>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-xs font-semibold shadow-sm text-slate-700 dark:text-slate-200"
            >
              {settings.theme === 'dark' ? (
                <>
                  <Sun className="w-4 h-4 text-amber-400" />
                  <span>Switch to Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-slate-700" />
                  <span>Switch to Dark</span>
                </>
              )}
            </button>
          </div>

          {/* Sound Alerts */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
            <div>
              <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                Session Expiry & Order Chimes
              </p>
              <p className="text-[11px] text-slate-500">
                Play pleasant synthesizer chime alert on expiry and incoming orders
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.enableSoundAlerts}
              onChange={(e) => updateSettings({ enableSoundAlerts: e.target.checked })}
              className="w-4 h-4 text-felt-600 rounded border-slate-300 focus:ring-felt-500"
            />
          </div>
        </div>

        {/* Save button */}
        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={handleResetData}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Demo Data</span>
          </button>

          <button
            type="submit"
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-felt-600 hover:bg-felt-700 text-white font-bold text-xs sm:text-sm shadow-md active:scale-95 transition-all"
          >
            <Save className="w-4 h-4" />
            <span>Save Settings</span>
          </button>
        </div>
      </form>
    </div>
  );
};
