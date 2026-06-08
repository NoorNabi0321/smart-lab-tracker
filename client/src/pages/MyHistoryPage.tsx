import { useState, useEffect } from 'react';
import { Card } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import { Spinner } from "../components/ui/Spinner";
import api         from '../services/api';
import type { Transaction } from "../types";

export default function MyHistoryPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [filter,       setFilter]       = useState('');

  useEffect(() => {
    api.get('/my/history')
      .then(res => setTransactions(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = transactions.filter(t =>
    !filter || t.bottle?.chemicalName.toLowerCase().includes(filter.toLowerCase())
  );

  if (loading) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <input
          value={filter}
          onChange={e => setFilter(e.target.value)}
          placeholder="Filter by chemical name..."
          className="border border-gray-300 rounded-lg px-4 py-2 text-sm w-64 focus:outline-none focus:border-brand"
        />
        <p className="text-sm text-gray-400">{filtered.length} records</p>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                {['Chemical','Quantity Used','Purpose','Date Taken','Date Returned','Status'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map(tx => (
                <tr key={tx.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{tx.bottle?.chemicalName}</td>
                  <td className="px-4 py-3">
                    {tx.quantityUsed != null ? `${tx.quantityUsed.toFixed(1)} ${tx.bottle?.unit}` : '—'}
                  </td>
                  <td className="px-4 py-3 text-gray-500">{tx.purpose ?? '—'}</td>
                  <td className="px-4 py-3 text-gray-500">{new Date(tx.timeTaken).toLocaleString()}</td>
                  <td className="px-4 py-3 text-gray-500">{tx.timeReturned ? new Date(tx.timeReturned).toLocaleString() : '—'}</td>
                  <td className="px-4 py-3">
                    <Badge
                      label={tx.status}
                      severity={tx.status === 'RETURNED' ? 'SUCCESS' : tx.status === 'OVERDUE' ? 'DANGER' : 'INFO'}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <p className="text-center text-gray-400 py-12">No chemical usage recorded yet</p>
          )}
        </div>
      </Card>
    </div>
  );
}