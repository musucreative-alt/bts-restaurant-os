import { useState, useEffect } from 'react';
import { Star, Wine, ShieldAlert, Clock } from 'lucide-react';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function WineList() {
  const [wines, setWines] = useState<any[]>([]);
  const [branchId, setBranchId] = useState<string>('');
  const [filterType, setFilterType] = useState<string>('all');
  const [sommelierPicks, setSommelierPicks] = useState<any[]>([]);
  const [lowStock, setLowStock] = useState<any[]>([]);

  useEffect(() => {
    setBranchId(localStorage.getItem('restaurant_branch_id') || 'demo-branch');
    loadWines();
  }, []);

  const loadWines = async () => {
    try {
      const [winesRes, picksRes, lowRes] = await Promise.all([
        axios.get(`${API}/api/v1/wine?branchId=${branchId}`),
        axios.get(`${API}/api/v1/wine/sommelier-picks?branchId=${branchId}`),
        axios.get(`${API}/api/v1/wine/low-stock?branchId=${branchId}`),
      ]);
      setWines(winesRes.data);
      setSommelierPicks(picksRes.data);
      setLowStock(lowRes.data);
    } catch (e) {
      console.error('Failed to load wines', e);
    }
  };

  const filtered = wines.filter(w =>
    filterType === 'all' || w.type === filterType
  );

  const typeLabels: Record<string, string> = {
    red: 'Red Wine',
    white: 'White Wine',
    rose: 'Rosé',
    sparkling: 'Sparkling',
    champagne: 'Champagne',
    dessert: 'Dessert Wine',
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-serif font-bold text-slate-900">Wine Cellar</h1>
          <p className="text-slate-600">Sommelier-curated selection & pairings</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={loadWines}
            className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-slate-700 font-medium hover:bg-slate-50 transition"
          >
            <Clock className="w-4 h-4 mr-2" /> Refresh
          </button>
        </div>
      </div>

      {/* Sommelier Picks */}
      {sommelierPicks.length > 0 && (
        <section className="mb-8">
          <h2 className="text-xl font-serif font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Star className="w-5 h-5 text-amber-500" /> Sommelier's Picks
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {sommelierPicks.map((w: any) => (
              <div key={w.id} className="bg-white rounded-xl border border-slate-100 p-5 shadow-sm hover:shadow-md transition">
                <div className="flex items-start gap-3 mb-3">
                  <div className="w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center text-amber-600 font-bold">
                    {w.vintage || '★'}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">{w.name}</h3>
                    <p className="text-xs text-slate-500">{w.producer || ''} {w.vintage ? `· ${w.vintage}` : ''}</p>
                  </div>
                </div>
                <div className="space-y-2 text-sm">
                  <p><span className="font-semibold">Type:</span> {typeLabels[w.type] || w.type}</p>
                  <p><span className="font-semibold">Region:</span> {w.region || '—'}</p>
                  <p><span className="font-semibold">Bottle:</span> ${w.bottlePrice}</p>
                  <p><span className="font-semibold">Glass:</span> ${w.glassPrice}</p>
                  <p><span className="font-semibold">Stock:</span> {w.bottlesInStock} bottles</p>
                  {w.foodPairing && <p><span className="font-semibold">Pairs with:</span> {w.foodPairing}</p>}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Low Stock Alert */}
      {lowStock.length > 0 && (
        <section className="mb-8 bg-amber-50 border border-amber-200 rounded-xl p-6">
          <h2 className="text-lg font-bold text-amber-900 mb-4 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5" /> Low Stock Alert
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {lowStock.map((w: any) => (
              <div key={w.id} className="bg-white/50 rounded-lg p-4">
                <h4 className="font-bold text-amber-900">{w.name}</h4>
                <p className="text-sm text-amber-700">{w.bottlesInStock} left (reorder at {w.reorderPoint})</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Wine List */}
      <section>
        <div className="flex flex-col md:flex-row justify-between items-end gap-4 mb-6">
          <h2 className="text-xl font-serif font-bold text-slate-900">All Wines ({filtered.length})</h2>
          <div className="flex gap-2">
            {Object.entries(typeLabels).map(([type, label]) => (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition ${
                  filterType === type
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((w: any) => (
            <div key={w.id} className="bg-white rounded-xl border border-slate-100 p-5 shadow-sm hover:shadow-md transition group">
              <div className="flex items-start gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
                  <Wine className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-slate-900 group-hover:text-amber-600 transition">{w.name}</h3>
                  <p className="text-xs text-slate-500">{w.producer || ''} {w.vintage ? `· ${w.vintage}` : ''}</p>
                </div>
                <span className="text-xs font-bold bg-amber-100 text-amber-700 px-2 py-1 rounded">
                  {w.isSommelierPick ? 'Sommelier Pick' : typeLabels[w.type]}
                </span>
              </div>
              <div className="space-y-2 text-sm mb-4">
                <p><span className="font-semibold">Region:</span> {w.region || '—'}</p>
                <p><span className="font-semibold">Varietal:</span> {w.varietal || '—'}</p>
                <div className="flex justify-between items-center pt-2 border-t border-slate-50">
                  <span className="font-bold text-slate-900">${w.bottlePrice}</span>
                  <span className="text-sm text-slate-500">Glass: ${w.glassPrice}</span>
                </div>
                <p className="text-xs text-slate-400">{w.tastingNotes || 'No tasting notes available'}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export function WineStats() {
  const [stats, setStats] = useState({ total: 0, byType: {}, avgPrice: 0 });
  useEffect(() => {
    setStats({ total: 24, byType: { red: 10, white: 8, sparkling: 4, champagne: 2 }, avgPrice: 85 });
  }, []);
  return (
    <div className="bg-white rounded-xl border border-slate-100 p-6">
      <h3 className="font-bold text-slate-900 mb-4">Wine Analytics</h3>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <div className="text-2xl font-bold text-slate-900">{stats.total}</div>
          <div className="text-sm text-slate-500">Total Bottles</div>
        </div>
        <div>
          <div className="text-2xl font-bold text-amber-600">${stats.avgPrice}</div>
          <div className="text-sm text-slate-500">Avg Bottle Price</div>
        </div>
      </div>
    </div>
  );
}
