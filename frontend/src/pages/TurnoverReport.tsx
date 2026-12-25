import { useState, useEffect } from 'react';
import { Clock, Users, DollarSign, Table, Search } from 'lucide-react';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function TurnoverReport() {
  const [branchId, setBranchId] = useState<string>('');
  const [from, setFrom] = useState<string>('');
  const [to, setTo] = useState<string>('');
  const [turnovers, setTurnovers] = useState<any[]>([]);

  useEffect(() => {
    setBranchId(localStorage.getItem('restaurant_branch_id') || 'demo-branch');
    const today = new Date().toISOString().split('T')[0];
    setFrom(today);
    setTo(today);
    loadTurnover();
  }, []);

  const loadTurnover = async () => {
    try {
      const res = await axios.get(`${API}/api/v1/vip/turnover?branchId=${branchId}${from ? `&from=${from}` : ''}${to ? `&to=${to}` : ''}`);
      setTurnovers(res.data);
    } catch (e) {
      console.error('Failed to load turnover', e);
    }
  };

  const totalCovers = turnovers.reduce((sum, t) => sum + Number(t.covers), 0);
  const totalRevenue = turnovers.reduce((sum, t) => sum + Number(t.revenue), 0);
  const avgDuration = turnovers.length > 0
    ? Math.round(turnovers.reduce((sum, t) => sum + Number(t.durationMinutes), 0) / turnovers.length)
    : 0;

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-serif font-bold text-slate-900">Table Turnover</h1>
          <p className="text-slate-600">Table efficiency & revenue analytics</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-xl border border-slate-100 p-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
              <Table className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-medium text-slate-500">Tables Turned</div>
              <div className="text-2xl font-bold text-slate-900">{turnovers.length}</div>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-100 p-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center text-green-600">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-medium text-slate-500">Total Covers</div>
              <div className="text-2xl font-bold text-slate-900">{totalCovers}</div>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-100 p-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-medium text-slate-500">Total Revenue</div>
              <div className="text-2xl font-bold text-slate-900">${totalRevenue.toLocaleString()}</div>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-100 p-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-purple-50 flex items-center justify-center text-purple-600">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-medium text-slate-500">Avg Turnover Time</div>
              <div className="text-2xl font-bold text-slate-900">{avgDuration} min</div>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
          <input
            type="date"
            value={from}
            onChange={e => setFrom(e.target.value)}
            className="pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent outline-none"
          />
        </div>
        <div className="relative flex-1">
          <input
            type="date"
            value={to}
            onChange={e => setTo(e.target.value)}
            className="pl-4 pr-4 py-3 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent outline-none"
          />
        </div>
        <button
          onClick={loadTurnover}
          className="px-6 py-3 bg-slate-900 text-white rounded-lg font-medium hover:bg-slate-800 transition"
        >
          Apply
        </button>
      </div>

      {/* Turnover Table */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-slate-100">
              <th className="px-6 py-4 font-medium text-slate-600">Table</th>
              <th className="px-6 py-4 font-medium text-slate-600">Covers</th>
              <th className="px-6 py-4 font-medium text-slate-600">Revenue</th>
              <th className="px-6 py-4 font-medium text-slate-600">Duration</th>
              <th className="px-6 py-4 font-medium text-slate-600">Opened</th>
              <th className="px-6 py-4 font-medium text-slate-600">Closed</th>
              <th className="px-6 py-4 font-medium text-slate-600">Waiter</th>
            </tr>
          </thead>
          <tbody>
            {turnovers.map((t: any) => (
              <tr key={t.id} className="border-b border-slate-50 hover:bg-slate-25 transition">
                <td className="px-6 py-4 font-medium text-slate-900">Table {t.tableId.slice(-4)}</td>
                <td className="px-6 py-4 text-slate-600">{t.covers}</td>
                <td className="px-6 py-4 font-medium text-slate-900">${Number(t.revenue).toLocaleString()}</td>
                <td className="px-6 py-4 text-slate-600">{t.durationMinutes} min</td>
                <td className="px-6 py-4 text-slate-600 text-sm">{new Date(t.openedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                <td className="px-6 py-4 text-slate-600 text-sm">
                  {t.closedAt ? new Date(t.closedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                </td>
                <td className="px-6 py-4 text-slate-600">{t.waiterId ? t.waiterId.slice(-4) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function TurnoverChart() {
  return (
    <div className="bg-white rounded-xl border border-slate-100 p-6">
      <h3 className="font-bold text-slate-900 mb-4">Revenue by Hour</h3>
      <div className="h-64 flex items-end gap-2">
        {[12, 15, 28, 45, 60, 75, 90, 65, 40, 25, 15, 8].map((h, i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            <div
              className="w-full bg-amber-500 rounded-t"
              style={{ height: `${(h / 90) * 100}%` }}
            ></div>
            <span className="text-xs text-slate-500">{i + 11}:00</span>
          </div>
        ))}
      </div>
    </div>
  );
}
