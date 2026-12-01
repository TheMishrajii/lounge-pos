import React from 'react';
import { useLounge } from '../../context/LoungeContext';
import { AlertTriangle, X, Clock, Play } from 'lucide-react';

interface NotificationBannerProps {
  onEndSessionClick?: (tableId: string) => void;
}

export const NotificationBanner: React.FC<NotificationBannerProps> = ({ onEndSessionClick }) => {
  const { alerts, dismissAlert, activeSessions } = useLounge();

  if (alerts.length === 0) return null;

  return (
    <div className="space-y-2 mb-6">
      {alerts.map((alert) => {
        const session = activeSessions.find((s) => s.tableId === alert.tableId);
        return (
          <div
            key={alert.id}
            className="flex items-center justify-between p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 shadow-sm animate-pulse"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-500/20 rounded-lg text-amber-600 dark:text-amber-400">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <p className="font-semibold text-sm sm:text-base">
                  Duration Expired: {alert.tableName}
                </p>
                <p className="text-xs sm:text-sm text-amber-700 dark:text-amber-300/80">
                  {alert.message}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {session && onEndSessionClick && (
                <button
                  onClick={() => onEndSessionClick(session.tableId)}
                  className="px-3 py-1.5 text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white rounded-lg transition-colors flex items-center gap-1 shadow-sm"
                >
                  <Clock className="w-3.5 h-3.5" />
                  Bill & End
                </button>
              )}
              <button
                onClick={() => dismissAlert(alert.id)}
                className="p-1.5 text-amber-700 hover:text-amber-900 dark:text-amber-400 dark:hover:text-amber-200 rounded-lg hover:bg-amber-500/20 transition-colors"
                title="Dismiss banner"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};

