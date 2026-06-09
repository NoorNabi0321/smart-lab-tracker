import { useState, useEffect } from 'react';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Spinner } from '../components/ui/Spinner';
import api from '../services/api';

type Profile = {
  name: string;
  rollNo: string;
  email?: string;
  batch: string;
  department: string;
  phone?: string;
  rfidTag?: string | null;
  lastRfidScan?: string | null;
  _count?: { transactions?: number };
};

export default function MyProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/my/profile')
      .then((res) => setProfile(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading)
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  if (!profile) return null;

  const rows = [
    { label: 'Full Name', value: profile.name },
    { label: 'Roll Number', value: profile.rollNo },
    { label: 'Email', value: profile.email ?? '—' },
    { label: 'Batch', value: profile.batch },
    { label: 'Department', value: profile.department },
    { label: 'Phone', value: profile.phone ?? '—' },
    { label: 'RFID Card', value: profile.rfidTag ?? null, isRfid: true },
    { label: 'Total Uses', value: profile._count?.transactions ?? 0 },
    {
      label: 'Last Visit',
      value: profile.lastRfidScan ? new Date(profile.lastRfidScan).toLocaleString() : 'Never',
    },
  ];

  return (
    <div className="mx-auto max-w-lg space-y-4">
      {/* Avatar card */}
      <Card className="relative overflow-hidden p-8 text-center">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-brand-500/10 blur-2xl" />
        <div className="relative">
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-brand-gradient text-3xl font-bold text-white shadow-glow">
            {profile.name?.[0]?.toUpperCase()}
          </div>
          <h2 className="font-display text-xl font-bold text-slate-50">{profile.name}</h2>
          <p className="mt-1 text-sm text-slate-400">
            {profile.rollNo} · {profile.department}
          </p>
        </div>
      </Card>

      {/* Details */}
      <Card>
        <div className="divide-y divide-hairline">
          {rows.map((row) => (
            <div key={row.label} className="flex items-center justify-between px-6 py-3">
              <span className="text-sm text-slate-400">{row.label}</span>
              {'isRfid' in row && row.isRfid ? (
                row.value ? (
                  <Badge label={row.value as string} severity="SUCCESS" />
                ) : (
                  <Badge label="Not Assigned" severity="INFO" />
                )
              ) : (
                <span className="text-sm font-medium text-slate-100">{row.value}</span>
              )}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
