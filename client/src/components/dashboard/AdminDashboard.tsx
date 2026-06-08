import { useState, useEffect } from 'react';
import { useSocket } from '../../hooks/useSocket';
import StatCard from '../ui/StatCard';
import { Card }        from '../ui/Card';
import api             from '../../services/api';
import type { Transaction } from '../../types';


export default function AdminDashboard() {
  const [stats,    setStats]    = useState({ bottlesOut: 0, activeUsers: 0, lowStock: 0, openAlerts: 0 });
  const [feed,     setFeed]     = useState<Transaction[]>([]);
  const { on } = useSocket();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [activeTx, alertRes, invRes] = await Promise.all([
          api.get('/scan/active'),
          api.get('/alerts/count'),
          api.get('/inventory'),
        ]);
        setStats({
          bottlesOut:  activeTx.data.data.length,
         activeUsers: new Set(
  activeTx.data.data.map((t: { studentId: string }) => t.studentId)
).size,

lowStock: invRes.data.data.filter(
  (b: {
    currentQty: number;
    initialQty: number;
    lowStockPct: number;
  }) => (b.currentQty / b.initialQty) * 100 < b.lowStockPct
).length,
          openAlerts:  alertRes.data.data.count,
        });
        setFeed(activeTx.data.data.slice(0, 10));
      } catch (error) {
  console.error(error);
}
    };
    fetchData();

    const unsub = on('new_event', (tx: Transaction) => {
      setFeed(prev => [tx, ...prev].slice(0, 20));
    });
    return unsub;
  }, [on]);

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Bottles Out"   value={stats.bottlesOut}  icon="🧪" color="bg-blue-100"   />
        <StatCard label="Active Users"  value={stats.activeUsers} icon="👨‍🎓" color="bg-green-100"  />
        <StatCard label="Low Stock"     value={stats.lowStock}    icon="⚠️" color="bg-amber-100"  />
        <StatCard label="Open Alerts"   value={stats.openAlerts}  icon="🚨" color="bg-red-100"    />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Live Feed */}
        <Card className="p-6">
          <h2 className="font-semibold text-gray-800 mb-4">Live Activity Feed</h2>
          {feed.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-8">No activity yet</p>
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto">
              {feed.map(tx => (
                <div key={tx.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <div className="w-8 h-8 rounded-full bg-brand text-white flex items-center justify-center text-sm font-bold">
                    {tx.student?.name?.[0] ?? '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {tx.student?.name ?? 'Unknown'}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {tx.bottle?.chemicalName ?? 'Unknown chemical'}
                    </p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium
                    ${tx.status === 'ACTIVE'   ? 'bg-blue-100 text-blue-700'  : ''}
                    ${tx.status === 'RETURNED' ? 'bg-green-100 text-green-700': ''}
                    ${tx.status === 'OVERDUE'  ? 'bg-red-100 text-red-700'   : ''}`}>
                    {tx.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Active Sessions */}
        <Card className="p-6">
          <h2 className="font-semibold text-gray-800 mb-4">Currently Checked Out</h2>
          {feed.filter(t => t.status === 'ACTIVE').length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-8">All chemicals returned</p>
          ) : (
            <div className="space-y-2">
              {feed.filter(t => t.status === 'ACTIVE').map(tx => (
                <div key={tx.id} className="flex justify-between items-center p-3 border border-gray-100 rounded-lg">
                  <div>
                    <p className="text-sm font-medium">{tx.student?.name}</p>
                    <p className="text-xs text-gray-500">{tx.student?.rollNo} · {tx.bottle?.chemicalName}</p>
                  </div>
                  <p className="text-xs text-gray-400">
                    {new Date(tx.timeTaken).toLocaleTimeString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}