import { useState, useEffect } from 'react';
import { Card }    from '../components/ui/Card';
import { Badge }   from '../components/ui/Badge';
import { Spinner } from '../components/ui/Spinner';
import api         from '../services/api';

export default function MyProfilePage() {
type Profile = {
  name: string;
  rollNo: string;
  email?: string;
  batch: string;
  department: string;
  phone?: string;
  rfidTag?: string | null;
  lastRfidScan?: string | null;
  _count?: {
    transactions?: number;
  };
};

        const [profile, setProfile] = useState<Profile | null>(null);
        const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/my/profile')
      .then(res => setProfile(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  if (!profile) return null;

  const rows = [
    { label: 'Full Name',   value: profile.name },
    { label: 'Roll Number', value: profile.rollNo },
    { label: 'Email',       value: profile.email ?? '—' },
    { label: 'Batch',       value: profile.batch },
    { label: 'Department',  value: profile.department },
    { label: 'Phone',       value: profile.phone ?? '—' },
    { label: 'RFID Card',   value: profile.rfidTag ?? null, isRfid: true },
    { label: 'Total Uses',  value: profile._count?.transactions ?? 0 },
    { label: 'Last Visit',  value: profile.lastRfidScan ? new Date(profile.lastRfidScan).toLocaleString() : 'Never' },
  ];

  return (
    <div className="max-w-lg mx-auto space-y-4">
      {/* Avatar card */}
      <Card className="p-8 text-center">
        <div className="w-20 h-20 rounded-full bg-brand text-white flex items-center justify-center text-3xl font-bold mx-auto mb-4">
          {profile.name?.[0]?.toUpperCase()}
        </div>
        <h2 className="text-xl font-bold text-gray-900">{profile.name}</h2>
        <p className="text-gray-500 text-sm mt-1">{profile.rollNo} · {profile.department}</p>
      </Card>

      {/* Details */}
      <Card>
        <div className="divide-y divide-gray-50">
          {rows.map(row => (
            <div key={row.label} className="flex justify-between items-center px-6 py-3">
              <span className="text-sm text-gray-500">{row.label}</span>
              {'isRfid' in row && row.isRfid ? (
                row.value
                  ? <Badge label={row.value as string} severity="SUCCESS" />
                  : <Badge label="Not Assigned" severity="INFO" />
              ) : (
                <span className="text-sm font-medium text-gray-900">{row.value}</span>
              )}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}