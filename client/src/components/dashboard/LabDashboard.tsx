import { useState, useEffect } from 'react';
import { Link }      from 'react-router-dom';
import StatCard from '../ui/StatCard';
import { Card }      from '../ui/Card';
import { Button }    from '../ui/Button';
import { useSocket } from '../../hooks/useSocket';
import api           from '../../services/api';
import type { Transaction } from '../../types';

export default function LabDashboard() {
 const [active, setActive] = useState<Transaction[]>([]);
  const [count,  setCount]  = useState({ out: 0, today: 0, alerts: 0 });
  const { on } = useSocket();

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await api.get('/scan/active');
        setActive(res.data.data);
        setCount(prev => ({ ...prev, out: res.data.data.length }));
      } catch (error) {
  console.error(error);
}
    };
    fetch();
    const unsub = on('new_event', fetch);
    return unsub;
  }, [on]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard label="Bottles Out Now" value={count.out}   icon="🧪" color="bg-blue-100"  />
        <StatCard label="Today's Scans"   value={count.today} icon="📡" color="bg-green-100" />
        <StatCard label="Open Alerts"     value={count.alerts}icon="🚨" color="bg-red-100"   />
      </div>

      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-800">Quick Actions</h2>
        </div>
        <Link to="/scan">
          <Button size="lg" className="w-full gap-2">
            📡 Start Scan Session
          </Button>
        </Link>
      </Card>

      <Card className="p-6">
        <h2 className="font-semibold text-gray-800 mb-4">Currently Out ({active.length})</h2>
        {active.length === 0 ? (
          <p className="text-gray-400 text-sm text-center py-6">No chemicals currently checked out</p>
        ) : (
          <div className="divide-y divide-gray-50">
            {active.map(tx => (
              <div key={tx.id} className="py-3 flex justify-between items-center">
                <div>
                  <p className="text-sm font-medium">{tx.student?.name} <span className="text-gray-400">({tx.student?.rollNo})</span></p>
                  <p className="text-xs text-gray-500">{tx.bottle?.chemicalName} — {tx.bottle?.unit}</p>
                </div>
                <p className="text-xs text-gray-400">{new Date(tx.timeTaken).toLocaleTimeString()}</p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}