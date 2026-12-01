import React, { useState, useEffect } from 'react';
import { LoungeProvider, useLounge } from './context/LoungeContext';
import { Sidebar, NavTab } from './components/layout/Sidebar';
import { Navbar } from './components/layout/Navbar';
import { DashboardView } from './components/dashboard/DashboardView';
import { TableManagementView } from './components/tables/TableManagementView';
import { BookingsView } from './components/bookings/BookingsView';
import { ActiveSessionsView } from './components/sessions/ActiveSessionsView';
import { PosView } from './components/pos/PosView';
import { ReportsView } from './components/reports/ReportsView';
import { CustomerQrMenuView } from './components/qr/CustomerQrMenuView';
import { SessionHistoryView } from './components/history/SessionHistoryView';
import { SettingsView } from './components/settings/SettingsView';
import { StartSessionModal } from './components/sessions/StartSessionModal';
import { EndSessionModal } from './components/sessions/EndSessionModal';
import { DigitalBillModal } from './components/billing/DigitalBillModal';
import { ActiveSession, CompletedSession } from './types';
import LicenseGate from './LicenseGate';
import Login from './Login';
import SuperAdmin from './SuperAdmin';
import StaffSettingsModal from './StaffSettingsModal';
import { UserSession } from './auth';

const MainApp: React.FC = () => {
  const { activeSessions, tables } = useLounge();

  // Navigation State
  const [currentTab, setCurrentTab] = useState<NavTab>('dashboard');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);

  // Modal States
  const [isStartModalOpen, setIsStartModalOpen] = useState<boolean>(false);
  const [startInitialTableId, setStartInitialTableId] = useState<string | null>(null);

  const [isEndModalOpen, setIsEndModalOpen] = useState<boolean>(false);
  const [sessionToEnd, setSessionToEnd] = useState<ActiveSession | null>(null);

  const [isBillModalOpen, setIsBillModalOpen] = useState<boolean>(false);
  const [billToView, setBillToView] = useState<CompletedSession | null>(null);

  // Handlers
  const handleOpenStartSession = (tableId?: string) => {
    setStartInitialTableId(tableId || null);
    setIsStartModalOpen(true);
  };

  const handleOpenEndSession = (tableId: string) => {
    const session = activeSessions.find((s) => s.tableId === tableId);
    if (session) {
      setSessionToEnd(session);
      setIsEndModalOpen(true);
    }
  };

  const handleSessionEnded = (completedSession: CompletedSession) => {
    setBillToView(completedSession);
    setIsBillModalOpen(true);
  };

  const handleViewBill = (session: CompletedSession) => {
    setBillToView(session);
    setIsBillModalOpen(true);
  };

  return (
    <div className="flex flex-1 min-h-0 bg-slate-50 dark:bg-[#0b0f17] text-slate-900 dark:text-slate-100 overflow-hidden font-sans">
      {/* Sidebar navigation */}
      <Sidebar
        currentTab={currentTab}
        onTabChange={setCurrentTab}
        isOpenMobile={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Navbar */}
        <Navbar
          onStartSessionClick={() => handleOpenStartSession()}
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
        />

        {/* Scrollable Page Body */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 table-felt-pattern">
          <div className="max-w-7xl mx-auto">
            {currentTab === 'dashboard' && (
              <DashboardView
                onStartSession={handleOpenStartSession}
                onEndSession={handleOpenEndSession}
                onViewBill={handleViewBill}
                onNavigateToTables={() => setCurrentTab('tables')}
                onNavigateToSessions={() => setCurrentTab('sessions')}
                onNavigateToHistory={() => setCurrentTab('history')}
              />
            )}

            {currentTab === 'tables' && (
              <TableManagementView
                onStartSession={handleOpenStartSession}
                onEndSession={handleOpenEndSession}
              />
            )}

            {currentTab === 'bookings' && <BookingsView />}

            {currentTab === 'sessions' && (
              <ActiveSessionsView
                onStartSession={handleOpenStartSession}
                onEndSession={handleOpenEndSession}
              />
            )}

            {currentTab === 'pos' && <PosView />}

            {currentTab === 'reports' && <ReportsView />}

            {currentTab === 'qr_menu' && <CustomerQrMenuView />}

            {currentTab === 'history' && (
              <SessionHistoryView onViewBill={handleViewBill} />
            )}

            {currentTab === 'settings' && <SettingsView />}
          </div>
        </main>
      </div>

      {/* Global Modals */}
      <StartSessionModal
        isOpen={isStartModalOpen}
        onClose={() => setIsStartModalOpen(false)}
        initialTableId={startInitialTableId}
      />

      <EndSessionModal
        isOpen={isEndModalOpen}
        onClose={() => setIsEndModalOpen(false)}
        session={sessionToEnd}
        onSessionEnded={handleSessionEnded}
      />

      <DigitalBillModal
        isOpen={isBillModalOpen}
        onClose={() => setIsBillModalOpen(false)}
        session={billToView}
      />
    </div>
  );
};

export function App() {
  const [session, setSession] = useState<UserSession | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isSuperAdminRoute, setIsSuperAdminRoute] = useState<boolean>(
    () => window.location.hash === '#admin'
  );

  useEffect(() => {
    const handleHashChange = () => {
      setIsSuperAdminRoute(window.location.hash === '#admin');
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Developer control portal (#admin)
  if (isSuperAdminRoute) {
    return <SuperAdmin />;
  }

  return (
    <LicenseGate>
      {!session ? (
        <Login onLogin={(user) => setSession(user)} />
      ) : (
        <div className="h-screen flex flex-col overflow-hidden">
          {/* Top Bar with user badge, staff settings (Owner-only), and lock trigger */}
          <header className="flex items-center justify-between px-5 py-2.5 bg-slate-900 border-b border-slate-800 text-white text-xs sm:text-sm shrink-0">
            <div className="flex items-center gap-3">
              <span className="text-slate-400">Terminal:</span>
              <strong className="text-slate-100 font-semibold">{session.name}</strong>
              <span
                className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider border ${session.role === 'owner'
                    ? 'bg-blue-500/10 text-blue-400 border-blue-500/30'
                    : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                  }`}
              >
                {session.role}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {/* Only the owner sees the Staff & Security Settings button */}
              {session.role === 'owner' && (
                <button
                  type="button"
                  onClick={() => setIsSettingsOpen(true)}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-3 py-1.5 rounded-md font-medium text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <span>⚙</span> Staff & Settings
                </button>
              )}

              <button
                type="button"
                onClick={() => setSession(null)}
                className="bg-rose-600/90 hover:bg-rose-600 text-white px-3 py-1.5 rounded-md font-medium text-xs transition-colors cursor-pointer"
              >
                Lock Terminal
              </button>
            </div>
          </header>

          {/* Owner Staff & Settings Modal */}
          <StaffSettingsModal
            isOpen={isSettingsOpen}
            onClose={() => setIsSettingsOpen(false)}
          />

          <LoungeProvider>
            <MainApp />
          </LoungeProvider>
        </div>
      )}
    </LicenseGate>
  );
}

export default App;