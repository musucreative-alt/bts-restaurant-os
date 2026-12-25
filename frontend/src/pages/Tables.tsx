import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getTables, saveTable, getOpenOrders, saveOrder } from "../lib/db";
import { Button } from "../components/ui/button";
import { Select } from "../components/ui/select";

const STATUS_INFO: Record<string, { label: string; color: string }> = {
  available: { label: "Available", color: "bg-blue-500" },
  occupied: { label: "Occupied", color: "bg-red-500" },
  reserved: { label: "Reserved", color: "bg-purple-500" },
  cleaning: { label: "Cleaning", color: "bg-slate-500" },
};

export default function Tables() {
  const navigate = useNavigate();
  const [tables, setTables] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [transferTarget, setTransferTarget] = useState<string>("");
  const [mergeTarget, setMergeTarget] = useState<string>("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    load();
  }, []);

  async function load() {
    const [t, o] = await Promise.all([getTables(), getOpenOrders()]);
    setTables(t);
    setOrders(o);
  }

  const orderByTable: Record<string, any> = {};
  orders.forEach((o) => {
    if (o.tableId) orderByTable[o.tableId] = o;
  });

  async function setStatus(table: any, status: string) {
    table.status = status;
    if (status === "available") table.currentOrderId = undefined;
    await saveTable(table);
    await load();
    setMsg(`${table.name} → ${status}`);
    setTimeout(() => setMsg(""), 2500);
  }

  function openPos(table: any) {
    navigate(`/pos?table=${table.id}`);
  }

  async function doTransfer() {
    if (!selected || !transferTarget) return;
    const target = tables.find((t) => t.id === transferTarget);
    const source = tables.find((t) => t.id === selected.id);
    const order = orderByTable[selected.id];
    if (!order) return;
    order.tableId = target.id;
    order.tableNumber = target.number;
    await saveOrder(order);
    source.currentOrderId = undefined;
    source.status = "available";
    target.currentOrderId = order.id;
    target.status = "occupied";
    await saveTable(source);
    await saveTable(target);
    setTransferTarget("");
    await load();
    setMsg(`Transferred to T${target.number}`);
    setTimeout(() => setMsg(""), 2500);
  }

  async function doMerge() {
    if (!selected || !mergeTarget) return;
    const source = tables.find((t) => t.id === selected.id);
    const target = tables.find((t) => t.id === mergeTarget);
    const srcOrder = orderByTable[selected.id];
    const tgtOrder = orderByTable[mergeTarget];
    if (!srcOrder || !tgtOrder) return;
    tgtOrder.items = [...tgtOrder.items, ...srcOrder.items];
    tgtOrder.subtotal = tgtOrder.items.reduce((s: number, i: any) => s + i.price * i.qty, 0);
    tgtOrder.total = tgtOrder.subtotal - tgtOrder.discountAmount;
    await saveOrder(tgtOrder);
    await saveOrder({ ...srcOrder, status: "voided" });
    source.currentOrderId = undefined;
    source.status = "available";
    target.status = "occupied";
    await saveTable(source);
    await saveTable(target);
    setMergeTarget("");
    await load();
    setMsg(`Merged into T${target.number}`);
    setTimeout(() => setMsg(""), 2500);
  }

  async function closeSplit() {
    if (!selected) return;
    selected.status = "available";
    selected.currentOrderId = undefined;
    await saveTable(selected);
    await load();
    setSelected(null);
    setMsg("Table split/closed");
    setTimeout(() => setMsg(""), 2500);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-200">Table Manager</h1>
        <Button size="sm" onClick={load}>
          Refresh
        </Button>
      </div>

      {msg && (
        <div className="rounded-lg border border-emerald-900/40 bg-emerald-900/20 p-3 text-emerald-400 text-sm">
          {msg}
        </div>
      )}

      <div className="relative w-full max-w-[720px] h-[520px] border border-slate-700 rounded-xl p-2 bg-surface-2 overflow-hidden">
        <div className="absolute top-2 left-2 text-[10px] text-slate-400">
          Floor plan (drag/positions editable in data)
        </div>
        {tables.map((table) => {
          const order = orderByTable[table.id];
          const info = STATUS_INFO[table.status];
          return (
            <div
              key={table.id}
              className="absolute rounded-xl border border-slate-600/60 shadow-lg cursor-pointer text-white select-none"
              style={{
                left: table.x,
                top: table.y,
                width: table.w,
                height: table.h,
                backgroundColor: info.color,
                opacity: table.status === "available" ? 0.85 : 1,
              }}
              onClick={() => setSelected(table)}
            >
              <div className="p-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold">{table.name}</span>
                  <span className="text-xs opacity-90">{info.label}</span>
                </div>
                <div className="text-[10px] opacity-90">Cap {table.capacity}</div>
                {order && (
                  <div className="mt-1 text-xs font-bold opacity-95">Order #{order.number}</div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-2 md:grid-cols-4 text-center">
        {Object.entries(STATUS_INFO).map(([key, info]) => (
          <div key={key} className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-700 bg-surface-2">
            <span className="inline-block w-3 h-3 rounded-full" style={{ backgroundColor: info.color }} />
            <span className="text-xs text-slate-300">{info.label}</span>
          </div>
        ))}
      </div>

      {selected && (
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-slate-200">{selected.name}</h2>
            <Button size="sm" variant="outline" onClick={() => setSelected(null)}>
              Close
            </Button>
          </div>
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-slate-500 mb-1">Status</label>
              <Select
                value={selected.status}
                onChange={(e) => setStatus(selected, e.target.value)}
              >
                <option value="available">Available</option>
                <option value="occupied">Occupied</option>
                <option value="reserved">Reserved</option>
                <option value="cleaning">Cleaning</option>
              </Select>
            </div>
            {orderByTable[selected.id] ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-400">Open order</span>
                  <span className="font-medium">#{orderByTable[selected.id].number}</span>
                </div>
                <Button onClick={() => openPos(selected)}>Open in POS</Button>
              </div>
            ) : (
              <Button onClick={() => openPos(selected)}>Open new order</Button>
            )}
            <div className="border-t border-slate-700 pt-3 space-y-2">
              <div className="text-xs text-slate-500 mb-1">Transfer order to table</div>
              <Select
                value={transferTarget}
                onChange={(e) => setTransferTarget(e.target.value)}
                className="mb-1"
              >
                <option value="">Select table</option>
                {tables
                  .filter((t) => t.id !== selected.id && t.status === "available")
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
              </Select>
              <Button size="sm" disabled={!transferTarget} onClick={doTransfer}>
                Transfer
              </Button>
            </div>
            <div className="border-t border-slate-700 pt-3 space-y-2">
              <div className="text-xs text-slate-500 mb-1">Merge with table</div>
              <Select
                value={mergeTarget}
                onChange={(e) => setMergeTarget(e.target.value)}
                className="mb-1"
              >
                <option value="">Select table</option>
                {tables
                  .filter(
                    (t) =>
                      t.id !== selected.id &&
                      t.status === "occupied" &&
                      orderByTable[t.id]
                  )
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
              </Select>
              <Button size="sm" disabled={!mergeTarget} onClick={doMerge}>
                Merge
              </Button>
            </div>
            <div className="border-t border-slate-700 pt-3">
              <Button size="sm" variant="destructive" onClick={closeSplit}>
                Close / Split table
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-slate-700 bg-white text-slate-900 ${className}`}>{children}</div>
  );
}
