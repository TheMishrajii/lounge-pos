import React, { useState, useEffect } from 'react';
import { useLounge } from '../../context/LoungeContext';
import { PricingRule, DayTypeRule, TimeTypeRule, RuleScope } from '../../types';
import { formatCurrency } from '../../utils/pricing';
import { X, Sparkles, Clock, Calendar, ShieldAlert } from 'lucide-react';

interface PricingRuleModalProps {
  isOpen: boolean;
  onClose: () => void;
  ruleToEdit?: PricingRule | null;
}

export const PricingRuleModal: React.FC<PricingRuleModalProps> = ({
  isOpen,
  onClose,
  ruleToEdit,
}) => {
  const { categories, tables, addPricingRule, updatePricingRule } = useLounge();

  const [name, setName] = useState('');
  const [scope, setScope] = useState<RuleScope>('category');
  const [categoryId, setCategoryId] = useState('');
  const [tableId, setTableId] = useState('');
  const [dayType, setDayType] = useState<DayTypeRule>('weekend');
  const [timeType, setTimeType] = useState<TimeTypeRule>('peak');
  const [customStartTime, setCustomStartTime] = useState('18:00');
  const [customEndTime, setCustomEndTime] = useState('23:00');
  const [ratePerHour, setRatePerHour] = useState<number>(350);
  const [effectiveStartDate, setEffectiveStartDate] = useState('');
  const [effectiveEndDate, setEffectiveEndDate] = useState('');
  const [priority, setPriority] = useState<number>(10);
  const [isActive, setIsActive] = useState<boolean>(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setError('');
      if (ruleToEdit) {
        setName(ruleToEdit.name);
        setScope(ruleToEdit.scope);
        setCategoryId(ruleToEdit.categoryId || (categories[0]?.id || ''));
        setTableId(ruleToEdit.tableId || (tables[0]?.id || ''));
        setDayType(ruleToEdit.dayType);
        setTimeType(ruleToEdit.timeType);
        setCustomStartTime(ruleToEdit.customStartTime || '18:00');
        setCustomEndTime(ruleToEdit.customEndTime || '23:00');
        setRatePerHour(ruleToEdit.ratePerHour);
        setEffectiveStartDate(ruleToEdit.effectiveStartDate || '');
        setEffectiveEndDate(ruleToEdit.effectiveEndDate || '');
        setPriority(ruleToEdit.priority || 10);
        setIsActive(ruleToEdit.isActive ?? true);
      } else {
        setName('');
        setScope('category');
        setCategoryId(categories[0]?.id || '');
        setTableId(tables[0]?.id || '');
        setDayType('weekend');
        setTimeType('peak');
        setCustomStartTime('18:00');
        setCustomEndTime('23:00');
        setRatePerHour(350);
        setEffectiveStartDate('');
        setEffectiveEndDate('');
        setPriority(10);
        setIsActive(true);
      }
    }
  }, [isOpen, ruleToEdit, categories, tables]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please provide a descriptive rule name.');
      return;
    }
    if (ratePerHour <= 0) {
      setError('Hourly rate must be greater than ₹0.');
      return;
    }
    if (scope === 'category' && !categoryId) {
      setError('Please select a target category.');
      return;
    }
    if (scope === 'table' && !tableId) {
      setError('Please select a target table.');
      return;
    }

    if (effectiveStartDate && effectiveEndDate && effectiveStartDate > effectiveEndDate) {
      setError('Effective start date cannot be after end date.');
      return;
    }

    const payload = {
      name: name.trim(),
      scope,
      categoryId: scope === 'category' ? categoryId : undefined,
      tableId: scope === 'table' ? tableId : undefined,
      dayType,
      timeType,
      customStartTime: timeType === 'custom' ? customStartTime : undefined,
      customEndTime: timeType === 'custom' ? customEndTime : undefined,
      ratePerHour,
      effectiveStartDate: effectiveStartDate || undefined,
      effectiveEndDate: effectiveEndDate || undefined,
      priority,
      isActive,
    };

    if (ruleToEdit) {
      updatePricingRule(ruleToEdit.id, payload);
    } else {
      addPricingRule(payload);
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
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                {ruleToEdit ? 'Edit Pricing Rule' : 'Create Advanced Pricing Rule'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Weekday/Weekend, Peak hours & Date-based rate overrides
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
          {error && (
            <div className="p-3 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
              Rule Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Weekend Prime Snooker / Weekday Happy Hours"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-felt-500"
            />
          </div>

          {/* Scope Selector */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Rule Scope
              </label>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value as RuleScope)}
                className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="category">Category-Wide</option>
                <option value="table">Specific Table</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Target {scope === 'category' ? 'Category' : 'Table'} <span className="text-red-500">*</span>
              </label>
              {scope === 'category' ? (
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  value={tableId}
                  onChange={(e) => setTableId(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  {tables.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Day & Time Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Applicable Days
              </label>
              <select
                value={dayType}
                onChange={(e) => setDayType(e.target.value as DayTypeRule)}
                className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="weekend">Weekends (Saturday & Sunday)</option>
                <option value="weekday">Weekdays (Monday to Friday)</option>
                <option value="all">All Days (Mon - Sun)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Time Window
              </label>
              <select
                value={timeType}
                onChange={(e) => setTimeType(e.target.value as TimeTypeRule)}
                className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="peak">Peak Hours (18:00 - 23:00)</option>
                <option value="offpeak">Off-Peak Hours (Daytime/Night)</option>
                <option value="all">All Hours (24 hrs)</option>
                <option value="custom">Custom Time Window</option>
              </select>
            </div>
          </div>

          {/* Custom Time inputs if selected */}
          {timeType === 'custom' && (
            <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  From Time
                </label>
                <input
                  type="time"
                  value={customStartTime}
                  onChange={(e) => setCustomStartTime(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  To Time
                </label>
                <input
                  type="time"
                  value={customEndTime}
                  onChange={(e) => setCustomEndTime(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                />
              </div>
            </div>
          )}

          {/* Rate input */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
              Hourly Rate under this rule (₹ / hr) <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold">
                ₹
              </span>
              <input
                type="number"
                required
                min="10"
                step="10"
                value={ratePerHour}
                onChange={(e) => setRatePerHour(Number(e.target.value))}
                className="w-full pl-8 pr-3.5 py-2 text-xs sm:text-sm font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-felt-500"
              />
            </div>
          </div>

          {/* Effective Dates (Optional) */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Effective From (Optional)
              </label>
              <input
                type="date"
                value={effectiveStartDate}
                onChange={(e) => setEffectiveStartDate(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Effective Until (Optional)
              </label>
              <input
                type="date"
                value={effectiveEndDate}
                onChange={(e) => setEffectiveEndDate(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Status Toggle */}
          <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
            <div>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Rule Active</p>
              <p className="text-[11px] text-slate-500">Enable or disable this rule anytime</p>
            </div>
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 text-felt-600 rounded border-slate-300 focus:ring-felt-500"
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
              {ruleToEdit ? 'Save Changes' : 'Create Pricing Rule'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

