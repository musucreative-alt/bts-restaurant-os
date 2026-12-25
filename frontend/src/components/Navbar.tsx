import { Link, useLocation } from 'react-router-dom';
import { Menu, LogOut, Building2, Truck, MapPin } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const nav = [
    { to: '/', label: 'Home', icon: Building2 },
    { to: '/menu', label: 'Menu', icon: Menu },
    { to: '/cart', label: 'Cart', icon: Truck },
    { to: '/track', label: 'Track Order', icon: MapPin },
  ];
  return (
    <nav className="sticky top-0 z-50 border-b border-white/10 bg-surface/90 backdrop-blur">
      <div className="max-w-7xl mx-auto px-4 h-12 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <div className="h-6 w-6 rounded bg-brand-500 flex items-center justify-center text-surface font-bold text-xs">R</div>
          <span className="font-semibold text-brand-400">BTS</span>
        </Link>
        <div className="hidden md:flex items-center gap-6">
          {nav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className={`text-sm font-medium transition ${
                location.pathname === n.to ? 'text-brand-400' : 'text-slate-300 hover:text-white'
              }`}
            >
              <n.icon size={16} /> {n.label}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-3">
          {user ? (
            <>
              <button onClick={logout} className="text-xs text-white/70 hover:text-white px-3 py-2 rounded border border-white/10">
                <LogOut size={14} /> Sign out
              </button>
              <span className="text-xs bg-white/10 text-white px-2.5 py-1 rounded">{user.role}</span>
            </>
          ) : (
            <>
              <Link to="/login" className="text-xs text-white/70 hover:text-white px-3 py-2 rounded border border-white/10">Sign in</Link>
              <Link to="/register" className="text-xs text-white bg-brand-600 px-3 py-2 rounded hover:bg-brand-500">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
