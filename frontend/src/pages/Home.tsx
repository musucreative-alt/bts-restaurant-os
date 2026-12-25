import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, Smartphone, Store, QrCode, ShieldCheck } from 'lucide-react';
import { api } from '../api';

export function Home() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/menu/items').then((i: any) => setItems(i.slice(0, 6))).catch(() => setItems([]));
    setLoading(false);
  }, []);

  const handleQr = (e: React.FormEvent) => {
    e.preventDefault();
    const token = (e.target as any).elements.namedItem('qrToken')?.value;
    if (token) navigate(`/qr-table/${token}`);
  };

  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-brand-900/30 border border-white/10 p-8 md:p-12">
        <div className="max-w-2xl">
          <h1 className="text-3xl md:text-5xl font-bold text-white tracking-tight">BTS</h1>
          <p className="mt-4 text-slate-300 text-lg">Digital menu, QR table ordering, and online payments — Razorpay & Cashfree, server-side verified.</p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <Link to="/menu" className="flex-1 bg-brand-500 text-surface px-6 py-3 rounded-xl font-semibold hover:bg-brand-400">Browse Menu</Link>
            <button onClick={() => navigate('/cart')} className="flex-1 text-white px-6 py-3 rounded-xl border border-white/20 font-semibold hover:bg-white/10">Cart</button>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-white flex items-center gap-2"><Menu size={20} /> Digital Menu</h2>
        {loading ? (
          <p className="text-slate-400">Loading menu…</p>
        ) : items.length ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {items.map((it: any) => (
              <div key={it.id} className="rounded-xl border border-white/10 bg-white/5 p-4">
                <div className="text-brand-400 font-semibold">{it.name}</div>
                <div className="text-xs text-slate-400">{it.description}</div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="font-bold">₹{Number(it.price).toFixed(2)}</span>
                  <span className="text-xs text-slate-500">GST {it.gstRate}%</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-slate-400">No menu items available.</p>
        )}
      </section>

      <section className="rounded-xl border border-white/10 bg-white/5 p-6">
        <h2 className="text-lg font-semibold text-white mb-4"><QrCode size={20} /> QR Table Ordering</h2>
        <p className="text-sm text-slate-400 mb-4">Scan the QR code on your table, or enter the table token to open the table menu and order.</p>
        <form onSubmit={handleQr} className="flex flex-col sm:flex-row gap-3">
          <input name="qrToken" placeholder="Table token (e.g. qr-table-abc123)" className="flex-1 bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-brand-400" />
          <button className="bg-brand-500 text-surface px-6 py-2 rounded-lg font-semibold hover:bg-brand-400">Open Table</button>
        </form>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {[ {icon: Store, title: 'Multi-branch', text: 'Online ordering scoped to your selected branch.'}, {icon: Smartphone, title: 'Mobile-first', text: 'Order, pay, and track from any device.'}, {icon: ShieldCheck, title: 'Secure payments', text: 'Server-side webhook verification for Razorpay & Cashfree.'} ].map((f) => (
          <div key={f.title} className="rounded-xl border border-white/10 bg-white/5 p-5">
            <div className="h-9 w-9 rounded bg-brand-500/20 flex items-center justify-center text-brand-400 mb-3"><f.icon size={20} /></div>
            <h3 className="font-semibold text-white">{f.title}</h3>
            <p className="text-xs text-slate-400 mt-1">{f.text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
