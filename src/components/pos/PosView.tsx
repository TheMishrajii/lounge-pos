import React, { useState } from 'react';
import { useLounge } from '../../context/LoungeContext';
import {
  Product,
  ProductVariant,
  ProductAddon,
  OrderItem,
  PosOrder,
  PaymentMethod,
} from '../../types';
import { ProductModal } from './ProductModal';
import { formatCurrency, formatDateTime } from '../../utils/pricing';
import {
  UtensilsCrossed,
  Search,
  Plus,
  Minus,
  Trash2,
  CheckCircle,
  AlertTriangle,
  QrCode,
  Banknote,
  Receipt,
  Layers,
  Package,
  Clock,
  Sparkles,
  ShoppingBag,
  Send,
  Eye,
} from 'lucide-react';

export const PosView: React.FC = () => {
  const {
    products,
    productCategories,
    tables,
    posOrders,
    createPosOrder,
    settlePosOrder,
    approveQrOrder,
    cancelPosOrder,
    updateStock,
    settings,
  } = useLounge();

  // Active Sub-Tab
  const [activeTab, setActiveTab] = useState<'pos' | 'inventory' | 'qr_queue'>('pos');

  // POS State
  const [selectedTableId, setSelectedTableId] = useState<string>(''); // empty = Walk-in counter
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [posCustomerName, setPosCustomerName] = useState('');
  const [posNotes, setPosNotes] = useState('');

  // Variant/Addon Selector Modal
  const [customizingProduct, setCustomizingProduct] = useState<Product | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [selectedAddons, setSelectedAddons] = useState<ProductAddon[]>([]);

  // Product Edit Modal
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [productToEdit, setProductToEdit] = useState<Product | null>(null);

  // Status message
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);

  // Filtered products for POS
  const filteredProducts = products.filter((p) => {
    if (!p.isAvailable && activeTab === 'pos') return false;
    if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return p.name.toLowerCase().includes(q);
    }
    return true;
  });

  const lowStockProducts = products.filter((p) => p.stockQuantity <= p.lowStockThreshold);
  const pendingQrOrders = posOrders.filter((o) => o.status === 'pending_approval');

  // Add Item to Cart Flow
  const handleItemClick = (product: Product) => {
    if (product.stockQuantity <= 0 && !settings.allowNegativeStock) {
      setFeedback({ text: `"${product.name}" is completely out of stock!`, isError: true });
      setTimeout(() => setFeedback(null), 3000);
      return;
    }

    if ((product.variants && product.variants.length > 0) || (product.addons && product.addons.length > 0)) {
      setCustomizingProduct(product);
      setSelectedVariant(product.variants && product.variants.length > 0 ? product.variants[0] : null);
      setSelectedAddons([]);
    } else {
      // Add directly
      addItemToCart(product, undefined, []);
    }
  };

  const handleConfirmCustomization = () => {
    if (!customizingProduct) return;
    addItemToCart(customizingProduct, selectedVariant || undefined, selectedAddons);
    setCustomizingProduct(null);
  };

  const addItemToCart = (
    product: Product,
    variant?: ProductVariant,
    addons: ProductAddon[] = []
  ) => {
    const unitPrice = (variant ? variant.price : product.basePrice) + addons.reduce((sum, a) => sum + a.price, 0);
    const addonsHash = addons.map((a) => a.id).sort().join('-');
    const cartItemId = `${product.id}_${variant?.id || 'def'}_${addonsHash}`;

    setCart((prevCart) => {
      const existing = prevCart.find((item) => item.id === cartItemId);
      if (existing) {
        return prevCart.map((item) =>
          item.id === cartItemId
            ? { ...item, quantity: item.quantity + 1, totalPrice: (item.quantity + 1) * unitPrice }
            : item
        );
      } else {
        return [
          ...prevCart,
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

  const handleUpdateQuantity = (cartItemId: string, delta: number) => {
    setCart((prevCart) =>
      prevCart
        .map((item) => {
          if (item.id === cartItemId) {
            const nextQty = item.quantity + delta;
            if (nextQty <= 0) return null;
            return {
              ...item,
              quantity: nextQty,
              totalPrice: nextQty * item.unitPrice,
            };
          }
          return item;
        })
        .filter(Boolean) as OrderItem[]
    );
  };

  // Cart Calculations
  const cartSubtotal = cart.reduce((sum, item) => sum + item.totalPrice, 0);
  const taxPercent = settings.defaultTaxPercent || 5;
  const cartTax = Math.round(cartSubtotal * (taxPercent / 100));
  const cartGrandTotal = cartSubtotal + cartTax;

  // Checkout Flow
  const handleCheckout = (paymentMethod: PaymentMethod | 'BILLED_TO_TABLE') => {
    if (cart.length === 0) {
      setFeedback({ text: 'Order cart is empty.', isError: true });
      return;
    }

    const assignedTable = tables.find((t) => t.id === selectedTableId);

    const res = createPosOrder({
      tableId: selectedTableId || null,
      tableName: assignedTable ? assignedTable.name : 'Counter Walk-in',
      customerName: posCustomerName.trim() || (assignedTable ? `Guest at ${assignedTable.name}` : 'Walk-in Guest'),
      items: cart,
      paymentMethod,
      isSettledImmediately: true,
      source: 'pos_counter',
      notes: posNotes.trim(),
    });

    if (!res.success) {
      setFeedback({ text: res.message || 'Order failed.', isError: true });
    } else {
      setFeedback({
        text: `Order #${res.order?.orderNumber} placed & stock updated! Collected: ${formatCurrency(cartGrandTotal)} via ${paymentMethod}.`,
      });
      setCart([]);
      setPosNotes('');
      setPosCustomerName('');
    }

    setTimeout(() => setFeedback(null), 5000);
  };

  return (
    <div className="space-y-6">
      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-3.5 rounded-2xl border text-xs sm:text-sm font-semibold flex items-center justify-between shadow-sm animate-pulse ${
            feedback.isError
              ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
              : 'bg-felt-500/10 border-felt-500/30 text-felt-700 dark:text-felt-300'
          }`}
        >
          <span>{feedback.text}</span>
          <button onClick={() => setFeedback(null)} className="p-1">
            ✕
          </button>
        </div>
      )}

      {/* Header and Sub-tab Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Food & Beverage Point of Sale
            </h2>
            {pendingQrOrders.length > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500 text-slate-950 animate-pulse">
                {pendingQrOrders.length} QR Orders
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Table-side café billing, instant stock deduction, and real-time inventory management
          </p>
        </div>

        {/* Sub-Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm self-start sm:self-auto">
          <button
            onClick={() => setActiveTab('pos')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'pos'
                ? 'bg-felt-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>POS Counter</span>
          </button>

          <button
            onClick={() => setActiveTab('inventory')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'inventory'
                ? 'bg-felt-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>Stock & Menu ({products.length})</span>
            {lowStockProducts.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-red-500 text-white">
                {lowStockProducts.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('qr_queue')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'qr_queue'
                ? 'bg-felt-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <QrCode className="w-4 h-4" />
            <span>QR Orders ({pendingQrOrders.length})</span>
          </button>
        </div>
      </div>

      {/* SUB-TAB 1: POS COUNTER */}
      {activeTab === 'pos' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Products Catalog (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            {/* Search and Category Filters */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search snacks, beverages, coffee, cans..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-felt-500"
                />
              </div>

              {/* Category Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <button
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                    selectedCategory === 'all'
                      ? 'bg-felt-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                  }`}
                >
                  All Items ({products.length})
                </button>
                {productCategories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                      selectedCategory === cat.id
                        ? 'bg-felt-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Products Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {filteredProducts.map((p) => {
                const isOutOfStock = p.stockQuantity <= 0;
                const isLowStock = p.stockQuantity > 0 && p.stockQuantity <= p.lowStockThreshold;

                return (
                  <div
                    key={p.id}
                    onClick={() => handleItemClick(p)}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between group ${
                      isOutOfStock && !settings.allowNegativeStock
                        ? 'border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-slate-900/40 opacity-60'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-felt-500 hover:shadow-md'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-1 mb-1.5">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isOutOfStock
                              ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                              : isLowStock
                              ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                              : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {isOutOfStock ? 'Out of Stock' : `${p.stockQuantity} left`}
                        </span>

                        {(p.variants.length > 0 || p.addons.length > 0) && (
                          <span className="text-[10px] font-semibold text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                            Options
                          </span>
                        )}
                      </div>

                      <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white line-clamp-2 group-hover:text-felt-600 transition-colors">
                        {p.name}
                      </h4>
                    </div>

                    <div className="mt-3 flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                      <span className="font-mono font-bold text-xs sm:text-sm text-felt-600 dark:text-felt-400">
                        {formatCurrency(p.basePrice)}
                      </span>
                      <button
                        type="button"
                        className="w-6 h-6 rounded-lg bg-felt-600 group-hover:bg-felt-700 text-white flex items-center justify-center text-xs font-bold shadow-sm"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* POS Cart Sidebar (5 cols) */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden flex flex-col justify-between max-h-[85vh]">
            {/* Cart Header & Table Selector */}
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-felt-600" />
                  <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                    Order Bill & Settlement
                  </h3>
                </div>
                {cart.length > 0 && (
                  <button
                    onClick={() => setCart([])}
                    className="text-xs text-red-500 hover:text-red-700 font-semibold"
                  >
                    Clear Cart
                  </button>
                )}
              </div>

              {/* Table assignment */}
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Deliver / Charge To Table
                </label>
                <select
                  value={selectedTableId}
                  onChange={(e) => setSelectedTableId(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="">Counter Order (Walk-in / Cash & Carry)</option>
                  {tables.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.status.toUpperCase()})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Cart Items List */}
            <div className="p-5 flex-1 overflow-y-auto space-y-3">
              {cart.length === 0 ? (
                <div className="text-center py-12 px-4 text-slate-400">
                  <UtensilsCrossed className="w-10 h-10 mx-auto mb-2 opacity-40" />
                  <p className="text-xs font-semibold">Your order cart is empty</p>
                  <p className="text-[11px] mt-0.5">Click any menu item to add it to this order</p>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                        {item.productName}
                      </p>
                      {item.variantName && (
                        <p className="text-[10px] text-felt-600 font-medium">{item.variantName}</p>
                      )}
                      {item.selectedAddons.length > 0 && (
                        <p className="text-[10px] text-slate-400 truncate">
                          + {item.selectedAddons.map((a) => a.name).join(', ')}
                        </p>
                      )}
                      <p className="font-mono font-semibold text-xs text-slate-700 dark:text-slate-300 mt-0.5">
                        {formatCurrency(item.unitPrice)} each
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800">
                        <button
                          onClick={() => handleUpdateQuantity(item.id, -1)}
                          className="px-2 py-1 text-slate-500 hover:text-slate-900 text-xs font-bold"
                        >
                          -
                        </button>
                        <span className="px-2 text-xs font-bold text-slate-900 dark:text-white">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => handleUpdateQuantity(item.id, 1)}
                          className="px-2 py-1 text-slate-500 hover:text-slate-900 text-xs font-bold"
                        >
                          +
                        </button>
                      </div>

                      <span className="font-mono font-bold text-xs sm:text-sm text-slate-900 dark:text-white w-14 text-right">
                        {formatCurrency(item.totalPrice)}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Cart Footer Calculations & Payment */}
            <div className="p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-3">
              <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-white">
                    {formatCurrency(cartSubtotal)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>GST / VAT ({taxPercent}%):</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-white">
                    {formatCurrency(cartTax)}
                  </span>
                </div>
                <div className="flex justify-between text-sm sm:text-base font-extrabold text-slate-900 dark:text-white pt-2 border-t border-slate-200 dark:border-slate-700">
                  <span>Grand Total:</span>
                  <span className="font-mono text-felt-600 dark:text-felt-400">
                    {formatCurrency(cartGrandTotal)}
                  </span>
                </div>
              </div>

              {/* Settlement Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  disabled={cart.length === 0}
                  onClick={() => handleCheckout('UPI')}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-felt-600 hover:bg-felt-700 disabled:opacity-50 text-white font-bold text-xs shadow-md transition-all"
                >
                  <QrCode className="w-4 h-4" />
                  <span>Pay UPI</span>
                </button>

                <button
                  type="button"
                  disabled={cart.length === 0}
                  onClick={() => handleCheckout('CASH')}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs shadow-md transition-all"
                >
                  <Banknote className="w-4 h-4" />
                  <span>Pay Cash</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: INVENTORY & MENU MANAGEMENT */}
      {activeTab === 'inventory' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                F&B Menu Items & Inventory Levels
              </h3>
              <p className="text-xs text-slate-500">
                Track available quantities, set low-stock triggers, and add menu variants
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setProductToEdit(null);
                  setIsProductModalOpen(true);
                }}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-felt-600 hover:bg-felt-700 text-white font-bold text-xs sm:text-sm shadow-sm transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product</span>
              </button>
            </div>
          </div>

          {/* Low Stock Banner if any */}
          {lowStockProducts.length > 0 && (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs sm:text-sm flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
              <div>
                <strong>Low Stock Notice:</strong> {lowStockProducts.length} menu items are at or below their restock threshold: {lowStockProducts.map((p) => `${p.name} (${p.stockQuantity} left)`).join(', ')}.
              </div>
            </div>
          )}

          {/* Inventory Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
                    <th className="py-3.5 px-4">Item Name</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Base Price</th>
                    <th className="py-3.5 px-4">Variants & Addons</th>
                    <th className="py-3.5 px-4">Stock Level</th>
                    <th className="py-3.5 px-4">Quick Adjust</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {products.map((p) => {
                    const cat = productCategories.find((c) => c.id === p.categoryId);
                    const isLow = p.stockQuantity <= p.lowStockThreshold;

                    return (
                      <tr key={p.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                        <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                          {p.name}
                        </td>

                        <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                          {cat?.name || 'Snacks'}
                        </td>

                        <td className="py-3.5 px-4 font-mono font-bold text-felt-600">
                          {formatCurrency(p.basePrice)}
                        </td>

                        <td className="py-3.5 px-4 text-xs text-slate-500">
                          {p.variants.length > 0 && `${p.variants.length} variants `}
                          {p.addons.length > 0 && `· ${p.addons.length} add-ons`}
                          {p.variants.length === 0 && p.addons.length === 0 && 'Standard'}
                        </td>

                        <td className="py-3.5 px-4">
                          <span
                            className={`font-mono font-bold px-2 py-0.5 rounded-full text-xs ${
                              p.stockQuantity <= 0
                                ? 'bg-red-500/10 text-red-600'
                                : isLow
                                ? 'bg-amber-500/10 text-amber-600'
                                : 'bg-emerald-500/10 text-emerald-600'
                            }`}
                          >
                            {p.stockQuantity} in stock
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => updateStock(p.id, -1)}
                              className="w-6 h-6 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-200"
                              title="Decrease stock by 1"
                            >
                              -
                            </button>
                            <button
                              onClick={() => updateStock(p.id, 5)}
                              className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-200"
                              title="Add 5 units of stock"
                            >
                              +5
                            </button>
                            <button
                              onClick={() => updateStock(p.id, 20)}
                              className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-200"
                              title="Restock 20 units"
                            >
                              +20
                            </button>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => {
                              setProductToEdit(p);
                              setIsProductModalOpen(true);
                            }}
                            className="px-3 py-1 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            Edit Item
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: INCOMING QR ORDERS QUEUE */}
      {activeTab === 'qr_queue' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                Incoming Customer QR Table Orders
              </h3>
              <p className="text-xs text-slate-500">
                Review and approve orders submitted directly by customers at their tables
              </p>
            </div>
            <div className="text-xs text-slate-500">
              Auto-approve orders: <strong className="text-slate-900 dark:text-white">{settings.autoApproveQrOrders ? 'Enabled' : 'Disabled'}</strong>
            </div>
          </div>

          {posOrders.filter((o) => o.source === 'qr_ordering').length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-slate-500 text-xs sm:text-sm">
              No QR orders received yet. Use the "Customer QR Menu" tab in the sidebar to simulate a guest ordering from a table.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {posOrders
                .filter((o) => o.source === 'qr_ordering')
                .map((order) => {
                  const isPending = order.status === 'pending_approval';

                  return (
                    <div
                      key={order.id}
                      className={`p-5 rounded-2xl border transition-all ${
                        isPending
                          ? 'border-amber-500/50 bg-amber-500/5 dark:bg-amber-950/20 shadow-md ring-1 ring-amber-500/30'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                      }`}
                    >
                      <div className="flex items-start justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-base text-slate-900 dark:text-white">
                              {order.tableName}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                isPending
                                  ? 'bg-amber-500 text-slate-950 animate-pulse'
                                  : 'bg-emerald-500/20 text-emerald-600'
                              }`}
                            >
                              {order.status.replace('_', ' ')}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Order #{order.orderNumber} · {formatDateTime(order.createdAt)}
                          </p>
                        </div>

                        <span className="font-mono font-extrabold text-base text-felt-600">
                          {formatCurrency(order.finalAmount)}
                        </span>
                      </div>

                      {/* Items */}
                      <div className="py-3 space-y-1.5 text-xs">
                        {order.items.map((it) => (
                          <div key={it.id} className="flex justify-between">
                            <span>
                              {it.quantity}x {it.productName}
                              {it.variantName && ` (${it.variantName})`}
                            </span>
                            <span className="font-mono text-slate-500">
                              {formatCurrency(it.totalPrice)}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Actions */}
                      {isPending && (
                        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                          <button
                            onClick={() => cancelPosOrder(order.id)}
                            className="px-3 py-1.5 text-xs font-semibold rounded-lg text-red-600 hover:bg-red-50"
                          >
                            Decline
                          </button>
                          <button
                            onClick={() => {
                              approveQrOrder(order.id);
                              setFeedback({ text: `Order #${order.orderNumber} approved and sent to kitchen!` });
                            }}
                            className="px-4 py-1.5 text-xs font-bold rounded-lg bg-felt-600 hover:bg-felt-700 text-white shadow-sm"
                          >
                            Accept & Prepare
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {/* Product Customizer Modal (Variant & Addon selection) */}
      {customizingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  {customizingProduct.name}
                </h3>
                <p className="text-xs text-slate-500">Select portion variant and optional add-ons</p>
              </div>
              <button
                onClick={() => setCustomizingProduct(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            {/* Variants */}
            {customizingProduct.variants && customizingProduct.variants.length > 0 && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Choose Variant / Size
                </label>
                <div className="space-y-1.5">
                  {customizingProduct.variants.map((v) => (
                    <label
                      key={v.id}
                      className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer text-xs transition-all ${
                        selectedVariant?.id === v.id
                          ? 'border-felt-500 bg-felt-500/10 font-bold text-felt-700 dark:text-felt-300'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="product-variant"
                          checked={selectedVariant?.id === v.id}
                          onChange={() => setSelectedVariant(v)}
                          className="text-felt-600 focus:ring-felt-500"
                        />
                        <span>{v.name}</span>
                      </div>
                      <span className="font-mono">{formatCurrency(v.price)}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Addons */}
            {customizingProduct.addons && customizingProduct.addons.length > 0 && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Optional Extras & Dips
                </label>
                <div className="space-y-1.5">
                  {customizingProduct.addons.map((a) => {
                    const isChecked = selectedAddons.some((it) => it.id === a.id);
                    return (
                      <label
                        key={a.id}
                        className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer text-xs transition-all ${
                          isChecked
                            ? 'border-felt-500 bg-felt-500/10 font-bold text-felt-700 dark:text-felt-300'
                            : 'border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedAddons((prev) => [...prev, a]);
                              } else {
                                setSelectedAddons((prev) => prev.filter((it) => it.id !== a.id));
                              }
                            }}
                            className="rounded text-felt-600 focus:ring-felt-500"
                          />
                          <span>{a.name}</span>
                        </div>
                        <span className="font-mono">+{formatCurrency(a.price)}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Total and Add button */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Total Price</span>
                <p className="font-mono font-extrabold text-base text-felt-600">
                  {formatCurrency(
                    (selectedVariant ? selectedVariant.price : customizingProduct.basePrice) +
                      selectedAddons.reduce((sum, a) => sum + a.price, 0)
                  )}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCustomizingProduct(null)}
                  className="px-3.5 py-2 text-xs font-semibold rounded-xl text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCustomization}
                  className="px-5 py-2 text-xs font-bold rounded-xl bg-felt-600 hover:bg-felt-700 text-white shadow-sm"
                >
                  Add to Order
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Product Edit / Create Modal */}
      <ProductModal
        isOpen={isProductModalOpen}
        onClose={() => setIsProductModalOpen(false)}
        productToEdit={productToEdit}
      />
    </div>
  );
};

