import React, { useState } from 'react';
import { useLounge } from '../../context/LoungeContext';
import { LoungeTable, TableCategory, PricingRule } from '../../types';
import { TableCard } from './TableCard';
import { TableModal } from './TableModal';
import { CategoryModal } from './CategoryModal';
import { PricingRuleModal } from '../pricing/PricingRuleModal';
import { formatCurrency } from '../../utils/pricing';
import {
  Plus,
  Layers,
  Filter,
  Grid,
  CheckCircle,
  AlertCircle,
  Power,
  Edit,
  DollarSign,
  Sparkles,
  Calendar,
  Clock,
  Trash2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface TableManagementViewProps {
  onStartSession: (tableId: string) => void;
  onEndSession: (tableId: string) => void;
}

export const TableManagementView: React.FC<TableManagementViewProps> = ({
  onStartSession,
  onEndSession,
}) => {
  const {
    tables,
    categories,
    pricingRules,
    togglePricingRule,
    deletePricingRule,
  } = useLounge();

  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('all');
  const [showPricingRules, setShowPricingRules] = useState<boolean>(true);

  // Modals
  const [isTableModalOpen, setIsTableModalOpen] = useState<boolean>(false);
  const [tableToEdit, setTableToEdit] = useState<LoungeTable | null>(null);

  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState<boolean>(false);
  const [categoryToEdit, setCategoryToEdit] = useState<TableCategory | null>(null);

  const [isRuleModalOpen, setIsRuleModalOpen] = useState<boolean>(false);
  const [ruleToEdit, setRuleToEdit] = useState<PricingRule | null>(null);

  // Filters
  const filteredTables = tables.filter((t) => {
    if (selectedCategoryFilter !== 'all' && t.categoryId !== selectedCategoryFilter) {
      return false;
    }
    if (selectedStatusFilter === 'available') {
      return t.isActive && t.status === 'available';
    }
    if (selectedStatusFilter === 'occupied') {
      return t.status === 'occupied';
    }
    if (selectedStatusFilter === 'inactive') {
      return !t.isActive || t.status === 'inactive';
    }
    return true;
  });

  const handleOpenAddTable = () => {
    setTableToEdit(null);
    setIsTableModalOpen(true);
  };

  const handleOpenEditTable = (table: LoungeTable) => {
    setTableToEdit(table);
    setIsTableModalOpen(true);
  };

  const handleOpenAddCategory = () => {
    setCategoryToEdit(null);
    setIsCategoryModalOpen(true);
  };

  const handleOpenEditCategory = (cat: TableCategory) => {
    setCategoryToEdit(cat);
    setIsCategoryModalOpen(true);
  };

  const handleOpenAddRule = () => {
    setRuleToEdit(null);
    setIsRuleModalOpen(true);
  };

  const handleOpenEditRule = (rule: PricingRule) => {
    setRuleToEdit(rule);
    setIsRuleModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Table & Pricing Management
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Configure lounge tables, categories, and advanced dynamic pricing rules
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={handleOpenAddRule}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/30 text-xs sm:text-sm font-bold transition-colors"
          >
            <Sparkles className="w-4 h-4 text-amber-600" />
            <span>+ Pricing Rule</span>
          </button>

          <button
            onClick={handleOpenAddCategory}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold transition-colors"
          >
            <Layers className="w-4 h-4 text-felt-600" />
            <span>Categories</span>
          </button>

          <button
            onClick={handleOpenAddTable}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-felt-600 hover:bg-felt-700 text-white text-xs sm:text-sm font-bold shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Table</span>
          </button>
        </div>
      </div>

      {/* Advanced Pricing Rules Module */}
      <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
              Advanced Dynamic Pricing Engine ({pricingRules.filter((r) => r.isActive).length} Active Rules)
            </h3>
          </div>
          <button
            onClick={() => setShowPricingRules(!showPricingRules)}
            className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white flex items-center gap-1"
          >
            <span>{showPricingRules ? 'Collapse' : 'Expand'}</span>
            {showPricingRules ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {showPricingRules && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
            {pricingRules.map((rule) => {
              const targetScope =
                rule.scope === 'category'
                  ? categories.find((c) => c.id === rule.categoryId)?.name || 'Category'
                  : tables.find((t) => t.id === rule.tableId)?.name || 'Table';

              return (
                <div
                  key={rule.id}
                  className={`p-3.5 rounded-2xl border transition-all flex flex-col justify-between ${
                    rule.isActive
                      ? 'border-amber-500/40 bg-amber-500/5 dark:bg-amber-950/20 shadow-sm'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 opacity-60'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-1">
                      <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white line-clamp-1">
                        {rule.name}
                      </span>
                      <input
                        type="checkbox"
                        checked={rule.isActive}
                        onChange={() => togglePricingRule(rule.id)}
                        className="rounded text-felt-600 focus:ring-felt-500"
                        title={rule.isActive ? 'Active rule' : 'Inactive rule'}
                      />
                    </div>

                    <p className="text-[11px] text-slate-500 mt-1">
                      Applies to: <strong className="text-slate-800 dark:text-slate-200">{targetScope}</strong>
                    </p>

                    <div className="flex items-center gap-2 mt-2 text-[10px] text-slate-500">
                      <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 uppercase font-semibold">
                        {rule.dayType}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 uppercase font-semibold">
                        {rule.timeType}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <span className="font-mono font-extrabold text-sm text-amber-600 dark:text-amber-400">
                      {formatCurrency(rule.ratePerHour)}/hr
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleOpenEditRule(rule)}
                        className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-white"
                        title="Edit Rule"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deletePricingRule(rule.id)}
                        className="p-1 rounded text-red-400 hover:text-red-600"
                        title="Delete Rule"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Category Pricing Bar (Interactive Chips) */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-felt-500" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Category Baseline Hourly Rates
            </h3>
          </div>
          <span className="text-[11px] text-slate-400">Click a category to edit default rate</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {categories.map((cat) => {
            const tableCount = tables.filter((t) => t.categoryId === cat.id).length;
            return (
              <div
                key={cat.id}
                onClick={() => handleOpenEditCategory(cat)}
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:border-felt-500 dark:hover:border-felt-600 transition-all cursor-pointer group flex items-center justify-between"
              >
                <div className="min-w-0 pr-2">
                  <p className="font-bold text-xs sm:text-sm text-slate-800 dark:text-slate-200 truncate group-hover:text-felt-600 dark:group-hover:text-felt-400">
                    {cat.name}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {tableCount} table{tableCount === 1 ? '' : 's'} assigned
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <span className="font-mono font-bold text-xs sm:text-sm text-felt-600 dark:text-felt-400">
                    {formatCurrency(cat.defaultHourlyRate)}/hr
                  </span>
                  <p className="text-[10px] text-slate-400">
                    ~{formatCurrency(Math.round(cat.defaultHourlyRate / 60))}/m
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filter and View Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          <span className="text-xs font-semibold text-slate-400 pl-2 shrink-0 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Filter:
          </span>

          {/* Category Filter Chips */}
          <button
            onClick={() => setSelectedCategoryFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
              selectedCategoryFilter === 'all'
                ? 'bg-felt-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            All Categories ({tables.length})
          </button>

          {categories.map((c) => {
            const count = tables.filter((t) => t.categoryId === c.id).length;
            const isSelected = selectedCategoryFilter === c.id;
            return (
              <button
                key={c.id}
                onClick={() => setSelectedCategoryFilter(c.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  isSelected
                    ? 'bg-felt-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                {c.name} ({count})
              </button>
            );
          })}
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-1 shrink-0">
          {(['all', 'available', 'occupied', 'inactive'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setSelectedStatusFilter(st)}
              className={`px-2.5 py-1 text-xs rounded-lg capitalize font-medium transition-colors ${
                selectedStatusFilter === st
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Tables Grid */}
      {filteredTables.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
            No tables match the selected filters.
          </p>
          <button
            onClick={() => {
              setSelectedCategoryFilter('all');
              setSelectedStatusFilter('all');
            }}
            className="mt-3 text-xs text-felt-600 dark:text-felt-400 font-bold hover:underline"
          >
            Clear all filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
          {filteredTables.map((table) => {
            const cat = categories.find((c) => c.id === table.categoryId);
            return (
              <TableCard
                key={table.id}
                table={table}
                category={cat}
                onStartSession={onStartSession}
                onEndSession={onEndSession}
                onEditTable={handleOpenEditTable}
              />
            );
          })}
        </div>
      )}

      {/* Modals */}
      <TableModal
        isOpen={isTableModalOpen}
        onClose={() => setIsTableModalOpen(false)}
        tableToEdit={tableToEdit}
      />

      <CategoryModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        categoryToEdit={categoryToEdit}
      />

      <PricingRuleModal
        isOpen={isRuleModalOpen}
        onClose={() => setIsRuleModalOpen(false)}
        ruleToEdit={ruleToEdit}
      />
    </div>
  );
};
