import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Loader2, CheckCircle, Truck, XCircle } from 'lucide-react';
import { api } from '../api';

const STATUS_STEP: Record<string, { label: string; icon: any }> = {
  pending: { label: 'Order Received', icon: Loader2 },
  confirmed: { label: 'Confirmed', icon: CheckCircle },
  preparing: { label: 'Preparing', icon: Truck },
  ready: { label: 'Ready for Pickup', icon: Truck },
  out_for_delivery: { label: 'Out for Delivery', icon: Truck },
  delivered: { label: 'Delivered', icon: CheckCircle },
  cancelled: { label: 'Cancelled', icon: XCircle },
  rejected: { label: 'Rejected', icon: XCircle },
};

export function OrderTracking() {
  const { orderNumber } = useParams();
  const [manual, setManual] = useState('');
  const [order, setOrder] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (orderNumber) load(orderNumber);
  }, [orderNumber]);

  async function load(no: string) {
    setError('');
    try {
      const o: any = await api.get(`/orders/track/${encodeURIComponent(no)}`);
      setOrder(o);
    } catch (e: any) {
      setError(e.data?.error || 'Order not found');
      setOrder(null);
    }
  }

  const steps = ['pending','confirmed','preparing','ready','out_for_delivery','delivered'];
  const current = order?.status ? steps.indexOf(order.status) : -1;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-white">Order Tracking</h1>
        <div className="flex gap-2">
          <input value={manual} onChange={(e)=>setManual(e.target.value)} placeholder="Order number" className="bg-white/5 border border-white/10 rounded px-3 py-2 text-white text-sm focus:outline-none" />
          <button onClick={() => { if (manual) load(manual); }} className="px-4 py-2 bg-brand-500 text-surface rounded text-sm font-semibold hover:bg-brand-400">Track</button>
        </div>
      </div>
      {error && <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-red-400 text-sm">{error}</div>}
      {!order ? (
        <p className="text-slate-400 text-center py-10">Enter an order number to track it.</p>
      ) : (
        <div className="rounded-xl border border-white/10 bg-white/5 p-6">
          <div className="flex justify-between items-start mb-4">
            <div>
              <div className="text-xs text-slate-400 uppercase tracking-wider">Order #{order.orderNumber}</div>
              <div className="text-lg font-bold text-white">{order.customerName || 'Guest'}</div>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-400">Total</div>
              <div className="font-bold text-brand-400">₹{Number(order.totalAmount || 0).toFixed(2)}</div>
            </div>
          </div>
          <div className="flex items-center gap-2 mb-6">
            {steps.map((s) => {
              const Icon = STATUS_STEP[s].icon;
              return (
              <div key={s} className="flex flex-col items-center gap-1 relative">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition z-10 ${
                  current >= steps.indexOf(s) ? 'bg-brand-500 text-surface' : 'bg-white/10 text-slate-500 border border-white/10'
                }`}>
                  {current >= steps.indexOf(s) ? <CheckCircle size={14} /> : <Icon size={14} />}
                </div>
                <span className={`text-xs font-medium ${current >= steps.indexOf(s) ? 'text-brand-400' : 'text-slate-500'}`}>{STATUS_STEP[s].label}</span>
                {s !== 'delivered' && <div className="absolute -top-2 left-1/2 w-px h-4 bg-white/10" />}
              </div>
              )
            })
          }
          </div>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div><div className="text-slate-400 text-xs">Payment</div><div className="text-white font-mono">{order.paymentMode} · {order.paymentStatus}</div></div>
            <div><div className="text-slate-400 text-xs">Type</div><div className="text-white">{order.orderType}</div></div>
            <div><div className="text-slate-400 text-xs">Updated</div><div className="text-white text-xs font-mono">{new Date(order.updatedAt).toLocaleString()}</div></div>
            <div><div className="text-slate-400 text-xs">Status</div><div className="text-white font-semibold capitalize">{order.status.replace('_',' ')}</div></div>
          </div>
        </div>
      )}
    </div>
  );
}
