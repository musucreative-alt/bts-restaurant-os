import { Link, useLocation } from "react-router-dom";
import {
  Layout,
  DollarSign,
  Table as TableIcon,
  Utensils,
  Settings as SettingsIcon,
} from "lucide-react";
import { cn } from "../../lib/cn";

const ITEMS = [
  { path: "/", label: "Home", icon: Layout },
  { path: "/pos", label: "POS", icon: DollarSign },
  { path: "/tables", label: "Tables", icon: TableIcon },
  { path: "/kitchen", label: "Kitchen", icon: Utensils },
  { path: "/settings", label: "Settings", icon: SettingsIcon },
];

export default function BottomNav() {
  const location = useLocation();
  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 h-16 border-t border-slate-800 bg-surface-2/95 backdrop-blur z-40">
      <div className="flex justify-around items-center h-full px-2">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            location.pathname === item.path ||
            (item.path !== "/" && location.pathname.startsWith(item.path + "/"));
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex flex-col items-center justify-center gap-1 w-10 text-xs transition-colors",
                active
                  ? "text-brand-500"
                  : "text-slate-500 hover:text-slate-300"
              )}
            >
              <Icon size={16} />
              {item.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
