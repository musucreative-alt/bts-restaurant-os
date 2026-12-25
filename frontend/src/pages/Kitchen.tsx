import { useEffect, useState } from "react";
import { getOpenOrders, saveOrder, enqueueSync } from "../lib/db";
import { elapsedMinutes } from "../lib/format";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";

export default function Kitchen() {
  const [orders, setOrders] = useState<any[]>([]);

  useEffect(() => {
    load();
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, []);

  async function load() {
    setOrders(await getOpenOrders());
  }

  async function setItemStatus(orderId: string, itemId: string, status: any) {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;
    const item = order.items.find((i: any) => i.id === itemId);
    if (!item) return;
    item.status = status;
    if (status === "ready") item.readyAt = Date.now();
    if (status === "sent") {
      item.sentToKitchen = true;
      item.sentAt = Date.now();
    }
    const next = { ...order, items: [...order.items] };
    await saveOrder(next);
    await enqueueSync("order", next);
    setOrders(orders.map((o) => (o.id === orderId ? next : o)));
  }

  const byStation: Record<string, any[]> = { kitchen: [], bar: [] };
  orders.forEach((o) =>
    o.items.forEach((it: any) => {
      if (it.status === "served") return;
      byStation[it.station].push({ ...it, orderNo: o.number, table: o.tableNumber, orderId: o.id });
    })
  );

  const stationLabel: Record<string, string> = { kitchen: "Kitchen", bar: "Bar" };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-200">Kitchen</h1>
        <Button size="sm" onClick={load}>
          <span className="mr-2">Refresh</span>
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {["kitchen", "bar"].map((station) => {
          const items = byStation[station];
          const readyCount = items.filter((i) => i.status === "ready").length;
          return (
            <Card key={station} className="p-3">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-200">
                    {stationLabel[station]}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {items.length} item{items.length !== 1 ? "s" : ""} • {readyCount} ready
                  </p>
                </div>
                <Badge variant="default">{items.length}</Badge>
              </div>
              <div className="space-y-2">
                {items.length ? (
                  items.map((it) => {
                    const mins = elapsedMinutes(it.sentAt || it.order.createdAt);
                    return (
                      <div
                        key={it.id}
                        className="border rounded-lg p-3 bg-white text-slate-900 border-slate-200"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold">{it.name}</span>
                              {it.qty > 1 && (
                                <span className="text-xs bg-slate-200 px-1.5 rounded">x{it.qty}</span>
                              )}
                              <span className="text-xs text-slate-500">#{it.orderNo} • T{it.table}</span>
                            </div>
                            {it.modifiers && (
                              <p className="text-xs text-slate-500 mt-1">
                                {JSON.stringify(it.modifiers)}
                              </p>
                            )}
                            {it.notes && (
                              <p className="text-xs text-amber-700 mt-1">{it.notes}</p>
                            )}
                            <span className="text-xs text-slate-400">
                              {mins} min ago
                            </span>
                          </div>
                          <Badge variant={it.status === "ready" ? "success" : "default"} className="text-[10px]">
                            {it.status}
                          </Badge>
                          <div className="flex gap-1">
                            {it.status === "sent" && (
                              <Button size="sm" variant="secondary" onClick={() => setItemStatus(it.orderId, it.id, "preparing")}>
                                Prep
                              </Button>
                            )}
                            {(it.status === "sent" || it.status === "preparing") && (
                              <Button size="sm" variant="success" onClick={() => setItemStatus(it.orderId, it.id, "ready")}>
                                Ready
                              </Button>
                            )}
                            {it.status === "ready" && (
                              <Button size="sm" variant="outline" onClick={() => setItemStatus(it.orderId, it.id, "served")}>
                                Served
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-6 text-slate-500 text-sm">
                    No items for {stationLabel[station]}.
                  </div>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-slate-700 bg-white text-slate-900 ${className}`}>{children}</div>
  );
}
