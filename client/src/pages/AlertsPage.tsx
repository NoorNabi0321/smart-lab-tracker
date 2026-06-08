import { useState, useEffect } from 'react';
import { useSocket } from '../hooks/useSocket';
import { useAuth } from '../hooks/useAuth';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';
import api from '../services/api';

// Local type (since backend type not exported)
type Alert = {
  id: string;
  type: string;
  severity: string;
  message: string;
  createdAt: string;
  isResolved: boolean;
};

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'UNRESOLVED' | 'RESOLVED'>(
    'UNRESOLVED'
  );

  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const { on } = useSocket();

  // Load alerts whenever filter changes
  useEffect(() => {
    const loadAlerts = async () => {
      try {
        const params =
          filter === 'ALL'
            ? ''
            : filter === 'UNRESOLVED'
            ? '?isResolved=false'
            : '?isResolved=true';

        const res = await api.get(`/alerts${params}`);
        setAlerts(res.data.data);
      } catch (err) {
        console.error('Failed to load alerts:', err);
      } finally {
        setLoading(false);
      }
    };

    loadAlerts();
  }, [filter]);

  // Real-time socket updates
  useEffect(() => {
    const unsub = on('alert_triggered', (alert: Alert) => {
      setAlerts(prev => [alert, ...prev]);
    });

    return unsub;
  }, [on]);

  const handleResolve = async (id: string) => {
    try {
      await api.patch(`/alerts/${id}/resolve`);
      setAlerts(prev =>
        prev.map(a =>
          a.id === id ? { ...a, isResolved: true } : a
        )
      );
    } catch (err) {
      console.error('Failed to resolve alert:', err);
    }
  };

  const typeIcon: Record<string, string> = {
    UNAUTHORIZED_ACCESS: '🚫',
    LOW_STOCK: '📉',
    NOT_RETURNED: '⏰',
    LEAKAGE: '💧',
    ANOMALY: '⚠️',
  };

  // Map backend severity → UI severity
  const mapSeverity = (
    s: string
  ): 'SUCCESS' | 'DANGER' | 'INFO' => {
    switch (s) {
      case 'LOW':
        return 'INFO';
      case 'MEDIUM':
        return 'SUCCESS';
      case 'HIGH':
        return 'DANGER';
      default:
        return 'INFO';
    }
  };

  return (
    <div className="space-y-4">
      {/* Tabs */}
      <div className="flex gap-2">
        {(['ALL', 'UNRESOLVED', 'RESOLVED'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors
              ${
                filter === f
                  ? 'bg-brand text-white'
                  : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
              }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner size="lg" />
        </div>
      ) : alerts.length === 0 ? (
        <Card className="p-16 text-center text-gray-400">
          <p className="text-4xl mb-3">✅</p>
          <p>No alerts</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {alerts.map(alert => (
            <Card
              key={alert.id}
              className={`p-4 ${alert.isResolved ? 'opacity-60' : ''}`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className="text-2xl">
                    {typeIcon[alert.type] ?? '⚠️'}
                  </span>

                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Badge
                        label={alert.severity}
                        severity={mapSeverity(alert.severity)}
                      />
                      <span className="text-xs text-gray-400">
                        {alert.type.replace(/_/g, ' ')}
                      </span>
                    </div>

                    <p className="text-sm text-gray-800">
                      {alert.message}
                    </p>

                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(alert.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="flex-shrink-0">
                  {alert.isResolved ? (
                    <Badge label="Resolved" severity="SUCCESS" />
                  ) : isAdmin ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleResolve(alert.id)}
                    >
                      Resolve
                    </Button>
                  ) : null}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}