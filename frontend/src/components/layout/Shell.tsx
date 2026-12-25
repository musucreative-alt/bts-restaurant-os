import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Menu,
  X,
  Layout,
  DollarSign,
  Table as TableIcon,
  Utensils,
  Package,
  BarChart3,
  Settings as SettingsIcon,
  Wifi,
  WifiOff,
} from "lucide-react";
import { cn } from "../../lib/cn";

const NAV = [
  { path: "/", label: "Dashboard", icon: Layout },
  { path: "/pos", label: "POS", icon: DollarSign },
  { path: "/tables", label: "Tables", icon: TableIcon },
  { path: "/kitchen", label: "Kitchen", icon: Utensils },
  { path: "/inventory", label: "Inventory", icon: Package },
  { path: "/reports", label: "Reports", icon: BarChart3 },
  { path: "/settings", label: "Settings", icon: SettingsIcon },
];

export default function Shell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mobile, setMobile] = useState(
    typeof window !== "undefined" && window.innerWidth < 768
  );
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onResize = () => setMobile(window.innerWidth < 768);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const isActive = (path: string) =>
    location.pathname === path ||
    (path !== "/" && location.pathname.startsWith(path + "/"));

  return (
    <div className="flex h-full w-full relative overflow-hidden">
      <aside
        className={[
          "fixed left-0 top-0 h-full w-64 border-r border-slate-800 bg-surface-2 z-20 transition-transform duration-200",
          mobile
            ? (sidebarOpen ? "translate-x-0" : "-translate-x-full")
            : "relative translate-x-0 static inset-0",
        ].join(" ")}
        aria-label="Main navigation"
      >
        <div className="flex h-16 items-center justify-between px-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
            <img src="/assets/bts-logo.svg" alt="BTS" className="h-8 w-8" />
          </div>
          <span className="font-semibold text-slate-200 tracking-tight">
            BTS<span className="text-purple-500">OS</span>
          </span>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="relative:hidden p-1 text-slate-400 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            return (
              <button
                key={item.path}
                onClick={() => {
                  navigate(item.path);
                  if (mobile) setSidebarOpen(false);
                }}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition",
                  active
                    ? "bg-brand-600/20 text-brand-400 border border-brand-500/40"
                    : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                )}
              >
                <Icon size={18} />
                {item.label}
              </button>
            );
          })}
          <div className="pt-4 border-t border-slate-800">
            <OnlineStatusInline />
          </div>
        </nav>
      </aside>

      {mobile && sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-30 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between px-4 border-b border-slate-800 bg-surface-2/80 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button
              className="md:hidden p-2 text-slate-400 hover:text-white"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={20} />
            </button>
            <span className="font-semibold text-slate-200 hidden sm:block">
              {titleFor(location.pathname)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <OnlineStatusInline />
            <button className="p-2 text-slate-400 hover:text-white">
              <SettingsIcon size={18} />
            </button>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto bg-surface p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function titleFor(path: string) {
  const found = NAV.find(
    (n) => path === n.path || path.startsWith(n.path + "/")
  );
  return found ? found.label : "BTS";
}

function OnlineStatusInline() {
  const [online, setOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  useEffect(() => {
    setOnline(navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  return (
    <span className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800 border border-slate-700 text-[10px] font-semibold uppercase tracking-wider">
      {online ? (
        <Wifi size={10} className="text-emerald-400" />
      ) : (
        <WifiOff size={10} className="text-red-400" />
      )}
      {online ? "ONLINE" : "OFFLINE"}
    </span>
  );
}
