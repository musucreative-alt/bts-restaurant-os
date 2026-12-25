import { useEffect, useState } from "react";
import { getOrders } from "../lib/db";
import { formatMoney, formatTime } from "../lib/format";
import { Card, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";

export default function Reports() {
  const [orders, setOrders] = useState<any[]>([]);

  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);

  async function load() {
    setOrders(await getOrders());
  }

  const revenue = orders
    .filter((o) => o.status === "paid")
    .reduce((s, o) => s + o.total, 0);
  const orderCount = orders.filter((o) => o.status === "paid").length;
  const stationCounts: Record<string, number> = {};
  orders.forEach((o) =>
    o.items.forEach((it: any) => {
      stationCounts[it.station] = (stationCounts[it.station] || 0) + it.qty;
    })
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-200">Reports</h1>
        <p className="text-slate-500 text-sm">Offline-first sales summary.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-4">
          <p className="text-slate-500 text-sm">Paid Orders</p>
          <p className="text-2xl font-bold text-slate-900">{orderCount}</p>
        </Card>
        <Card className="p-4">
          <p className="text-slate-500 text-sm">Revenue</p>
          <p className="text-2xl font-bold text-slate-900">{formatMoney(revenue)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-slate-500 text-sm">All Orders Stored</p>
          <p className="text-2xl font-bold text-slate-900">{orders.length}</p>
        </Card>
      </div>

      <Card>
        <CardTitle>Items by Station</CardTitle>
        <div className="p-4 space-y-2">
          {Object.entries(stationCounts).length ? (
            Object.entries(stationCounts).map(([station, count]) => (
              <div key={station} className="flex items-center justify-between border-b pb-2">
                <span className="text-slate-600 capitalize">{station}</span>
                <span className="font-semibold text-slate-900">{count}</span>
              </div>
            ))
          ) : (
            <p className="text-slate-500 text-sm">No data.</p>
          )}
        </div>
      </Card>

      <Card>
        <CardTitle>Recent Orders</CardTitle>
        <div className="overflow-x-auto p-4">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="px-3 py-2">Order</th>
                <th className="px-3 py-3">Table</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3 text-right">Total</th>
                <th className="px-3 py-3">Updated</th>
              </tr>
            </thead>
            <tbody>
              {[...orders]
                .sort((a, b) => b.updatedAt - a.updatedAt)
                .slice(0, 12)
                .map((o) => (
                  <tr key={o.id} className="border-b border-slate-100">
                    <td className="px-3 py-2 font-medium">#{o.number}</td>
                    <td className="px-3 py-3">
                      {o.tableNumber ? `T${o.tableNumber}` : "—"}
                    </td>
                    <td className="px-3 py-3">
                      <Badge variant="default">{o.status}</Badge>
                    </td>
                    <td className="px-3 py-3 text-right">{formatMoney(o.total)}</td>
                    <td className="px-3 py-3 text-slate-500">
                      {formatTime(o.updatedAt)}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
