import { ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Home } from './pages/Home';
import { Menu } from './pages/Menu';
import { QrTable } from './pages/QrTable';
import { Cart } from './pages/Cart';
import { Checkout } from './pages/Checkout';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { OrderTracking } from './pages/OrderTracking';
import { StaffDashboard } from './pages/StaffDashboard';
import { DeliveryDashboard } from './pages/DeliveryDashboard';
import { Admin } from './pages/Admin';
import WineList from './pages/WineList';
import VipGuests from './pages/VipGuests';
import TurnoverReport from './pages/TurnoverReport';
import Feedback from './pages/Feedback';

function RequireAuth({ children, roles }: { children: ReactNode; roles?: string[] }) {
  const { user, token, loading } = useAuth();
  if (loading) return null;
  if (!token) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user?.role ?? '')) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export function AppInner() {
  return (
    <>
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 py-6 relative overflow-hidden">
        {/* BTS Watermark */}
        <div className="absolute inset-0 pointer-events-none select-none opacity-10">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rotate-[-25deg] text-9xl font-black text-purple-900/5">BTS</div>
          <div className="absolute top-1/4 left-3/4 -translate-x-1/2 -translate-y-1/2 rotate-[-25deg] text-7xl font-black text-purple-900/3">BTS</div>
          <div className="absolute bottom-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 rotate-[-25deg] text-7xl font-black text-purple-900/3">BTS</div>
        </div>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/menu" element={<Menu />} />
          <Route path="/qr-table/:qrToken" element={<QrTable />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<RequireAuth><Checkout /></RequireAuth>} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/track" element={<OrderTracking />} />
          <Route path="/track/:orderNumber" element={<OrderTracking />} />
          <Route path="/staff" element={<RequireAuth roles={['staff','admin']}><StaffDashboard /></RequireAuth>} />
          <Route path="/delivery" element={<RequireAuth roles={['delivery_partner','admin']}><DeliveryDashboard /></RequireAuth>} />
          <Route path="/admin" element={<RequireAuth roles={['admin']}><Admin /></RequireAuth>} />
          <Route path="/wine" element={<RequireAuth roles={['admin','owner','manager','waiter','somelier']}><WineList /></RequireAuth>} />
          <Route path="/vip" element={<RequireAuth roles={['admin','owner','manager','waiter']}><VipGuests /></RequireAuth>} />
          <Route path="/turnover" element={<RequireAuth roles={['admin','owner','manager','accountant']}><TurnoverReport /></RequireAuth>} />
          <Route path="/feedback" element={<Feedback />} />
        </Routes>
      </main>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppInner />
      </BrowserRouter>
    </AuthProvider>
  );
}
