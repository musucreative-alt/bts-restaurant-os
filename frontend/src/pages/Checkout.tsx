import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CreditCard } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

type OrderType = 'delivery' | 'pickup' | 'dine_in' | 'qr_table';
type PaymentMode = 'upi' | 'qr' | 'cash' | 'card' | 'bank_transfer' | 'online';

const OT_LABEL: Record<OrderType, string> = {
  delivery: 'Delivery', pickup: 'Pickup', dine_in: 'Dine-in', qr_table: 'QR Table',
};
const PM_LABEL: Record<PaymentMode, string> = {
  upi: 'UPI', qr: 'QR Payment', cash: 'Cash', card: 'Card', bank_transfer: 'Bank Transfer', online: 'Online (Card/UPI)',
};

export function Checkout() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [branchId, setBranchId] = useState<string>(user?.branchId ?? '');
  const [orderType, setOrderType] = useState<OrderType>('delivery');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('online');
  const [customerName, setCustomerName] = useState(user?.name ?? '');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  async function placeOrder() {
    setError(''); setLoading(true);
    try {
      const res: any = await api.post('/orders', {
        orderType, paymentMode, customerName, customerPhone,
        deliveryAddress: orderType === 'delivery' ? deliveryAddress : undefined,
        branchId,
      }, user?.id ? undefined : undefined);
      setSuccess(true);
      setTimeout(() => navigate(`/track/${res.orderNumber}`), 400);
    } catch (e: any) {
      setError(e.data?.error || 'Checkout failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-2">
        <Link to="/cart" className="text-sm text-brand-400 hover:underline"><CreditCard size={16} /> Back to cart</Link>
      </div>
      {error && <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-red-400 text-sm">{error}</div>}
      {success && <div className="rounded-lg border border-green-500/30 bg-green-500/10 p-3 text-green-400 text-sm">Order placed successfully!</div>}
      <div className="rounded-xl border border-white/10 bg-white/5 p-6">
        <h2 className="text-xl font-bold text-white mb-4">Checkout</h2>
        {!user && (
          <div className="mb-4 p-3 rounded bg-blue-500/10 border border-blue-500/30 text-blue-200 text-sm">
            Continue as guest, or <Link to="/login" className="underline">sign in</Link> to link the order to your account.
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Branch <span className="text-red-500">*</span></label>
            <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-white focus:outline-none">
              <option value="">Select branch</option>
              <option value="b1">Main Branch</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Order type <span className="text-red-500">*</span></label>
            <select value={orderType} onChange={(e) => setOrderType(e.target.value as OrderType)} className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-white focus:outline-none">
              {['delivery', 'pickup', 'dine_in', 'qr_table'].map((ot) => (
                <option key={ot} value={ot}>{OT_LABEL[ot as OrderType]}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Customer name</label>
            <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-white focus:outline-none" />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Phone</label>
            <input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-white focus:outline-none" />
          </div>
        </div>
        {orderType === 'delivery' && (
          <div className="mb-4">
            <label className="block text-xs text-slate-400 mb-1">Delivery address <span className="text-red-500">*</span></label>
            <input value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-white focus:outline-none" />
          </div>
        )}
        <div className="mb-4">
          <label className="block text-xs text-slate-400 mb-1">Payment mode</label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {['upi', 'qr', 'cash', 'card', 'bank_transfer', 'online'].map((pm) => (
              <button key={pm} onClick={() => setPaymentMode(pm as PaymentMode)} className={`px-3 py-2 rounded text-xs font-medium transition ${
                paymentMode === pm ? 'bg-brand-500 text-surface border-brand-500' : 'bg-white/5 text-white/70 border-white/10 hover:bg-white/10'
              }`}>{PM_LABEL[pm as PaymentMode]}</button>
            ))}
          </div>
        </div>
        <button onClick={placeOrder} disabled={loading || !branchId} className="w-full bg-brand-500 text-surface px-6 py-3 rounded-xl font-semibold disabled:opacity-50 hover:bg-brand-400">
          {loading ? 'Placing order…' : 'Place Order'}
        </button>
      </div>
    </div>
  );
}
