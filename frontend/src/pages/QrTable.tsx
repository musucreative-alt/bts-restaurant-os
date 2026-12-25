import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Plus, Store, AlertCircle } from 'lucide-react';
import { api } from '../api';

type Item = { id: string; name: string; description: string; price: number; gstRate: number };

export function QrTable() {
  const { qrToken } = useParams();
  const navigate = useNavigate();
  const [table, setTable] = useState<any>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [cart, setCart] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [added, setAdded] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!qrToken) return;
    Promise.all([
      api.get(`/tables/qr/${qrToken}`).catch(() => null),
      api.get('/cart', undefined),
    ]).then(([t, c]) => {
      if (t) setTable(t);
      if (c) setCart(c);
      api.get(`/menu/items?branchId=${t?.branch?.id}`).then((i: any) => setItems(i)).catch(() => setItems([]));
      setLoading(false);
    }).catch(() => { setError('Unable to load table'); setLoading(false); });
  }, [qrToken]);

  const add = (item: Item) => {
    api.post('/cart/items', { menuItemId: item.id, quantity: 1 }).then(() => {
      setAdded((p) => { const n = new Set(p); n.add(item.id); return n; });
      api.get('/cart', undefined).then((c: any) => setCart(c)).catch(()=>{});
    }).catch(() => {});
  };

  if (loading) return (<div className="max-w-md mx-auto py-10 text-center text-slate-400">Opening table…</div>);
  if (error || !table) return (<div className="max-w-md mx-auto py-10 rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-center"><AlertCircle size={28} className="mx-auto text-red-500 mb-2" /><p className="text-sm text-red-400">{error || 'Table not found'}</p></div>);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="rounded-xl border border-white/10 bg-white/5 p-6">
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="flex items-center gap-2"><Store size={18} className="text-brand-400" /><span className="font-bold text-white">{table.branch.name}</span></div>
            <div className="text-xs text-slate-400">Table {table.tableNumber}</div>
          </div>
          <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded">Table Active</span>
        </div>
        <p className="text-sm text-slate-400">Scan complete. Browse the menu and add items to your cart.</p>
      </div>

      {items.length ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {items.map((it) => (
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
                  disabled={added.has(it.id)}
                  className={`px-3 py-1.5 rounded text-xs font-semibold transition ${added.has(it.id) ? 'bg-brand-500 text-surface' : 'bg-white/5 text-white border border-white/10 hover:bg-white/10'}`}
                >
                  {added.has(it.id) ? 'Added' : (<> <Plus size={14} /> Add</>)}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-slate-400 text-center py-8">No menu items available for this table.</p>
      )}

      {cart && cart.itemCount > 0 && (
        <div className="rounded-xl border border-white/10 bg-white/5 p-6">
          <div className="flex justify-between mb-3"><div className="font-semibold text-white">Cart ({cart.itemCount})</div><div className="font-bold text-brand-400">₹{cart.totals?.total?.toFixed(2) ?? '0.00'}</div></div>
          <button onClick={() => navigate('/checkout')} className="w-full bg-brand-500 text-surface px-5 py-3 rounded-xl font-semibold hover:bg-brand-400">Proceed to Checkout</button>
        </div>
      )}
    </div>
  );
}
