import { useEffect, useState } from 'react';
import { api } from '../api';
import { FileText, Hash } from 'lucide-react';

export function Admin() {
  const [settings, setSettings] = useState({ prefix: 'INV', padding: 4, nextNumber: 1 });
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    api.get('/invoices/settings').then((s: any) => setSettings(s)).catch(() => {});
    api.get('/orders').then((o: any) => setOrders(o.filter((x: any) => x.invoiceGenerated))).catch(() => setOrders([])).finally(() => setLoading(false));
  }, []);

  async function update() {
    setLoading(true);
    try {
      await api.post('/invoices/settings', settings);
      setMsg('Invoice numbering updated.');
    } catch { setMsg('Failed to update settings.'); } finally { setLoading(false); }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Admin — GST Invoice Settings</h1>
        <span className="text-xs text-brand-400 font-mono">Configurable invoice numbering</span>
      </div>
      {msg && <div className="rounded-lg border border-brand-500/30 bg-brand-500/10 p-3 text-brand-300 text-sm">{msg}</div>}
      <div className="rounded-xl border border-white/10 bg-white/5 p-6">
        <h2 className="text-lg font-bold text-white mb-4"><FileText size={20} /> Invoice Numbering</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Prefix</label>
            <input value={settings.prefix} onChange={(e)=>setSettings({...settings, prefix:e.target.value})} className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-white focus:outline-none" />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Padding</label>
            <input type="number" value={settings.padding} onChange={(e)=>setSettings({...settings, padding:Number(e.target.value)||1})} className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-white focus:outline-none" />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Next number</label>
            <input type="number" value={settings.nextNumber} onChange={(e)=>setSettings({...settings, nextNumber:Number(e.target.value)||1})} className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-white focus:outline-none" />
          </div>
        </div>
        <button onClick={update} disabled={loading} className="bg-brand-500 text-surface px-5 py-2.5 rounded-lg font-semibold disabled:opacity-50 hover:bg-brand-400"><Hash size={16} /> Save Numbering</button>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/5">
        <h2 className="text-lg font-bold text-white p-6 border-b border-white/5">Generated Invoices</h2>
        {loading ? <p className="text-slate-400 py-10 text-center">Loading…</p> : orders.length === 0 ? (
          <p className="text-slate-400 text-center py-10">No invoices generated yet.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead><tr className="text-slate-400"><th className="px-4 py-3">Invoice</th><th className="px-4 py-3">Order</th><th className="px-4 py-3 text-right">Total</th><th className="px-4 py-3 text-right">Action</th></tr></thead>
            <tbody className="divide-y divide-white/5">
              {orders.map((o) => (
                <tr key={o.id} className="text-white">
                  <td className="px-4 py-3 font-mono">{o.invoiceNumber}</td>
                  <td className="px-4 py-3 font-mono">{o.orderNumber}</td>
                  <td className="px-4 py-3 text-right">₹{Number(o.totalAmount).toFixed(2)}</td>
                  <td className="px-4 py-3 text-right"><a href={`/api/invoices/${o.id}/pdf`} target="_blank" rel="noreferrer" className="text-brand-400 text-xs underline">Download PDF</a></td>
                </tr>
              ))}
            </tbody>
          </table>
      )}
    </div>
  </div>
  );
}
