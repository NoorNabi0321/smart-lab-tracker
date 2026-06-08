import { useState, useEffect } from 'react';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';
import api from '../services/api';
import type { Transaction } from "../types";

export default function LogsPage() {
  const [logs, setLogs] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState({
    status: '',
    department: '',
    from: '',
    to: ''
  });

  const LIMIT = 25;

  // ✅ FIXED: no external function → no ESLint issues
  useEffect(() => {
    const fetchLogs = async () => {
      setLoading(true);

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(LIMIT),
          ...(filters.status && { status: filters.status }),
          ...(filters.department && { department: filters.department }),
          ...(filters.from && { from: filters.from }),
          ...(filters.to && { to: filters.to })
        });

        const res = await api.get(`/logs?${params}`);
        setLogs(res.data.data);
        setTotal(res.data.meta?.total ?? 0);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchLogs();
  }, [page, filters]);

  const statusColour = (s: string) =>
    s === 'RETURNED'
      ? 'SUCCESS'
      : s === 'OVERDUE'
      ? 'DANGER'
      : 'INFO';

  return (
    <div className="space-y-4">

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-wrap gap-3 items-end">

          <select
            value={filters.status}
            onChange={e =>
              setFilters(p => ({ ...p, status: e.target.value }))
            }
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
          >
            <option value="">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="RETURNED">Returned</option>
            <option value="OVERDUE">Overdue</option>
          </select>

          <input
            type="date"
            value={filters.from}
            onChange={e =>
              setFilters(p => ({ ...p, from: e.target.value }))
            }
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />

          <input
            type="date"
            value={filters.to}
            onChange={e =>
              setFilters(p => ({ ...p, to: e.target.value }))
            }
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />

          <Button
            variant="secondary"
            onClick={() =>
              setFilters({
                status: '',
                department: '',
                from: '',
                to: ''
              })
            }
          >
            Clear
          </Button>
        </div>
      </Card>

      {/* Table */}
      <Card>
        {loading ? (
          <div className="flex justify-center py-16">
            <Spinner size="lg" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  {[
                    'Student',
                    'Roll No',
                    'Chemical',
                    'Taken',
                    'Returned',
                    'Used',
                    'Processed By',
                    'Status'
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
                {logs.map(log => (
                  <tr key={log.id} className="hover:bg-gray-50">

                    <td className="px-4 py-3 font-medium">
                      {log.student?.name}
                    </td>

                    <td className="px-4 py-3 text-gray-500">
                      {log.student?.rollNo}
                    </td>

                    <td className="px-4 py-3">
                      {log.bottle?.chemicalName}
                    </td>

                    <td className="px-4 py-3 text-gray-500">
                      {new Date(log.timeTaken).toLocaleString()}
                    </td>

                    <td className="px-4 py-3 text-gray-500">
                      {log.timeReturned
                        ? new Date(log.timeReturned).toLocaleString()
                        : '—'}
                    </td>

                    <td className="px-4 py-3">
                      {log.quantityUsed != null
                        ? `${log.quantityUsed.toFixed(1)} ${
                            log.bottle?.unit
                          }`
                        : '—'}
                    </td>

                    <td className="px-4 py-3 text-gray-500">
                      {log.labIncharge?.name}
                    </td>

                    <td className="px-4 py-3">
                      <Badge
                        label={log.status}
                        severity={statusColour(log.status)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {logs.length === 0 && (
              <p className="text-center text-gray-400 py-12">
                No logs found
              </p>
            )}
          </div>
        )}

        {/* Pagination */}
        <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">

          <p className="text-sm text-gray-500">
            Showing {(page - 1) * LIMIT + 1}–
            {Math.min(page * LIMIT, total)} of {total}
          </p>

          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={page === 1}
              onClick={() => setPage(p => p - 1)}
            >
              ← Prev
            </Button>

            <Button
              variant="secondary"
              size="sm"
              disabled={page * LIMIT >= total}
              onClick={() => setPage(p => p + 1)}
            >
              Next →
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}