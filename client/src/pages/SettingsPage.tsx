import { useState, useEffect } from 'react';
import { Card }   from '../components/ui/Card';
import { Input }  from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import api        from '../services/api';

export default function SettingsPage() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [saved,    setSaved]    = useState(false);

  useEffect(() => {
    api.get('/settings').then(res => setSettings(res.data.data)).catch(() => {});
  }, []);

  const handleSave = async () => {
    await api.patch('/settings', settings);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const fields = [
    { key: 'ALERT_OVERDUE_MINUTES', label: 'Overdue Alert After (minutes)', type: 'number', help: 'Minutes before a not-returned chemical triggers an alert' },
    { key: 'ALERT_LOW_STOCK_PCT',   label: 'Low Stock Threshold (%)',       type: 'number', help: 'Percentage remaining that triggers a low stock alert (0–100)' },
    { key: 'ALERT_LEAKAGE_GRAMS',   label: 'Leakage Detection (grams)',     type: 'number', help: 'Single-session usage above this value triggers a leakage alert' },
  ];

  return (
    <div className="max-w-xl space-y-6">
      <Card className="p-6">
        <h2 className="font-semibold text-gray-900 mb-1">Alert Thresholds</h2>
        <p className="text-sm text-gray-400 mb-6">Configure when the system automatically creates alerts</p>
        <div className="space-y-5">
          {fields.map(f => (
            <div key={f.key}>
              <Input
                label={f.label}
                type={f.type}
                value={settings[f.key] ?? ''}
                onChange={e => setSettings(p => ({ ...p, [f.key]: e.target.value }))}
              />
              <p className="text-xs text-gray-400 mt-1">{f.help}</p>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-3 mt-6">
          <Button onClick={handleSave}>Save Settings</Button>
          {saved && <span className="text-sm text-green-600">✓ Saved successfully</span>}
        </div>
      </Card>
      <Card className="p-6">
        <h2 className="font-semibold text-gray-900 mb-4">System Info</h2>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between py-2 border-b border-gray-50">
            <span className="text-gray-500">Database</span>
            <span className="text-green-600 font-medium">● Connected</span>
          </div>
          <div className="flex justify-between py-2 border-b border-gray-50">
            <span className="text-gray-500">Stack</span>
            <span className="text-gray-700">React + Node + PostgreSQL</span>
          </div>
          <div className="flex justify-between py-2">
            <span className="text-gray-500">Version</span>
            <span className="text-gray-700">v3.0</span>
          </div>
        </div>
      </Card>
    </div>
  );
}