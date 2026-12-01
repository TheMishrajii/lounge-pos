import React from 'react';
import {
  LayoutDashboard,
  Grid,
  PlayCircle,
  ReceiptText,
  Settings,
  CalendarCheck,
  UtensilsCrossed,
  BarChart3,
  QrCode,
  X,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { useLounge } from '../../context/LoungeContext';

export type NavTab =
  | 'dashboard'
  | 'tables'
  | 'bookings'
  | 'sessions'
  | 'pos'
  | 'reports'
  | 'qr_menu'
  | 'history'
  | 'settings';

interface SidebarProps {
  currentTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onTabChange,
  isOpenMobile,
  onCloseMobile,
}) => {
  const { activeSessions, tables, bookings, products, posOrders } = useLounge();
  const occupiedCount = tables.filter((t) => t.status === 'occupied').length;

  // Pending bookings count
  const pendingBookingsCount = bookings.filter((b) => b.status === 'confirmed').length;

  // Low stock products count
  const lowStockCount = products.filter((p) => p.stockQuantity <= p.lowStockThreshold).length;

  // Pending QR orders count
  const pendingQrCount = posOrders.filter((o) => o.status === 'pending_approval').length;

  const navItems = [
    {
      id: 'dashboard' as NavTab,
      label: 'Dashboard',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      id: 'tables' as NavTab,
      label: 'Tables & Pricing',
      icon: Grid,
      badge: `${tables.length}`,
    },
    {
      id: 'bookings' as NavTab,
      label: 'Bookings',
      icon: CalendarCheck,
      badge: pendingBookingsCount > 0 ? `${pendingBookingsCount}` : null,
      badgeHighlight: false,
    },
    {
      id: 'sessions' as NavTab,
      label: 'Active Sessions',
      icon: PlayCircle,
      badge: activeSessions.length > 0 ? `${activeSessions.length}` : null,
      badgeHighlight: activeSessions.length > 0,
    },
    {
      id: 'pos' as NavTab,
      label: 'F&B POS & Stock',
      icon: UtensilsCrossed,
      badge: lowStockCount > 0 ? `${lowStockCount} Low` : pendingQrCount > 0 ? `${pendingQrCount} QR` : null,
      badgeHighlight: pendingQrCount > 0,
    },
    {
      id: 'reports' as NavTab,
      label: 'Business Reports',
      icon: BarChart3,
      badge: null,
    },
    {
      id: 'qr_menu' as NavTab,
      label: 'Customer QR Menu',
      icon: QrCode,
      badge: null,
    },
    {
      id: 'history' as NavTab,
      label: 'History & Billing',
      icon: ReceiptText,
      badge: null,
    },
    {
      id: 'settings' as NavTab,
      label: 'Lounge Settings',
      icon: Settings,
      badge: null,
    },
  ];

  const handleSelect = (tab: NavTab) => {
    onTabChange(tab);
    onCloseMobile();
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden transition-opacity"
          onClick={onCloseMobile}
        />
      )}

      {/* Sidebar container */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-slate-100 flex flex-col border-r border-slate-800 transition-transform duration-200 ease-in-out lg:static lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-felt-500 to-felt-700 flex items-center justify-center shadow-lg shadow-felt-900/50 text-white font-bold text-xl">
              🎱
            </div>
            <div>
              <div className="font-extrabold text-base tracking-tight text-white flex items-center gap-1.5">
                <span>CueMaster</span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 uppercase tracking-wider">
                  Pro
                </span>
              </div>
              <p className="text-xs text-slate-400 font-medium">Lounge Operations</p>
            </div>
          </div>
          <button
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live lounge status chip */}
        <div className="px-4 py-2.5 mx-4 my-2.5 rounded-xl bg-slate-800/60 border border-slate-700/50">
          <div className="flex items-center justify-between text-xs font-semibold mb-1">
            <span className="text-slate-300">Live Status</span>
            <span className="flex items-center gap-1 text-felt-400">
              <span className="w-2 h-2 rounded-full bg-felt-500 animate-ping inline-block" />
              Online
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-400 mt-1.5">
            <span>Occupancy</span>
            <span className="font-bold text-white">
              {tables.length > 0 ? Math.round((occupiedCount / tables.length) * 100) : 0}%
            </span>
          </div>
          <div className="w-full bg-slate-700 h-1.5 rounded-full mt-1 overflow-hidden">
            <div
              className="bg-felt-500 h-full rounded-full transition-all duration-300"
              style={{
                width: `${tables.length > 0 ? (occupiedCount / tables.length) * 100 : 0}%`,
              }}
            />
          </div>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 px-3 py-1 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-felt-600 text-white shadow-md shadow-felt-900/40'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span className="truncate">{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold shrink-0 ${
                      item.badgeHighlight
                        ? 'bg-amber-400 text-slate-950 animate-pulse'
                        : isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Staff footer */}
        <div className="p-3 border-t border-slate-800">
          <div className="flex items-center gap-3 p-2 rounded-xl bg-slate-800/40">
            <div className="w-7 h-7 rounded-full bg-felt-500/20 text-felt-400 border border-felt-500/30 flex items-center justify-center text-xs font-bold shrink-0">
              OP
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-white truncate">Authorized Desk</p>
              <p className="text-[10px] text-slate-400 truncate flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-felt-400" /> Owner / Admin Mode
              </p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
