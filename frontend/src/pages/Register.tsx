import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Register() {
  const [form, setForm] = useState({ email: '', password: '', name: '', role: 'customer' as string, branchId: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { register: doRegister } = useAuth();
  const navigate = useNavigate();

  async function handle(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      await doRegister(form);
      navigate('/');
    } catch (e: any) {
      setError(e.data?.error || 'Registration failed');
    } finally { setLoading(false); }
  }

  return (
    <div className="max-w-md mx-auto py-10">
      <div className="rounded-xl border border-white/10 bg-white/5 p-8">
        <div className="flex items-center gap-2 mb-6">
          <div className="h-8 w-8 rounded bg-brand-500 flex items-center justify-center text-surface font-bold">R</div>
          <h2 className="text-xl font-bold text-white">Create account</h2>
        </div>
        {error && <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-red-400 text-sm">{error}</div>}
        <form onSubmit={handle} className="space-y-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Full name</label>
            <input value={form.name} onChange={(e)=>setForm({...form, name:e.target.value})} className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-white focus:outline-none" required />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Email</label>
            <input value={form.email} onChange={(e)=>setForm({...form, email:e.target.value})} className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-white focus:outline-none" required />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Password</label>
            <input value={form.password} onChange={(e)=>setForm({...form, password:e.target.value})} className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-white focus:outline-none" required />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Role</label>
            <select value={form.role} onChange={(e)=>setForm({...form, role:e.target.value})} className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-white focus:outline-none">
              <option value="customer">Customer</option>
              <option value="staff">Staff</option>
              <option value="delivery_partner">Delivery Partner</option>
            </select>
          </div>
          {form.role === 'staff' && (
            <div>
              <label className="block text-xs text-slate-400 mb-1">Branch ID (optional)</label>
              <input value={form.branchId} onChange={(e)=>setForm({...form, branchId:e.target.value})} className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-white focus:outline-none" placeholder="leave blank for default" />
            </div>
          )}
          <button type="submit" disabled={loading} className="w-full bg-brand-500 text-surface px-4 py-3 rounded-xl font-semibold disabled:opacity-50 hover:bg-brand-400">Create account</button>
        </form>
        <p className="mt-6 text-xs text-slate-400 text-center">Already have an account? <Link to="/login" className="text-brand-400 hover:underline">Sign in</Link></p>
      </div>
    </div>
  );
}
