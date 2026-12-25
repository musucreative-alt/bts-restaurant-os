import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getOrders, getTables } from "../lib/db";
import { formatMoney, formatTime } from "../lib/format";
import { Card, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Table as TableIcon, DollarSign, Utensils } from "lucide-react";

export default function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    orders: 0,
    revenue: 0,
    openTables: 0,
    pending: 0,
  });
  const [recent, setRecent] = useState<any[]>([]);

  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);

  async function load() {
    const [orders, tables] = await Promise.all([getOrders(), getTables()]);
    const revenue = orders
      .filter((o) => o.status === "paid")
      .reduce((s, o) => s + o.total, 0);
    setStats({
      orders: orders.length,
      revenue,
      openTables: tables.filter((t) => t.status === "available").length,
      pending: orders.filter(
        (o) => o.status === "open" || o.status === "held"
      ).length,
    });
    setRecent(
      [...orders]
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .slice(0, 8)
    );
  }

  const statRows = [
    { label: "Total Orders", value: stats.orders, icon: TableIcon, color: "text-brand-500" },
    { label: "Revenue (paid)", value: formatMoney(stats.revenue), icon: DollarSign, color: "text-emerald-500" },
    { label: "Open Tables", value: stats.openTables, icon: TableIcon, color: "text-blue-500" },
    { label: "Pending Orders", value: stats.pending, icon: Utensils, color: "text-amber-500" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-200">Dashboard</h1>
        <Button onClick={() => navigate("/pos")}>New Order</Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statRows.map((row) => {
          const Icon = row.icon;
          return (
            <Card key={row.label} className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-500 text-sm">{row.label}</p>
                  <p className="text-xl font-bold text-slate-900">{row.value}</p>
                </div>
                <div className={`p-2 rounded-lg ${row.color}/20`}>
                  <Icon size={20} />
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardTitle>Recent Orders</CardTitle>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Table</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Updated</th>
              </tr>
            </thead>
            <tbody>
              {recent.length ? (
                recent.map((o) => (
                  <tr key={o.id} className="border-b border-slate-100">
                    <td className="px-4 py-3 font-medium">#{o.number}</td>
                    <td className="px-4 py-3">
                      {o.tableNumber ? `T${o.tableNumber}` : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          o.status === "paid"
                            ? "success"
                            : o.status === "held"
                            ? "warning"
                            : o.status === "voided"
                            ? "destructive"
                            : "default"
                        }
                      >
                        {o.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">{formatMoney(o.total)}</td>
                    <td className="px-4 py-3 text-slate-500">
                      {formatTime(o.updatedAt)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                    No orders yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
