import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

type CartItem = { id: string; name: string; price: number; quantity: number; gstRate: number };

export function Cart() {
  const { user } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [totals, setTotals] = useState({ subtotal: 0, gst: 0, total: 0, itemCount: 0 });

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const cart: any = await api.get('/cart', user?.id ? undefined : undefined);
      setItems(cart.items || []);
      setTotals(cart.totals || { subtotal: 0, gst: 0, total: 0, itemCount: 0 });
    } catch { setItems([]); setTotals({ subtotal: 0, gst: 0, total: 0, itemCount: 0 }); }
  }

  async function changeQty(id: string, delta: number) {
    const item = items.find((i) => i.id === id);
    if (!item) return;
    const qty = Math.max(0, item.quantity + delta);
    if (qty === 0) {
      await api.delete(`/cart/items/${id}`, user?.id ? undefined : undefined);
    } else {
      await api.patch(`/cart/items/${id}`, { quantity: qty }, user?.id ? undefined : undefined);
    }
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Link to="/menu" className="text-sm text-brand-400 hover:underline"><ChevronLeft size={16} /> Continue shopping</Link>
      </div>
      {items.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-white/5 p-12 text-center">
          <p className="text-slate-400">Your cart is empty.</p>
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <table className="w-full text-left">
              <thead><tr><th className="pb-2 text-slate-400 text-sm">Item</th><th className="pb-2 text-slate-400 text-sm text-right">Price</th><th className="pb-2 text-slate-400 text-right">Qty</th><th className="pb-2 text-slate-400 text-right">Amount</th></tr></thead>
              <tbody className="divide-y divide-white/5">
                {items.map((it) => (
                  <tr key={it.id} className="text-sm">
                    <td className="py-3 text-white">{it.name}</td>
                    <td className="py-3 text-right text-white">₹{it.price.toFixed(2)}</td>
                    <td className="py-3 text-right">
                      <button onClick={() => changeQty(it.id, -1)} className="px-2 py-1 rounded border border-white/20 text-white/70">−</button>
                      <span className="mx-1 text-white">{it.quantity}</span>
                      <button onClick={() => changeQty(it.id, 1)} className="px-2 py-1 rounded border border-white/20 text-white/70">+</button>
                    </td>
                    <td className="py-3 text-right text-white">₹{(it.price * it.quantity).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-6">
            <div className="flex justify-between mb-2"><span className="text-slate-300">Subtotal</span><span className="font-mono text-white">₹{totals.subtotal.toFixed(2)}</span></div>
            <div className="flex justify-between mb-2"><span className="text-slate-300">GST</span><span className="font-mono text-white">₹{totals.gst.toFixed(2)}</span></div>
            <div className="flex justify-between mb-4"><span className="font-semibold text-white">Total</span><span className="font-bold text-brand-400">₹{totals.total.toFixed(2)}</span></div>
            <Link to="/checkout" className="block w-full text-center bg-brand-500 text-surface px-5 py-3 rounded-xl font-semibold hover:bg-brand-400">Proceed to Checkout</Link>
          </div>
        </>
      )}
    </div>
  );
}
