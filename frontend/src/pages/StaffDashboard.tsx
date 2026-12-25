import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';
import { Clock, CheckCircle, XCircle, Truck } from 'lucide-react';

const STEP: Record<string, { label: string; icon: any }> = {
  pending: { label: 'Pending', icon: Clock },
  confirmed: { label: 'Confirmed', icon: CheckCircle },
  preparing: { label: 'Preparing', icon: Truck },
  ready: { label: 'Ready', icon: Truck },
  out_for_delivery: { label: 'Out for Delivery', icon: Truck },
  delivered: { label: 'Delivered', icon: CheckCircle },
  rejected: { label: 'Rejected', icon: XCircle },
};

export function StaffDashboard() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/orders').then((o: any) => setOrders(o)).catch(() => setOrders([])).finally(() => setLoading(false));
  }, []);

  async function act(id: string, action: 'accept' | 'reject', reason?: string) {
    if (action === 'accept') await api.post(`/orders/${id}/accept`, null, user?.id ? undefined : undefined);
    else await api.post(`/orders/${id}/reject`, { reason }, user?.id ? undefined : undefined);
    setOrders(orders.map((o) => o.id === id ? { ...o, status: action === 'accept' ? 'confirmed' : 'rejected' } : o));
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Branch Orders</h1>
        <span className="text-xs text-brand-400 font-mono">Branch: {user?.branchId ?? 'default'}</span>
      </div>
      {loading ? <p className="text-slate-400">Loading…</p> : orders.length === 0 ? (
        <p className="text-slate-400 text-center py-10">No orders for your branch.</p>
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
                  <td className="px-4 py-3 text-right"><span className={`text-xs font-semibold rounded px-2 py-0.5 ${o.status === 'pending' ? 'bg-brand-500/20 text-brand-400' : o.status === 'confirmed' ? 'bg-green-500/20 text-green-400' : 'bg-white/10 text-slate-400'}`}>{STEP[o.status]?.label || o.status}</span></td>
                  <td className="px-4 py-3 text-right">
                    {o.status === 'pending' && (
                      <div className="flex gap-1">
                        <button onClick={() => act(o.id, 'accept')} className="px-2.5 py-1 rounded text-xs bg-green-500/20 text-green-400 border border-green-500/30 hover:bg-green-500/40">Accept</button>
                        <button onClick={() => { const r = window.prompt('Rejection reason:'); if (r !== null) act(o.id, 'reject', r); }} className="px-2.5 py-1 rounded text-xs bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/40">Reject</button>
                      </div>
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
