import { useState, useEffect } from 'react';
import StatCard from '../ui/StatCard';
import { Card } from '../ui/Card';
import { useAuth } from '../../hooks/useAuth';
import api from '../../services/api';
import type { Transaction } from '../../types';

// Define safe types instead of `any`
type Profile = {
  _count?: {
    transactions?: number;
  };
  rfidTag?: string | null;
  lastRfidScan?: string | null;
};

export default function StudentDashboard() {
  const { user } = useAuth();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [recent, setRecent] = useState<Transaction[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [profRes, histRes] = await Promise.all([
          api.get('/my/profile'),
          api.get('/my/history'),
        ]);

        setProfile(profRes.data.data);
        setRecent(histRes.data.data.slice(0, 5));
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      }
    };

    fetchData();
  }, []);

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <Card className="p-6 bg-gradient-to-r from-brand to-brand-dark text-white">
        <h2 className="text-xl font-bold">Hello, {user?.name}! 👋</h2>
        <p className="text-green-100 text-sm mt-1">
          {user?.rollNo} · {user?.department} · Batch {user?.batch}
        </p>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          label="Total Uses"
          value={profile?._count?.transactions ?? 0}
          icon="🧪"
          color="bg-blue-100"
        />

        <StatCard
          label="RFID Card"
          value={profile?.rfidTag ? 'Assigned' : 'Not Assigned'}
          icon="💳"
          color="bg-green-100"
        />

        <StatCard
          label="Last Visit"
          value={
            profile?.lastRfidScan
              ? new Date(profile.lastRfidScan).toLocaleDateString()
              : 'Never'
          }
          icon="📅"
          color="bg-purple-100"
        />
      </div>

      {/* Recent */}
      <Card className="p-6">
        <h2 className="font-semibold text-gray-800 mb-4">
          Recent Chemical Usage
        </h2>

        {recent.length === 0 ? (
          <p className="text-gray-400 text-sm text-center py-6">
            No chemical usage recorded yet
          </p>
        ) : (
          <div className="divide-y divide-gray-50">
            {recent.map((tx) => (
              <div
                key={tx.id}
                className="py-3 flex justify-between items-center"
              >
                <div>
                  <p className="text-sm font-medium">
                    {tx.bottle?.chemicalName}
                  </p>

                  <p className="text-xs text-gray-500">
                    {tx.quantityUsed
                      ? `${tx.quantityUsed.toFixed(1)} ${tx.bottle?.unit} used`
                      : 'In progress'}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-xs text-gray-400">
                    {new Date(tx.timeTaken).toLocaleDateString()}
                  </p>

                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${
                      tx.status === 'RETURNED'
                        ? 'bg-green-100 text-green-700'
                        : 'bg-blue-100 text-blue-700'
                    }`}
                  >
                    {tx.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}