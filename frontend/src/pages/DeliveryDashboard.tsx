import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';

export function DeliveryDashboard() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/delivery/my-deliveries').then((o: any) => setOrders(o)).catch(() => setOrders([])).finally(() => setLoading(false));
  }, []);

  async function setStatus(id: string, status: 'out_for_delivery' | 'delivered') {
    await api.patch(`/orders/${id}/status`, { status }, user?.id ? undefined : undefined);
    setOrders(orders.map((o) => o.id === id ? { ...o, status } : o));
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">My Deliveries</h1>
        <span className="text-xs text-brand-400 font-mono">Only deliveries assigned to you</span>
      </div>
      {loading ? <p className="text-slate-400">Loading…</p> : orders.length === 0 ? (
        <p className="text-slate-400 text-center py-10">No deliveries assigned to you.</p>
      ) : (
        <div className="rounded-xl border border-white/10 bg-white/5">
          <table className="w-full text-left">
            <thead><tr className="text-slate-400 text-xs"><th className="pb-3 px-4">Order</th><th className="pb-3 px-4">Customer</th><th className="pb-3 px-4 text-right">Total</th><th className="pb-3 px-4 text-right">Status</th><th className="pb-3 px-4 text-right">Action</th></tr></thead>
            <tbody className="divide-y divide-white/5">
              {orders.map((o) => (
                <tr key={o.id} className="text-sm">
                  <td className="px-4 py-3 text-white font-mono">{o.orderNumber}</td>
                  <td className="px-4 py-3 text-white">{o.customerName || 'Guest'}</td>
                  <td className="px-4 py-3 text-right text-white">₹{Number(o.totalAmount).toFixed(2)}</td>
                  <td className="px-4 py-3 text-right"><span className={`text-xs font-semibold rounded px-2 py-0.5 ${o.status === 'out_for_delivery' ? 'bg-brand-500/20 text-brand-400' : o.status === 'delivered' ? 'bg-green-500/20 text-green-400' : 'bg-white/10 text-slate-400'}`}>{o.status.replace('_',' ')}</span></td>
                  <td className="px-4 py-3 text-right">
                    {o.status === 'pending' || o.status === 'confirmed' ? (
                      <button onClick={() => setStatus(o.id, 'out_for_delivery')} className="px-2.5 py-1 rounded text-xs bg-brand-500/20 text-brand-400 border border-brand-500/30 hover:bg-brand-500/40">Mark Out for Delivery</button>
                    ) : o.status === 'out_for_delivery' ? (
                      <button onClick={() => setStatus(o.id, 'delivered')} className="px-2.5 py-1 rounded text-xs bg-green-500/20 text-green-400 border border-green-500/30 hover:bg-green-500/40">Mark Delivered</button>
                    ) : (
                      <span className="text-xs text-slate-500">Completed</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
