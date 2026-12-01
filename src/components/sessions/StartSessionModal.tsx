import React, { useState, useEffect } from 'react';
import { useLounge } from '../../context/LoungeContext';
import { formatCurrency, getEffectiveHourlyRate } from '../../utils/pricing';
import { X, Play, Clock, User, Phone, FileText, CheckCircle2, Sparkles } from 'lucide-react';

interface StartSessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTableId?: string | null;
}

export const StartSessionModal: React.FC<StartSessionModalProps> = ({
  isOpen,
  onClose,
  initialTableId,
}) => {
  const { tables, categories, startSession, getDynamicRateForTable, currentTime } = useLounge();

  // Filter only active available tables
  const availableTables = tables.filter((t) => t.isActive && t.status === 'available');

  const [selectedTableId, setSelectedTableId] = useState<string>('');
  const [plannedDuration, setPlannedDuration] = useState<number>(60); // default 60 mins
  const [customMinutes, setCustomMinutes] = useState<string>('');
  const [isCustom, setIsCustom] = useState<boolean>(false);
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [customRateEnabled, setCustomRateEnabled] = useState<boolean>(false);
  const [customRateInput, setCustomRateInput] = useState<number>(250);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      setError('');
      if (initialTableId && availableTables.some((t) => t.id === initialTableId)) {
        setSelectedTableId(initialTableId);
      } else if (availableTables.length > 0) {
        setSelectedTableId(availableTables[0].id);
      } else {
        setSelectedTableId('');
      }
      setPlannedDuration(60);
      setIsCustom(false);
      setCustomMinutes('');
      setCustomerName('');
      setCustomerPhone('');
      setNotes('');
      setCustomRateEnabled(false);
    }
  }, [isOpen, initialTableId, tables]);

  if (!isOpen) return null;

  const currentTable = tables.find((t) => t.id === selectedTableId);
  const dynamicRateInfo = currentTable ? getDynamicRateForTable(currentTable, currentTime) : null;
  const effectiveRate = customRateEnabled
    ? customRateInput
    : dynamicRateInfo ? dynamicRateInfo.rate : 200;

  const presetDurations = [
    { label: '30 mins', value: 30 },
    { label: '1 hour', value: 60 },
    { label: '1.5 hrs', value: 90 },
    { label: '2 hours', value: 120 },
    { label: 'Open-ended', value: 0 },
  ];

  const handleDurationSelect = (mins: number) => {
    setIsCustom(false);
    setPlannedDuration(mins);
  };

  const handleCustomChange = (val: string) => {
    setCustomMinutes(val);
    const num = parseInt(val, 10);
    if (!isNaN(num) && num > 0) {
      setPlannedDuration(num);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTableId) {
      setError('Please select an available table.');
      return;
    }

    const duration = isCustom ? parseInt(customMinutes, 10) || 60 : plannedDuration;

    const res = startSession({
      tableId: selectedTableId,
      plannedDurationMinutes: duration,
      customerName,
      customerPhone,
      notes,
      customHourlyRate: customRateEnabled ? Number(customRateInput) : undefined,
    });

    if (!res.success) {
      setError(res.message || 'Failed to start session.');
      return;
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-felt-600 text-white">
              <Play className="w-5 h-5 fill-current" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Start New Session
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Allocate table and begin live session timer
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
          {error && (
            <div className="p-3 text-xs sm:text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl">
              {error}
            </div>
          )}

          {/* Table Selection */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
              Select Table <span className="text-red-500">*</span>
            </label>
            {availableTables.length === 0 ? (
              <div className="p-4 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 text-xs sm:text-sm">
                No tables are currently available. All active tables are either occupied or inactive.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                {availableTables.map((tbl) => {
                  const cat = categories.find((c) => c.id === tbl.categoryId);
                  const rate = getDynamicRateForTable(tbl, currentTime).rate;
                  const isSelected = selectedTableId === tbl.id;
                  return (
                    <button
                      type="button"
                      key={tbl.id}
                      onClick={() => setSelectedTableId(tbl.id)}
                      className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                        isSelected
                          ? 'border-felt-500 bg-felt-500/10 dark:bg-felt-950/40 text-slate-900 dark:text-white ring-2 ring-felt-500/30'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-800/40 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <span className="font-semibold text-xs sm:text-sm line-clamp-1">
                          {tbl.name}
                        </span>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-felt-600 shrink-0" />}
                      </div>
                      <div className="flex items-center justify-between mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span>{cat?.name || 'Category'}</span>
                        <span className="font-mono font-bold text-felt-600 dark:text-felt-400">
                          {formatCurrency(rate)}/hr
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Rate Summary for selected table */}
          {currentTable && dynamicRateInfo && (
            <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span className="font-semibold">{dynamicRateInfo.ruleName}</span>
                </div>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {formatCurrency(effectiveRate)} / hour{' '}
                  <span className="text-slate-500 font-normal">
                    (~{formatCurrency(Math.round(effectiveRate / 60))}/min)
                  </span>
                </span>
              </div>

              {/* Rate Override Option */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-700/60 flex items-center justify-between text-xs">
                <label className="text-slate-500 flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={customRateEnabled}
                    onChange={(e) => {
                      setCustomRateEnabled(e.target.checked);
                      if (e.target.checked) setCustomRateInput(dynamicRateInfo.rate);
                    }}
                    className="rounded text-felt-600 focus:ring-felt-500"
                  />
                  <span>Manual rate override for this session</span>
                </label>

                {customRateEnabled && (
                  <div className="flex items-center gap-1">
                    <span className="text-slate-400 font-bold">₹</span>
                    <input
                      type="number"
                      min="10"
                      step="10"
                      value={customRateInput}
                      onChange={(e) => setCustomRateInput(Number(e.target.value))}
                      className="w-20 px-2 py-0.5 text-xs font-bold rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                    />
                    <span className="text-[11px] text-slate-400">/hr</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Duration Selection */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
              Planned Session Duration
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mb-2">
              {presetDurations.map((p) => {
                const isSelected = !isCustom && plannedDuration === p.value;
                return (
                  <button
                    type="button"
                    key={p.value}
                    onClick={() => handleDurationSelect(p.value)}
                    className={`py-2 px-2 rounded-xl text-xs font-semibold border transition-all text-center ${
                      isSelected
                        ? 'border-felt-500 bg-felt-600 text-white shadow-sm'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 mt-2">
              <button
                type="button"
                onClick={() => setIsCustom(!isCustom)}
                className={`text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors ${
                  isCustom
                    ? 'border-felt-500 bg-felt-50 dark:bg-felt-950/40 text-felt-600 dark:text-felt-400 font-bold'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                Custom minutes
              </button>

              {isCustom && (
                <div className="flex items-center gap-1.5 flex-1">
                  <input
                    type="number"
                    min="1"
                    max="600"
                    placeholder="e.g. 45"
                    value={customMinutes}
                    onChange={(e) => handleCustomChange(e.target.value)}
                    className="w-24 px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-felt-500"
                  />
                  <span className="text-xs text-slate-500">minutes</span>
                </div>
              )}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
              {plannedDuration > 0
                ? `An alert will sound after ${plannedDuration} minutes. Overtime will continue tracking without auto-stopping.`
                : 'Open-ended session. The timer will run until stopped manually.'}
            </p>
          </div>

          {/* Customer Details (Optional) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1 flex items-center gap-1">
                <User className="w-3.5 h-3.5" /> Customer Name (Optional)
              </label>
              <input
                type="text"
                placeholder="Walk-in Guest / Rahul"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-felt-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1 flex items-center gap-1">
                <Phone className="w-3.5 h-3.5" /> Phone Number (Optional)
              </label>
              <input
                type="tel"
                placeholder="+91 98765 00000"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-felt-500"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1 flex items-center gap-1">
              <FileText className="w-3.5 h-3.5" /> Session Notes
            </label>
            <input
              type="text"
              placeholder="e.g. Requested tournament balls or cue chalk"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-felt-500"
            />
          </div>

          {/* Submit Actions */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={availableTables.length === 0 || !selectedTableId}
              className="flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-bold rounded-xl bg-felt-600 hover:bg-felt-700 disabled:opacity-50 disabled:cursor-not-allowed text-white shadow-md shadow-felt-900/30 active:scale-95 transition-all"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start Session Now</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

