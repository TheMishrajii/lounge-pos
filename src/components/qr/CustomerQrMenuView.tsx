import React, { useState } from 'react';
import { useLounge } from '../../context/LoungeContext';
import { Product, ProductVariant, ProductAddon, OrderItem } from '../../types';
import { formatCurrency } from '../../utils/pricing';
import {
  QrCode,
  Smartphone,
  UtensilsCrossed,
  ShoppingBag,
  Send,
  CheckCircle2,
  Info,
  Layers,
  Sparkles,
  ExternalLink,
  Printer,
} from 'lucide-react';

export const CustomerQrMenuView: React.FC = () => {
  const { tables, products, productCategories, createPosOrder, settings } = useLounge();

  // Selected table for customer simulation
  const [activeTableId, setActiveTableId] = useState<string>(tables[0]?.id || '');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [customerCart, setCustomerCart] = useState<OrderItem[]>([]);
  const [customerName, setCustomerName] = useState<string>('Guest Player');
  const [customerNotes, setCustomerNotes] = useState<string>('');
  const [orderSubmittedSuccess, setOrderSubmittedSuccess] = useState<string | null>(null);

  // Customizer modal
  const [customizingProduct, setCustomizingProduct] = useState<Product | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [selectedAddons, setSelectedAddons] = useState<ProductAddon[]>([]);

  const activeTable = tables.find((t) => t.id === activeTableId);

  const filteredProducts = products.filter((p) => {
    if (!p.isAvailable) return false;
    if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
    return true;
  });

  const handleProductClick = (product: Product) => {
    if ((product.variants && product.variants.length > 0) || (product.addons && product.addons.length > 0)) {
      setCustomizingProduct(product);
      setSelectedVariant(product.variants && product.variants.length > 0 ? product.variants[0] : null);
      setSelectedAddons([]);
    } else {
      addToCustomerCart(product, undefined, []);
    }
  };

  const addToCustomerCart = (
    product: Product,
    variant?: ProductVariant,
    addons: ProductAddon[] = []
  ) => {
    const unitPrice = (variant ? variant.price : product.basePrice) + addons.reduce((sum, a) => sum + a.price, 0);
    const addonsHash = addons.map((a) => a.id).sort().join('-');
    const cartItemId = `${product.id}_${variant?.id || 'def'}_${addonsHash}`;

    setCustomerCart((prev) => {
      const existing = prev.find((i) => i.id === cartItemId);
      if (existing) {
        return prev.map((i) =>
          i.id === cartItemId
            ? { ...i, quantity: i.quantity + 1, totalPrice: (i.quantity + 1) * unitPrice }
            : i
        );
      } else {
        return [
          ...prev,
          {
            id: cartItemId,
            productId: product.id,
            productName: product.name,
            variantId: variant?.id,
            variantName: variant?.name,
            selectedAddons: addons.map((a) => ({ id: a.id, name: a.name, price: a.price })),
            quantity: 1,
            unitPrice,
            totalPrice: unitPrice,
          },
        ];
      }
    });
  };

  const handleUpdateQty = (cartItemId: string, delta: number) => {
    setCustomerCart((prev) =>
      prev
        .map((item) => {
          if (item.id === cartItemId) {
            const next = item.quantity + delta;
            if (next <= 0) return null;
            return { ...item, quantity: next, totalPrice: next * item.unitPrice };
          }
          return item;
        })
        .filter(Boolean) as OrderItem[]
    );
  };

  const cartTotal = customerCart.reduce((sum, i) => sum + i.totalPrice, 0);

  const handleSubmitOrder = () => {
    if (customerCart.length === 0 || !activeTable) return;

    const res = createPosOrder({
      tableId: activeTable.id,
      tableName: activeTable.name,
      customerName: customerName.trim() || `Player at ${activeTable.name}`,
      items: customerCart,
      paymentMethod: 'UPI',
      isSettledImmediately: false,
      source: 'qr_ordering',
      notes: customerNotes.trim(),
    });

    if (res.success && res.order) {
      setOrderSubmittedSuccess(res.order.orderNumber);
      setCustomerCart([]);
      setCustomerNotes('');
      setTimeout(() => setOrderSubmittedSuccess(null), 6000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Architecture & Offline State Notification */}
      <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/30 text-blue-900 dark:text-blue-200 text-xs sm:text-sm flex items-start gap-3">
        <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
        <div>
          <h4 className="font-bold">Customer QR Ordering Architecture Status:</h4>
          <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-300">
            This module provides full customer-facing digital menus and order submission tied to table identifiers without customer login.
            Because this application operates offline using browser LocalStorage, orders submitted in this simulator immediately trigger staff alerts in the <strong>F&B POS &rarr; QR Orders</strong> queue.
            Multi-device cross-network live sync from customers' own smartphones requires a public WebSocket/cloud backend (e.g., Supabase / Node.js) in Phase 3.
          </p>
        </div>
      </div>

      {/* Header & Table Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-felt-600" />
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              Customer Table QR Menu & Ordering
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Preview what your guest sees when scanning the QR code on their table
          </p>
        </div>

        {/* Table Selector */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500">Active Table:</span>
          <select
            value={activeTableId}
            onChange={(e) => setActiveTableId(e.target.value)}
            className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
          >
            {tables.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Success Notification */}
      {orderSubmittedSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm animate-pulse">
          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          <span>
            Order #{orderSubmittedSuccess} successfully sent to lounge desk for {activeTable?.name}! Lounge staff has been notified.
          </span>
        </div>
      )}

      {/* Customer Mobile Viewport Frame */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Table QR Badge Card (4 cols) */}
        <div className="lg:col-span-4 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-md text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-felt-500/10 text-felt-600 flex items-center justify-center">
            <QrCode className="w-10 h-10" />
          </div>

          <div>
            <h3 className="font-extrabold text-base sm:text-lg text-slate-900 dark:text-white">
              {activeTable?.name}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Unique Table Identifier: <code className="font-mono text-felt-600">TABLE_QR_{activeTable?.id.toUpperCase()}</code>
            </p>
          </div>

          {/* Simulated QR Code Graphic */}
          <div className="w-48 h-48 mx-auto p-3 bg-white rounded-2xl border-2 border-slate-900 dark:border-felt-500 shadow-inner flex flex-col items-center justify-center">
            <div className="w-full h-full bg-slate-950 rounded-xl flex items-center justify-center text-white text-center p-3">
              <div>
                <p className="text-[11px] font-bold text-felt-400">SCAN TO ORDER</p>
                <p className="text-xs font-black text-white mt-1">{activeTable?.name}</p>
                <p className="text-[9px] text-slate-400 mt-2 font-mono">No App Required</p>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
            Place this QR standee on {activeTable?.name}. Players can scan to view the food and beverage menu and order without waiting for staff.
          </p>

          <button
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 text-xs font-semibold text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Standee Card</span>
          </button>
        </div>

        {/* Customer Ordering Simulator (8 cols) */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-md p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-felt-600">
                Table Menu
              </span>
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Ordering for {activeTable?.name}
              </h3>
            </div>
            <span className="text-xs text-slate-400">No login needed</span>
          </div>

          {/* Categories */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                selectedCategory === 'all'
                  ? 'bg-felt-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              All Items
            </button>
            {productCategories.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedCategory(c.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  selectedCategory === c.id
                    ? 'bg-felt-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>

          {/* Menu Items */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-72 overflow-y-auto pr-1">
            {filteredProducts.map((p) => (
              <div
                key={p.id}
                onClick={() => handleProductClick(p)}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-felt-500 bg-slate-50/50 dark:bg-slate-800/40 transition-all cursor-pointer flex items-center justify-between group"
              >
                <div className="min-w-0 pr-2">
                  <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white group-hover:text-felt-600 transition-colors">
                    {p.name}
                  </h4>
                  <p className="font-mono font-bold text-xs text-felt-600 mt-1">
                    {formatCurrency(p.basePrice)}
                  </p>
                </div>

                <button
                  type="button"
                  className="px-3 py-1 rounded-lg bg-felt-600 text-white text-xs font-bold shadow-sm"
                >
                  + Add
                </button>
              </div>
            ))}
          </div>

          {/* Customer Cart Summary */}
          {customerCart.length > 0 && (
            <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Your Table Order Cart ({customerCart.length} items)
                </h4>
                <span className="font-mono font-bold text-sm text-felt-600">
                  {formatCurrency(cartTotal)}
                </span>
              </div>

              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {customerCart.map((item) => (
                  <div key={item.id} className="flex items-center justify-between text-xs">
                    <span className="truncate max-w-[200px]">
                      {item.quantity}x {item.productName}
                      {item.variantName && ` (${item.variantName})`}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono">{formatCurrency(item.totalPrice)}</span>
                      <div className="flex items-center border rounded bg-white dark:bg-slate-700">
                        <button
                          onClick={() => handleUpdateQty(item.id, -1)}
                          className="px-1.5 py-0.5 text-xs text-slate-500"
                        >
                          -
                        </button>
                        <span className="px-1.5 font-bold text-xs">{item.quantity}</span>
                        <button
                          onClick={() => handleUpdateQty(item.id, 1)}
                          className="px-1.5 py-0.5 text-xs text-slate-500"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Player details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                <input
                  type="text"
                  placeholder="Player Name (Optional)"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                />
                <input
                  type="text"
                  placeholder="Special instructions (e.g. extra spicy / no sugar)"
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                />
              </div>

              {/* Submit button */}
              <button
                onClick={handleSubmitOrder}
                className="w-full py-2.5 rounded-xl bg-felt-600 hover:bg-felt-700 text-white font-bold text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 transition-all"
              >
                <Send className="w-4 h-4" />
                <span>Submit Order to Counter ({formatCurrency(cartTotal)})</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Customer Portions Customizer Modal */}
      {customizingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                Customize {customizingProduct.name}
              </h3>
              <button onClick={() => setCustomizingProduct(null)}>✕</button>
            </div>

            {/* Variants */}
            {customizingProduct.variants?.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500">Portion / Size</label>
                {customizingProduct.variants.map((v) => (
                  <label
                    key={v.id}
                    className={`flex items-center justify-between p-2 rounded-lg border text-xs cursor-pointer ${
                      selectedVariant?.id === v.id ? 'border-felt-500 bg-felt-500/10 font-bold' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        checked={selectedVariant?.id === v.id}
                        onChange={() => setSelectedVariant(v)}
                      />
                      <span>{v.name}</span>
                    </div>
                    <span className="font-mono">{formatCurrency(v.price)}</span>
                  </label>
                ))}
              </div>
            )}

            {/* Addons */}
            {customizingProduct.addons?.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500">Optional Add-ons</label>
                {customizingProduct.addons.map((a) => {
                  const isChecked = selectedAddons.some((it) => it.id === a.id);
                  return (
                    <label
                      key={a.id}
                      className={`flex items-center justify-between p-2 rounded-lg border text-xs cursor-pointer ${
                        isChecked ? 'border-felt-500 bg-felt-500/10 font-bold' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) setSelectedAddons((p) => [...p, a]);
                            else setSelectedAddons((p) => p.filter((it) => it.id !== a.id));
                          }}
                        />
                        <span>{a.name}</span>
                      </div>
                      <span className="font-mono">+{formatCurrency(a.price)}</span>
                    </label>
                  );
                })}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t">
              <button
                onClick={() => setCustomizingProduct(null)}
                className="px-3 py-1.5 text-xs text-slate-500"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  addToCustomerCart(customizingProduct, selectedVariant || undefined, selectedAddons);
                  setCustomizingProduct(null);
                }}
                className="px-4 py-1.5 text-xs font-bold bg-felt-600 text-white rounded-lg"
              >
                Add to Cart
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

