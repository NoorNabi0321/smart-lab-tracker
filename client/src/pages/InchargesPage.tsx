import { useState, useEffect } from 'react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { Spinner } from '../components/ui/Spinner';
import api from '../services/api';
import type { LabIncharge } from '../types/index';

export default function InchargesPage() {
  const [incharges, setIncharges] = useState<LabIncharge[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    employeeId: '',
    department: '',
    phone: ''
  });

  const fetchIncharges = async () => {
    try {
      const res = await api.get('/incharges');
      setIncharges(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // ✅ FIX: no direct async call in useEffect
  useEffect(() => {
    const load = async () => {
      await fetchIncharges();
    };
    load();
  }, []);

  const handleAdd = async () => {
    try {
      await api.post('/incharges', form);
      setShowAdd(false);
      setForm({
        name: '',
        email: '',
        employeeId: '',
        department: '',
        phone: ''
      });
      fetchIncharges();
    } catch {
      alert('Failed to add incharge');
    }
  };

  const handleDeactivate = async (id: string) => {
    if (!confirm('Deactivate this lab incharge?')) return;
    await api.delete(`/incharges/${id}`);
    fetchIncharges();
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setShowAdd(true)}>
          + Add Lab Incharge
        </Button>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                {[
                  'Name',
                  'Email',
                  'Employee ID',
                  'Department',
                  'Transactions',
                  'Status',
                  'Actions'
                ].map(h => (
                  <th
                    key={h}
                    className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-50">
              {incharges.map(i => (
                <tr key={i.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{i.name}</td>
                  <td className="px-4 py-3 text-gray-500">{i.email}</td>
                  <td className="px-4 py-3 font-mono text-xs">
                    {i.employeeId ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-gray-500">
                    {i.department ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {i._count?.transactions ?? 0}
                  </td>

                  <td className="px-4 py-3">
                    <Badge
                      label={i.isActive ? 'Active' : 'Inactive'}
                      severity={i.isActive ? 'SUCCESS' : 'INFO'}
                    />
                  </td>

                  <td className="px-4 py-3">
                    {i.isActive && (
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => handleDeactivate(i.id)}
                      >
                        Deactivate
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        isOpen={showAdd}
        onClose={() => setShowAdd(false)}
        title="Add Lab Incharge"
      >
        <div className="space-y-4">
          <Input
            label="Full Name"
            value={form.name}
            onChange={e =>
              setForm(p => ({ ...p, name: e.target.value }))
            }
          />

          <Input
            label="Email"
            value={form.email}
            onChange={e =>
              setForm(p => ({ ...p, email: e.target.value }))
            }
            type="email"
          />

          <Input
            label="Employee ID"
            value={form.employeeId}
            onChange={e =>
              setForm(p => ({
                ...p,
                employeeId: e.target.value
              }))
            }
          />

          <Input
            label="Department"
            value={form.department}
            onChange={e =>
              setForm(p => ({
                ...p,
                department: e.target.value
              }))
            }
          />

          <Input
            label="Phone"
            value={form.phone}
            onChange={e =>
              setForm(p => ({ ...p, phone: e.target.value }))
            }
          />

          <div className="flex gap-3 justify-end pt-2">
            <Button
              variant="secondary"
              onClick={() => setShowAdd(false)}
            >
              Cancel
            </Button>

            <Button onClick={handleAdd}>
              Add Incharge
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}