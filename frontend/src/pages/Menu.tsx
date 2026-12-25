import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, ShoppingCart } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

type Item = { id: string; name: string; description: string; price: number; gstRate: number };

export function Menu() {
  useAuth();
  const [branches, setBranches] = useState<any[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [branchId, setBranchId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [added, setAdded] = useState<Set<string>>(new Set());

  useEffect(() => {
    api.get('/branches?online=true').then((b: any) => {
      setBranches(b);
      if (!branchId && b[0]) setBranchId(b[0].id);
    }).catch(() => setBranches([]));
  }, [branchId]);

  useEffect(() => {
    if (!branchId) return;
    api.get(`/menu/items?branchId=${branchId}`).then((i: any) => { setItems(i); setLoading(false); }).catch(() => { setItems([]); setLoading(false); });
  }, [branchId]);

  const add = (item: Item) => {
    api.post('/cart/items', { menuItemId: item.id, quantity: 1 }).then(() => {
      setAdded((prev) => { const n = new Set(prev); n.add(item.id); return n; });
      api.get('/cart', undefined).then(() => { }).catch(() => { });
    }).catch(() => {});
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold text-white">Digital Menu</h1>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-300">Branch</label>
          <select
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            className="bg-white/5 border border-white/10 text-white rounded px-3 py-1.5 text-sm focus:outline-none"
          >
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </div>
        <Link to="/cart" className="flex items-center gap-2 text-white/90 hover:text-brand-400"><ShoppingCart size={18} /> Cart</Link>
      </div>

      {loading ? (
        <p className="text-slate-400">Loading…</p>
      ) : items.length ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((it) => {
            const inCart = added.has(it.id);
            return (
              <div key={it.id} className="rounded-xl border border-white/10 bg-white/5 p-4 flex flex-col">
                <div className="flex justify-between items-start mb-2">
                  <div className="font-bold text-white">{it.name}</div>
                  <span className="text-xs font-bold text-brand-400">₹{it.price.toFixed(2)}</span>
                </div>
                <p className="text-xs text-slate-400 mb-3 line-clamp-2">{it.description}</p>
                <div className="mt-auto pt-3 border-t border-white/5 flex items-center justify-between">
                  <span className="text-xs text-slate-500">GST {it.gstRate}%</span>
                  <button
                    onClick={() => add(it)}
                    disabled={inCart}
                    className={`ml-2 px-3 py-1.5 rounded text-xs font-semibold transition ${
                      inCart ? 'bg-brand-500 text-surface' : 'bg-white/5 text-white border border-white/10 hover:bg-white/10'
                    }`}
                  >
                    {inCart ? 'Added' : (<> <Plus size={14} /> Add</>)}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-slate-400">No items for this branch.</p>
      )}
    </div>
  );
}
