import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('customer');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login: doLogin } = useAuth();
  const navigate = useNavigate();

  async function handle(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      await doLogin(email, password);
      navigate('/');
    } catch (e: any) {
      setError(e.data?.error || 'Login failed');
    } finally { setLoading(false); }
  }

  return (
    <div className="max-w-md mx-auto py-10">
      <div className="rounded-xl border border-white/10 bg-white/5 p-8">
        <div className="flex items-center gap-2 mb-6">
          <div className="h-8 w-8 rounded bg-brand-500 flex items-center justify-center text-surface font-bold">R</div>
          <h2 className="text-xl font-bold text-white">Sign in</h2>
        </div>
        {error && <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-red-400 text-sm">{error}</div>}
        <form onSubmit={handle} className="space-y-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Email</label>
            <input type="email" value={email} onChange={(e)=>setEmail(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-white focus:outline-none focus:border-brand-400" required />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Password</label>
            <input type="password" value={password} onChange={(e)=>setPassword(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-white focus:outline-none focus:border-brand-400" required />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Role</label>
            <select value={role} onChange={(e)=>setRole(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-white focus:outline-none">
              <option value="customer">Customer</option>
              <option value="staff">Staff</option>
              <option value="delivery_partner">Delivery Partner</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <button type="submit" disabled={loading} className="w-full bg-brand-500 text-surface px-4 py-3 rounded-xl font-semibold disabled:opacity-50 hover:bg-brand-400 flex items-center justify-center gap-2">
            <ArrowRight size={16} /> Sign in
          </button>
        </form>
        <p className="mt-6 text-xs text-slate-400 text-center">Demo accounts: admin@example.com / Admin@123 · staff@example.com / Staff@123 · partner@example.com / Partner@123 · customer@example.com / Customer@123</p>
      </div>
      <p className="text-center text-sm text-slate-400 mt-6">New to BTS? <Link to="/register" className="text-brand-400 hover:underline">Create an account</Link></p>
    </div>
  );
}
