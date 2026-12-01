import React, { useState, useEffect } from 'react';
import { useLounge } from '../../context/LoungeContext';
import { LoungeTable } from '../../types';
import { formatCurrency } from '../../utils/pricing';
import { X, Grid, Trash2, Power, HelpCircle } from 'lucide-react';

interface TableModalProps {
  isOpen: boolean;
  onClose: () => void;
  tableToEdit?: LoungeTable | null;
}

export const TableModal: React.FC<TableModalProps> = ({
  isOpen,
  onClose,
  tableToEdit,
}) => {
  const { categories, addTable, updateTable, deleteTable } = useLounge();
  const [name, setName] = useState<string>('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [hasRateOverride, setHasRateOverride] = useState<boolean>(false);
  const [hourlyRateOverride, setHourlyRateOverride] = useState<number>(300);
  const [isActive, setIsActive] = useState<boolean>(true);
  const [notes, setNotes] = useState<string>('');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      setError('');
      if (tableToEdit) {
        setName(tableToEdit.name);
        setCategoryId(tableToEdit.categoryId);
        setIsActive(tableToEdit.isActive);
        setNotes(tableToEdit.notes || '');
        if (tableToEdit.hourlyRateOverride != null && tableToEdit.hourlyRateOverride > 0) {
          setHasRateOverride(true);
          setHourlyRateOverride(tableToEdit.hourlyRateOverride);
        } else {
          setHasRateOverride(false);
          const cat = categories.find((c) => c.id === tableToEdit.categoryId);
          setHourlyRateOverride(cat ? cat.defaultHourlyRate : 250);
        }
      } else {
        setName('');
        setCategoryId(categories.length > 0 ? categories[0].id : '');
        setIsActive(true);
        setNotes('');
        setHasRateOverride(false);
        setHourlyRateOverride(categories.length > 0 ? categories[0].defaultHourlyRate : 250);
      }
    }
  }, [isOpen, tableToEdit, categories]);

  if (!isOpen) return null;

  const selectedCategory = categories.find((c) => c.id === categoryId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please provide a table name.');
      return;
    }
    if (!categoryId) {
      setError('Please select a category for this table.');
      return;
    }

    const overrideVal = hasRateOverride ? Number(hourlyRateOverride) : null;

    if (tableToEdit) {
      updateTable(tableToEdit.id, {
        name: name.trim(),
        categoryId,
        isActive,
        status: !isActive ? 'inactive' : tableToEdit.status === 'inactive' ? 'available' : tableToEdit.status,
        hourlyRateOverride: overrideVal,
        notes: notes.trim(),
      });
    } else {
      addTable({
        name: name.trim(),
        categoryId,
        isActive,
        hourlyRateOverride: overrideVal,
        notes: notes.trim(),
      });
    }
    onClose();
  };

  const handleDelete = () => {
    if (!tableToEdit) return;
    if (tableToEdit.status === 'occupied') {
      setError('Cannot delete table while it is occupied.');
      return;
    }
    if (window.confirm(`Are you sure you want to delete table "${tableToEdit.name}"?`)) {
      const res = deleteTable(tableToEdit.id);
      if (!res.success) {
        setError(res.message || 'Cannot delete table.');
      } else {
        onClose();
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-felt-600 text-white">
              <Grid className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                {tableToEdit ? 'Edit Table & Pricing Override' : 'Add New Lounge Table'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Configure table details, category, and individual hourly rates
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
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
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
              Table Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Snooker Table 01 / VIP Table 01"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-felt-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
              Table Category <span className="text-red-500">*</span>
            </label>
            <select
              required
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-felt-500"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name} — ({formatCurrency(cat.defaultHourlyRate)}/hr)
                </option>
              ))}
            </select>
          </div>

          {/* Pricing Override Section */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Individual Table Rate Override
                </label>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Category base rate: {selectedCategory ? formatCurrency(selectedCategory.defaultHourlyRate) : '₹0'}/hr
                </p>
              </div>
              <input
                type="checkbox"
                id="rate-override-toggle"
                checked={hasRateOverride}
                onChange={(e) => setHasRateOverride(e.target.checked)}
                className="w-4 h-4 text-felt-600 rounded border-slate-300 focus:ring-felt-500"
              />
            </div>

            {hasRateOverride && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-700/60">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Custom Hourly Rate for this table (₹ / hr)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">
                    ₹
                  </span>
                  <input
                    type="number"
                    min="10"
                    step="10"
                    value={hourlyRateOverride}
                    onChange={(e) => setHourlyRateOverride(Number(e.target.value))}
                    className="w-full pl-7 pr-3 py-1.5 text-xs sm:text-sm font-semibold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Table Active Status */}
          <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/40">
            <div>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Table Operational Status
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isActive ? 'Active and available for guest sessions' : 'Deactivated (Maintenance / Off-limits)'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsActive(!isActive)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                isActive
                  ? 'bg-felt-500/20 text-felt-700 dark:text-felt-300 border border-felt-500/30'
                  : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              <span>{isActive ? 'Active' : 'Inactive'}</span>
            </button>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
              Table Description / Hardware Notes
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Strachan 6811 cloth, Aramith Premier tournament balls"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-felt-500"
            />
          </div>

          {/* Action buttons */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            {tableToEdit ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={tableToEdit.status === 'occupied'}
                className="p-2 text-red-600 hover:text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl transition-colors flex items-center gap-1 text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                title={tableToEdit.status === 'occupied' ? 'Cannot delete occupied table' : 'Delete table'}
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete</span>
              </button>
            ) : <div />}

            <div className="flex items-center gap-2">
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
                {tableToEdit ? 'Save Changes' : 'Add Table'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

