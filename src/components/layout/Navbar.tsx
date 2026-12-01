import React from 'react';
import { useLounge } from '../../context/LoungeContext';
import { Sun, Moon, Bell, PlusCircle, Clock, Volume2, VolumeX, Menu } from 'lucide-react';

interface NavbarProps {
  onStartSessionClick: () => void;
  onOpenMobileSidebar: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onStartSessionClick, onOpenMobileSidebar }) => {
  const { settings, toggleTheme, alerts, currentTime, tables, activeSessions, updateSettings } = useLounge();

  const occupiedCount = tables.filter((t) => t.status === 'occupied').length;
  const availableCount = tables.filter((t) => t.status === 'available' && t.isActive).length;

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between px-4 sm:px-6 py-3 bg-white/90 dark:bg-[#111622]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobileSidebar}
          className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Toggle menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <h1 className="font-bold text-slate-900 dark:text-white text-base sm:text-lg tracking-tight">
              {settings.loungeName}
            </h1>
            <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-felt-500/10 text-felt-600 dark:text-felt-400 border border-felt-500/20">
              Live Lounge
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
            {availableCount} Available · {occupiedCount} Occupied · {tables.length} Total Tables
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {/* Real-time Clock */}
        <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 text-xs font-mono font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700/60">
          <Clock className="w-3.5 h-3.5 text-felt-500" />
          <span>
            {currentTime.toLocaleTimeString('en-IN', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
              hour12: true,
            })}
          </span>
        </div>

        {/* Audio Toggle */}
        <button
          onClick={() => updateSettings({ enableSoundAlerts: !settings.enableSoundAlerts })}
          className={`p-2 rounded-lg transition-colors border ${
            settings.enableSoundAlerts
              ? 'text-felt-600 dark:text-felt-400 bg-felt-50 dark:bg-felt-950/40 border-felt-200 dark:border-felt-800/60'
              : 'text-slate-400 bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
          }`}
          title={settings.enableSoundAlerts ? 'Sound Alerts On' : 'Sound Alerts Muted'}
        >
          {settings.enableSoundAlerts ? (
            <Volume2 className="w-4 h-4" />
          ) : (
            <VolumeX className="w-4 h-4" />
          )}
        </button>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors"
          title={`Switch to ${settings.theme === 'dark' ? 'Light' : 'Dark'} mode`}
        >
          {settings.theme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-slate-700" />
          )}
        </button>

        {/* Active Alerts Pill */}
        {alerts.length > 0 && (
          <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-semibold animate-pulse">
            <Bell className="w-3.5 h-3.5" />
            <span>{alerts.length}</span>
          </div>
        )}

        {/* Quick Start Session Action */}
        <button
          onClick={onStartSessionClick}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-felt-600 hover:bg-felt-700 active:scale-95 text-white font-semibold text-xs sm:text-sm shadow-sm transition-all"
        >
          <PlusCircle className="w-4 h-4" />
          <span className="hidden sm:inline">Start Session</span>
          <span className="sm:hidden">Start</span>
        </button>
      </div>
    </header>
  );
};

