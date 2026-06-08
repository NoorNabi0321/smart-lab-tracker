import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { QuantityBar } from '../components/ui/QuantityBar';
import { Badge } from '../components/ui/Badge';
import { Spinner } from '../components/ui/Spinner';
import api from '../services/api';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

type Transaction = {
  id: string;
  timeTaken: string;
  quantityUsed: number | null;
  purpose?: string;
  status: string;
  student?: {
    name: string;
    rollNo: string;
  };
};

type Bottle = {
  id: string;
  chemicalName: string;
  rfidTag: string;
  location?: string;
  unit: string;
  currentQty: number;
  initialQty: number;
  transactions: Transaction[];
};

export default function BottleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [bottle, setBottle] = useState<Bottle | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/inventory/${id}`)
      .then(res => setBottle(res.data.data))
      .catch(() => navigate('/inventory'))
      .finally(() => setLoading(false));
  }, [id, navigate]); // FIXED dependency

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!bottle) return null;

  const chartData = bottle.transactions
    ?.slice()
    .reverse()
    .map(tx => ({
      date: new Date(tx.timeTaken).toLocaleDateString(),
      qty: tx.quantityUsed ?? 0,
    })) ?? [];

  const pct = (bottle.currentQty / bottle.initialQty) * 100;

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <button
            onClick={() => navigate('/inventory')}
            className="text-sm text-gray-400 hover:text-gray-600 mb-2"
          >
            ← Back to Inventory
          </button>

          <h1 className="text-2xl font-bold">
            {bottle.chemicalName}
          </h1>

          <p className="text-gray-500 text-sm mt-1">
            RFID: {bottle.rfidTag} · {bottle.location ?? 'No location'}
          </p>
        </div>

        <Badge
          label={pct > 50 ? 'Full' : pct > 20 ? 'Medium' : 'Low'}
          severity={
            pct > 50
              ? 'SUCCESS'
              : pct > 20
              ? 'INFO'
              : 'DANGER'
          }
        />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

        <Card className="p-5">
          <p className="text-sm text-gray-500 mb-2">Current Quantity</p>
          <QuantityBar
            current={bottle.currentQty}
            initial={bottle.initialQty}
            unit={bottle.unit}
          />
        </Card>

        <Card className="p-5 text-center">
          <p className="text-sm text-gray-500">Total Uses</p>
          <p className="text-3xl font-bold mt-2">
            {bottle.transactions.length}
          </p>
        </Card>

        <Card className="p-5 text-center">
          <p className="text-sm text-gray-500">Avg. per Use</p>
          <p className="text-3xl font-bold mt-2">
            {bottle.transactions.length
              ? (
                  bottle.transactions.reduce(
                    (s, t) => s + (t.quantityUsed ?? 0),
                    0
                  ) / bottle.transactions.length
                ).toFixed(1)
              : '—'}
            <span className="text-sm text-gray-400 ml-1">
              {bottle.unit}
            </span>
          </p>
        </Card>

      </div>

      {/* Chart */}
      {chartData.length > 0 && (
        <Card className="p-6">
          <h2 className="font-semibold mb-4">Usage Over Time</h2>

          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="qty"
                stroke="#1D9E75"
                fill="#D1FAE5"
              />
            </AreaChart>
          </ResponsiveContainer>
        </Card>
      )}

      {/* Table */}
      <Card>
        <div className="px-6 py-4 border-b">
          <h2 className="font-semibold">Usage History</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                {['Student', 'Roll No', 'Quantity', 'Purpose', 'Date', 'Status']
                  .map(h => (
                    <th key={h} className="text-left px-4 py-3">
                      {h}
                    </th>
                  ))}
              </tr>
            </thead>

            <tbody>
              {bottle.transactions.map(tx => (
                <tr key={tx.id} className="border-t">
                  <td className="px-4 py-3">{tx.student?.name}</td>
                  <td className="px-4 py-3">{tx.student?.rollNo}</td>
                  <td className="px-4 py-3">
                    {tx.quantityUsed
                      ? `${tx.quantityUsed.toFixed(1)} ${bottle.unit}`
                      : '—'}
                  </td>
                  <td className="px-4 py-3">{tx.purpose ?? '—'}</td>
                  <td className="px-4 py-3">
                    {new Date(tx.timeTaken).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      label={tx.status}
                      severity={
                        tx.status === 'RETURNED'
                          ? 'SUCCESS'
                          : tx.status === 'OVERDUE'
                          ? 'DANGER'
                          : 'INFO'
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>

          </table>
        </div>
      </Card>
    </div>
  );
}