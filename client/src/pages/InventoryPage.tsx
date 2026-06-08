import { useState, useEffect } from 'react';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Spinner } from '../components/ui/Spinner';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';

// Local type (since types.ts missing Bottle)
type Bottle = {
  id: string;
  chemicalName: string;
  rfidTag: string;
  location?: string;
  unit: string;
  currentQty: number;
  initialQty: number;
  isActive?: boolean;
};

export default function InventoryPage() {
  const [bottles, setBottles] = useState<Bottle[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const navigate = useNavigate();

  // ✅ FIXED: no separate function, no ESLint warning
  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/inventory');
        setBottles(res.data.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const filtered = bottles.filter(b =>
    b.chemicalName.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-4">

      {/* Search */}
      <input
        className="border p-2 rounded w-full"
        placeholder="Search chemical..."
        value={search}
        onChange={e => setSearch(e.target.value)}
      />

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {filtered.map(bottle => {
          const percent =
            (bottle.currentQty / bottle.initialQty) * 100;

          return (
            <Card
              key={bottle.id}
              className="p-4 cursor-pointer"
              onClick={() => navigate(`/inventory/${bottle.id}`)}
            >
              <div className="flex justify-between items-start">
                <h2 className="font-semibold">
                  {bottle.chemicalName}
                </h2>

                <Badge
                  label={
                    percent > 50
                      ? 'Full'
                      : percent > 20
                      ? 'Medium'
                      : 'Low'
                  }
                  severity={
                    percent > 50
                      ? 'SUCCESS'
                      : percent > 20
                      ? 'INFO'
                      : 'DANGER'
                  }
                />
              </div>

              <p className="text-sm text-gray-500 mt-2">
                RFID: {bottle.rfidTag}
              </p>

              <p className="text-sm mt-1">
                {bottle.currentQty} / {bottle.initialQty}{' '}
                {bottle.unit}
              </p>
            </Card>
          );
        })}
      </div>
    </div>
  );
}