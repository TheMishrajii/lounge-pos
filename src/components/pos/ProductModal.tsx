import React, { useState, useEffect } from 'react';
import { useLounge } from '../../context/LoungeContext';
import { Product, ProductVariant, ProductAddon } from '../../types';
import { X, Plus, Trash2, Utensils, AlertTriangle } from 'lucide-react';

interface ProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  productToEdit?: Product | null;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  isOpen,
  onClose,
  productToEdit,
}) => {
  const { productCategories, addProduct, updateProduct, deleteProduct } = useLounge();

  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [basePrice, setBasePrice] = useState<number>(100);
  const [stockQuantity, setStockQuantity] = useState<number>(25);
  const [lowStockThreshold, setLowStockThreshold] = useState<number>(5);
  const [isAvailable, setIsAvailable] = useState<boolean>(true);

  // Dynamic variants
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [newVariantName, setNewVariantName] = useState('');
  const [newVariantPrice, setNewVariantPrice] = useState<number>(100);

  // Dynamic addons
  const [addons, setAddons] = useState<ProductAddon[]>([]);
  const [newAddonName, setNewAddonName] = useState('');
  const [newAddonPrice, setNewAddonPrice] = useState<number>(20);

  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setError('');
      if (productToEdit) {
        setName(productToEdit.name);
        setCategoryId(productToEdit.categoryId);
        setBasePrice(productToEdit.basePrice);
        setStockQuantity(productToEdit.stockQuantity);
        setLowStockThreshold(productToEdit.lowStockThreshold);
        setIsAvailable(productToEdit.isAvailable);
        setVariants(productToEdit.variants || []);
        setAddons(productToEdit.addons || []);
      } else {
        setName('');
        setCategoryId(productCategories[0]?.id || '');
        setBasePrice(120);
        setStockQuantity(30);
        setLowStockThreshold(5);
        setIsAvailable(true);
        setVariants([]);
        setAddons([]);
      }
      setNewVariantName('');
      setNewVariantPrice(100);
      setNewAddonName('');
      setNewAddonPrice(20);
    }
  }, [isOpen, productToEdit, productCategories]);

  if (!isOpen) return null;

  const handleAddVariant = () => {
    if (!newVariantName.trim()) return;
    const item: ProductVariant = {
      id: `var-${Date.now()}`,
      name: newVariantName.trim(),
      price: Number(newVariantPrice) || basePrice,
    };
    setVariants((prev) => [...prev, item]);
    setNewVariantName('');
    setNewVariantPrice(basePrice);
  };

  const handleRemoveVariant = (id: string) => {
    setVariants((prev) => prev.filter((v) => v.id !== id));
  };

  const handleAddAddon = () => {
    if (!newAddonName.trim()) return;
    const item: ProductAddon = {
      id: `add-${Date.now()}`,
      name: newAddonName.trim(),
      price: Number(newAddonPrice) || 20,
    };
    setAddons((prev) => [...prev, item]);
    setNewAddonName('');
    setNewAddonPrice(20);
  };

  const handleRemoveAddon = (id: string) => {
    setAddons((prev) => prev.filter((a) => a.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please provide product name.');
      return;
    }
    if (!categoryId) {
      setError('Please select a category.');
      return;
    }

    const payload = {
      name: name.trim(),
      categoryId,
      basePrice: Number(basePrice) || 0,
      stockQuantity: Number(stockQuantity) || 0,
      lowStockThreshold: Number(lowStockThreshold) || 5,
      variants,
      addons,
      isAvailable,
    };

    if (productToEdit) {
      updateProduct(productToEdit.id, payload);
    } else {
      addProduct(payload);
    }

    onClose();
  };

  const handleDelete = () => {
    if (!productToEdit) return;
    if (window.confirm(`Delete product "${productToEdit.name}"?`)) {
      deleteProduct(productToEdit.id);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-felt-600 text-white">
              <Utensils className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                {productToEdit ? 'Edit F&B Item & Stock' : 'Add New F&B Item'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Menu catalog item with variants, add-ons, and inventory tracking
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

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
          {error && (
            <div className="p-3 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
              Item Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Crispy French Fries / Red Bull Can"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-felt-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Category <span className="text-red-500">*</span>
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {productCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Base Selling Price (₹) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">
                  ₹
                </span>
                <input
                  type="number"
                  min="0"
                  step="5"
                  value={basePrice}
                  onChange={(e) => setBasePrice(Number(e.target.value))}
                  className="w-full pl-7 pr-3 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* Stock & Low-Stock Alerts */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Stock Quantity (Units)
              </label>
              <input
                type="number"
                min="0"
                value={stockQuantity}
                onChange={(e) => setStockQuantity(Number(e.target.value))}
                className="w-full px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
              <p className="text-[10px] text-slate-400 mt-0.5">Deducts on each sale</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Low-Stock Threshold
              </label>
              <input
                type="number"
                min="1"
                value={lowStockThreshold}
                onChange={(e) => setLowStockThreshold(Number(e.target.value))}
                className="w-full px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
              <p className="text-[10px] text-slate-400 mt-0.5">Alerts when &le; this level</p>
            </div>
          </div>

          {/* Product Variants (e.g. Regular / Large) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                Product Variants ({variants.length})
              </label>
              <span className="text-[11px] text-slate-400">e.g. Small / Regular / Bucket</span>
            </div>

            {/* List */}
            {variants.map((v) => (
              <div
                key={v.id}
                className="flex items-center justify-between p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs"
              >
                <span className="font-medium text-slate-800 dark:text-slate-200">{v.name}</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-felt-600">₹{v.price}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveVariant(v.id)}
                    className="p-1 text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}

            {/* Add Variant line */}
            <div className="flex items-center gap-2 pt-1">
              <input
                type="text"
                placeholder="Variant name (e.g. Large)"
                value={newVariantName}
                onChange={(e) => setNewVariantName(e.target.value)}
                className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
              <div className="w-24 relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-bold">
                  ₹
                </span>
                <input
                  type="number"
                  placeholder="Price"
                  value={newVariantPrice}
                  onChange={(e) => setNewVariantPrice(Number(e.target.value))}
                  className="w-full pl-6 pr-2 py-1.5 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <button
                type="button"
                onClick={handleAddVariant}
                className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold hover:bg-slate-300"
              >
                + Add
              </button>
            </div>
          </div>

          {/* Optional Add-ons (e.g. Extra Cheese / Dip) */}
          <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                Optional Extras & Add-ons ({addons.length})
              </label>
              <span className="text-[11px] text-slate-400">e.g. Extra Cheese / Dip</span>
            </div>

            {addons.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs"
              >
                <span className="font-medium text-slate-800 dark:text-slate-200">{a.name}</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-felt-600">+₹{a.price}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveAddon(a.id)}
                    className="p-1 text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}

            <div className="flex items-center gap-2 pt-1">
              <input
                type="text"
                placeholder="Add-on name (e.g. Extra Cheese Dip)"
                value={newAddonName}
                onChange={(e) => setNewAddonName(e.target.value)}
                className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
              <div className="w-24 relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-bold">
                  ₹
                </span>
                <input
                  type="number"
                  placeholder="Price"
                  value={newAddonPrice}
                  onChange={(e) => setNewAddonPrice(Number(e.target.value))}
                  className="w-full pl-6 pr-2 py-1.5 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <button
                type="button"
                onClick={handleAddAddon}
                className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold hover:bg-slate-300"
              >
                + Add
              </button>
            </div>
          </div>

          {/* Available toggle */}
          <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
            <div>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Item Listed on Menu
              </p>
              <p className="text-[11px] text-slate-500">Uncheck to temporarily hide from counter & QR menu</p>
            </div>
            <input
              type="checkbox"
              checked={isAvailable}
              onChange={(e) => setIsAvailable(e.target.checked)}
              className="w-4 h-4 text-felt-600 rounded border-slate-300 focus:ring-felt-500"
            />
          </div>

          {/* Submit & Delete */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            {productToEdit ? (
              <button
                type="button"
                onClick={handleDelete}
                className="p-2 text-red-600 hover:text-red-700 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/40 flex items-center gap-1 text-xs font-semibold"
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
                {productToEdit ? 'Save Changes' : 'Add Item'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

