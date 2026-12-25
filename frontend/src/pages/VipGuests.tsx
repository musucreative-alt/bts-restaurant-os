import { useState, useEffect } from 'react';
import { Users, Search } from 'lucide-react';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const tierColors: Record<string, string> = {
  silver: 'bg-slate-100 text-slate-700',
  gold: 'bg-amber-100 text-amber-700',
  platinum: 'bg-emerald-100 text-emerald-700',
  black: 'bg-slate-900 text-white',
};

export default function VipGuests() {
  const [vips, setVips] = useState<any[]>([]);
  const [branchId, setBranchId] = useState<string>('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    setBranchId(localStorage.getItem('restaurant_branch_id') || 'demo-branch');
    loadVips();
  }, []);

  const loadVips = async () => {
    try {
      const res = await axios.get(`${API}/api/v1/vip?branchId=${branchId}`);
      setVips(res.data);
    } catch (e) {
      console.error('Failed to load VIPs', e);
    }
  };

  const filtered = vips.filter(v =>
    v.firstName.toLowerCase().includes(search.toLowerCase()) ||
    v.lastName.toLowerCase().includes(search.toLowerCase()) ||
    v.email.toLowerCase().includes(search.toLowerCase())
  );

  const totalSpend = filtered.reduce((sum, v) => sum + Number(v.lifetimeSpend), 0);
  const totalVisits = filtered.reduce((sum, v) => sum + Number(v.visitCount), 0);

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-serif font-bold text-slate-900">VIP Guests</h1>
          <p className="text-slate-600">Guest relationship management & loyalty</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-xl border border-slate-100 p-6">
          <div className="text-sm font-medium text-slate-500">Total VIPs</div>
          <div className="text-2xl font-bold text-slate-900">{filtered.length}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-100 p-6">
          <div className="text-sm font-medium text-slate-500">Lifetime Spend</div>
          <div className="text-2xl font-bold text-slate-900">${totalSpend.toLocaleString()}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-100 p-6">
          <div className="text-sm font-medium text-slate-500">Total Visits</div>
          <div className="text-2xl font-bold text-slate-900">{totalVisits}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-100 p-6">
          <div className="text-sm font-medium text-slate-500">Avg Spend per Guest</div>
          <div className="text-2xl font-bold text-slate-900">
            ${filtered.length ? (totalSpend / filtered.length).toLocaleString(undefined, { minimumFractionDigits: 0 }) : 0}
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search guests by name or email..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent outline-none"
          />
        </div>
      </div>

      {/* Guest List */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-slate-100">
              <th className="px-6 py-4 font-medium text-slate-600">Guest</th>
              <th className="px-6 py-4 font-medium text-slate-600">Tier</th>
              <th className="px-6 py-4 font-medium text-slate-600">Spend</th>
              <th className="px-6 py-4 font-medium text-slate-600">Visits</th>
              <th className="px-6 py-4 font-medium text-slate-600">Last Visit</th>
              <th className="px-6 py-4 font-medium text-slate-600">Preferences</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(v => (
              <tr key={v.id} className="border-b border-slate-50 hover:bg-slate-25 transition">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center">
                      <Users className="w-4 h-4 text-slate-500" />
                    </div>
                    <div>
                      <div className="font-medium text-slate-900">{v.firstName} {v.lastName}</div>
                      <div className="text-sm text-slate-500">{v.email}</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${tierColors[v.tier]}`}>
                    {v.tier.charAt(0).toUpperCase() + v.tier.slice(1)}
                  </span>
                </td>
                <td className="px-6 py-4 font-medium text-slate-900">${Number(v.lifetimeSpend).toLocaleString()}</td>
                <td className="px-6 py-4 text-slate-600">{v.visitCount}</td>
                <td className="px-6 py-4 text-slate-600">
                  {v.lastVisit ? new Date(v.lastVisit).toLocaleDateString() : '—'}
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-1">
                    {v.favoriteWine && (
                      <span className="text-xs bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded" title="Favorite Wine">
                        🍷 {v.favoriteWine}
                      </span>
                    )}
                    {v.dietaryRestrictions && (
                      <span className="text-xs bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded" title="Dietary">
                        {v.dietaryRestrictions}
                      </span>
                    )}
                    {v.allergies && (
                      <span className="text-xs bg-rose-50 text-rose-700 px-1.5 py-0.5 rounded" title="Allergies">
                        ⚠ {v.allergies}
                      </span>
                    )}
                    {!v.favoriteWine && !v.dietaryRestrictions && !v.allergies && (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function VipStats() {
  const [tierCounts, setTierCounts] = useState({ silver: 0, gold: 0, platinum: 0, black: 0 });
  useEffect(() => {
    setTierCounts({ silver: 12, gold: 6, platinum: 3, black: 1 });
  }, []);
  return (
    <div className="bg-white rounded-xl border border-slate-100 p-6">
      <h3 className="font-bold text-slate-900 mb-4">Guest Tiers</h3>
      <div className="space-y-3">
        {Object.entries(tierCounts).map(([tier, count]) => (
          <div key={tier} className="flex items-center justify-between">
            <span className="text-sm text-slate-600">{tier.charAt(0).toUpperCase() + tier.slice(1)}</span>
            <span className={`text-sm font-medium ${tierColors[tier]}`}>{count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
