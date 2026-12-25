import { useState, useEffect, useMemo } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  getMenuItems,
  getTables,
  getOpenOrders,
  saveOrder,
  nextOrderNumber,
  enqueueSync,
  saveTable,
  type Order,
  type CartItem,
  type MenuItem,
  type Table,
  type ModifierSelection,
} from "../lib/db";
import { formatMoney } from "../lib/format";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Select } from "../components/ui/select";
import { Drawer } from "../components/ui/select";
import { Search, Plus, Trash2, CreditCard, Banknote, Wallet } from "lucide-react";

function signature(item: CartItem) {
  return `${item.menuItemId}|${JSON.stringify(item.modifiers)}`;
}

function emptySelection(): ModifierSelection {
  return { variationId: null, optionIds: [], addOnIds: [] };
}

function unitPrice(item: MenuItem, sel: ModifierSelection) {
  let price = item.price;
  item.variations?.forEach((v) => {
    if (v.id === sel.variationId) {
      v.options.forEach((o) => {
        if (sel.optionIds.includes(o.id)) price += o.priceDelta;
      });
    }
  });
  item.addOns?.forEach((a) => {
    if (sel.addOnIds.includes(a.id)) price += a.price;
  });
  return price;
}

const STATUS_SHORT: Record<string, string> = {
  available: "free",
  occupied: "occ.",
  reserved: "res.",
  cleaning: "clean.",
};

function cn(...classes: (string | boolean | undefined | null)[]) {
  return classes.filter(Boolean).join(" ");
}

export default function POS() {
  const [sp] = useSearchParams();
  const navigate = useNavigate();
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [activeTable, setActiveTable] = useState<Table | undefined>(undefined);
  const [guestCount, setGuestCount] = useState(1);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [discountType, setDiscountType] = useState<"percent" | "fixed" | null>(null);
  const [discountValue, setDiscountValue] = useState(0);
  const [discountReason, setDiscountReason] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<
    | "cash"
    | "card"
    | "upi"
    | "wallet"
    | "split"
    | null
  >(null);
  const [tendered, setTendered] = useState(0);
  const [heldOrders, setHeldOrders] = useState<Order[]>([]);
  const [splitGroups, setSplitGroups] = useState<Record<string, "A" | "B">>({});
  const [modifierItem, setModifierItem] = useState<MenuItem | null>(null);
  const [modifierSel, setModifierSel] = useState<ModifierSelection>(emptySelection());
  const [isMobile, setIsMobile] = useState(typeof window !== "undefined" && window.innerWidth < 768);
  const [cartOpen, setCartOpen] = useState(false);
  const [showResume, setShowResume] = useState(false);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const [m, t] = await Promise.all([getMenuItems(), getTables()]);
      if (!mounted) return;
      setMenu(m);
      setTables(t);
      const id = sp.get("table");
      if (id) setActiveTable(t.find((x) => x.id === id));
      refreshHeld();
    })();
    return () => {
      mounted = false;
    };
  }, [sp]);

  async function refreshHeld() {
    const orders = await getOpenOrders();
    setHeldOrders(orders.filter((o) => o.status === "held"));
  }

  const categories = useMemo(() => {
    const cats = new Set<string>(["All", ...menu.map((m) => m.category)]);
    return Array.from(cats);
  }, [menu]);

  const filtered = menu.filter(
    (it) =>
      it.active &&
      it.name.toLowerCase().includes(search.toLowerCase()) &&
      (category === "All" || it.category === category)
  );

  const subtotal = cart.reduce((s, c) => s + c.price * c.qty, 0);
  const discountAmount =
    discountType === "percent"
      ? subtotal * (discountValue / 100)
      : discountType === "fixed"
      ? discountValue
      : 0;
  const total = subtotal - discountAmount;
  const change = tendered - total;

  const groupATotal = Object.entries(splitGroups).reduce((s, [id, g]) => {
    const c = cart.find((x) => x.id === id);
    return g === "A" ? s + (c ? c.price * c.qty : 0) : s;
  }, 0);
  const groupBTotal = subtotal - groupATotal;

  function hasModifiers(item: MenuItem) {
    return !!(item.variations?.length || item.addOns?.length);
  }

  function addItem(item: MenuItem, sel: ModifierSelection) {
    setCart((prev) => {
      const sig = `${item.id}|${JSON.stringify(sel)}`;
      const existing = prev.find(
        (c) => c.menuItemId === item.id && signature(c) === sig
      );
      if (existing) {
        return prev.map((c) =>
          c.id === existing.id ? { ...c, qty: c.qty + 1 } : c
        );
      }
      return [
        ...prev,
        {
          id: crypto.randomUUID(),
          menuItemId: item.id,
          name: item.name,
          price: unitPrice(item, sel),
          qty: 1,
          station: item.station,
          modifiers: sel,
          notes: "",
          sentToKitchen: false,
          sentAt: null,
          status: "sent",
          readyAt: null,
        },
      ];
    });
    setModifierItem(null);
  }

  function setQty(id: string, delta: number) {
    setCart((prev) => {
      const next = prev.map((c) =>
        c.id === id ? { ...c, qty: Math.max(0, c.qty + delta) } : c
      );
      return next.filter((c) => c.qty > 0);
    });
  }

  function removeItem(id: string) {
    setCart((prev) => prev.filter((c) => c.id !== id));
    setSplitGroups((g) => {
      const { [id]: _, ...rest } = g;
      return rest;
    });
  }

  function toggleSplit(id: string) {
    setSplitGroups((g) => {
      const cur = g[id];
      const next = { ...g };
      if (cur === "A") next[id] = "B";
      else if (cur === "B") delete next[id];
      else next[id] = "A";
      return next;
    });
  }

  async function placeOrder(status: Order["status"]) {
    if (!cart.length) return;
    if (!activeTable) {
      alert("Please select a table first.");
      return;
    }
    const number = await nextOrderNumber();
    const now = Date.now();
    const items = cart.map((c) => ({
      ...c,
      sentToKitchen: true,
      sentAt: now,
      status: "sent" as const,
    }));
    const order: Order = {
      id: crypto.randomUUID(),
      number,
      tableId: activeTable.id,
      tableNumber: activeTable.number,
      guestCount,
      status,
      items,
      subtotal,
      discountAmount,
      discountReason,
      tax: 0,
      total,
      paymentMethod: status === "paid" ? paymentMethod : null,
      paymentStatus: status === "paid" ? "paid" : "unpaid",
      createdAt: now,
      updatedAt: now,
      holdAt: status === "held" ? now : null,
      version: 1,
      synced: false,
    };
    await saveOrder(order);
    await enqueueSync("order", order);
    activeTable.status = "occupied";
    activeTable.currentOrderId = order.id;
    await saveTable(activeTable);
    setCart([]);
    setSplitGroups({});
    setDiscountType(null);
    setDiscountValue(0);
    setDiscountReason("");
    setPaymentMethod(null);
    setTendered(0);
    setCartOpen(false);
    await refreshHeld();
  }

  function resumeOrder(order: Order) {
    setCart(
      order.items.map((it) => ({
        ...it,
        sentToKitchen: false,
        sentAt: null,
        status: "sent" as const,
      }))
    );
    setActiveTable(tables.find((t) => t.id === order.tableId));
    setGuestCount(order.guestCount);
    setDiscountType(null);
    setDiscountValue(0);
    setDiscountReason("");
    navigate(`/pos?table=${order.tableId}`);
  }

  function confirmModifier() {
    if (!modifierItem) return;
    addItem(modifierItem, modifierSel);
  }

  const cartItemCount = cart.reduce((s, c) => s + c.qty, 0);

  const CartContent = () => (
    <Card className="h-full">
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-bold text-slate-900">Cart ({cartItemCount})</h2>
          <Button size="sm" variant="destructive" onClick={() => {
            setCart([]);
            setSplitGroups({});
            if (isMobile) setCartOpen(false);
          }}>
            Clear
          </Button>
        </div>
        <div className="max-h-[420px] overflow-y-auto space-y-2">
          {cart.length ? (
            cart.map((c) => {
              const modLabel =
                c.modifiers.optionIds.length ||
                c.modifiers.addOnIds.length ||
                c.modifiers.variationId
                  ? " • modified"
                  : "";
              return (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-2 p-2 border rounded bg-slate-50/50"
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-slate-900 truncate">
                      {c.name}
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      {c.station}{modLabel}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setQty(c.id, -1)}
                      >
                        −
                      </Button>
                      <span className="w-6 text-center text-xs">{c.qty}</span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setQty(c.id, 1)}
                      >
                        +
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => removeItem(c.id)}
                      >
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-slate-900">
                      {formatMoney(c.price * c.qty)}
                    </div>
                    {cart.length > 1 && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => toggleSplit(c.id)}
                        className="p-1"
                      >
                        {splitGroups[c.id] === "A"
                          ? "A"
                          : splitGroups[c.id] === "B"
                          ? "B"
                          : "•"}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-6 text-slate-500 text-sm">
              Cart is empty
            </div>
          )}
        </div>
        <div className="border-t border-slate-200 pt-3 space-y-1">
          <div className="flex justify-between text-sm">
            <span>Subtotal</span>
            <span>{formatMoney(subtotal)}</span>
          </div>
          {discountType && (
            <div className="flex justify-between text-sm text-amber-700">
              <span>Discount</span>
              <span>- {formatMoney(discountAmount)}</span>
            </div>
          )}
          <div className="flex justify-between text-base font-bold">
            <span>Total</span>
            <span>{formatMoney(total)}</span>
          </div>
        </div>
        {cart.length > 1 && (
          <div className="mt-3 border rounded p-3 bg-amber-50/50">
            <div className="text-xs font-semibold text-amber-800 mb-2">
              Split bill
            </div>
            <div className="flex gap-4 text-sm">
              <div className="flex-1">
                <div className="text-xs text-slate-500">Group A</div>
                <div className="font-bold">{formatMoney(groupATotal)}</div>
              </div>
              <div className="flex-1">
                <div className="text-xs text-slate-500">Group B</div>
                <div className="font-bold">{formatMoney(groupBTotal)}</div>
              </div>
            </div>
          </div>
        )}
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Select
            value={discountType ?? ""}
            onChange={(e) => {
              const v = e.target.value;
              setDiscountType(v === "percent" || v === "fixed" ? v : null);
              if (v === "") setDiscountValue(0);
            }}
          >
            <option value="">None</option>
            <option value="percent">Percent %</option>
            <option value="fixed">Fixed amount</option>
          </Select>
          <Input
            type="number"
            value={discountValue}
            onChange={(e) => setDiscountValue(parseFloat(e.target.value) || 0)}
            placeholder="0"
          />
        </div>
        {discountType === "percent" && (
          <Input
            type="number"
            value={discountValue}
            onChange={(e) => setDiscountValue(parseFloat(e.target.value) || 0)}
            placeholder="%"
            className="w-24"
          />
        )}
        <div className="mt-3 pt-2 border-t border-slate-200">
          <label className="text-xs text-slate-500 block mb-1">
            Payment method
          </label>
          <Select
            value={paymentMethod ?? ""}
            onChange={(e) =>
              setPaymentMethod(e.target.value as any)
            }
          >
            <option value="">Select…</option>
            <option value="cash">
              <Banknote size={14} className="mr-1" />
              Cash
            </option>
            <option value="card">
              <CreditCard size={14} className="mr-1" />
              Card
            </option>
            <option value="upi">UPI</option>
            <option value="wallet">
              <Wallet size={14} className="mr-1" />
              Wallet
            </option>
            <option value="split">Split tender</option>
          </Select>
        </div>
        {paymentMethod === "cash" && (
          <div className="mt-3">
            <label className="text-xs text-slate-500 block mb-1">
              Amount tendered
            </label>
            <Input
              type="number"
              value={tendered}
              onChange={(e) => setTendered(parseFloat(e.target.value) || 0)}
            />
            {tendered > 0 && (
              <div className="text-xs text-slate-500">
                Change:{" "}
                {formatMoney(change > 0 ? change : 0)}
              </div>
            )}
          </div>
        )}
        <div className="mt-4 grid gap-2">
          <Button
            size="sm"
            variant="warning"
            onClick={() => placeOrder("held")}
          >
            Hold Order
          </Button>
          <Button
            className="lg:col-span-2"
            onClick={() => placeOrder("open")}
          >
            Send to Kitchen
          </Button>
          {total > 0 && (
            <div className="flex flex-col gap-2 lg:flex-row">
              <Button
                size="sm"
                variant="success"
                className="lg:col-span-2"
                disabled={!paymentMethod}
                onClick={() => placeOrder("paid")}
              >
                {paymentMethod ? "Pay Order" : "Select payment"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="lg:col-span-2"
                onClick={() => {
                  const phone = window.prompt("Enter customer WhatsApp number (e.g. +91 98765 43210):");
                  if (phone) {
                    alert("Bill sent via WhatsApp to " + phone + " (Demo mode - integrate with WhatsApp Business API for live sending)");
                  }
                }}
              >
                Send Bill via WhatsApp
              </Button>
            </div>
          )}
        </div>
      </div>
    </Card>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search items…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-1 overflow-x-auto scrollbar-hide pb-1">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={cn(
                "whitespace-nowrap rounded-lg px-3 py-1.5 text-sm border transition",
                category === cat
                  ? "border-brand-500 bg-brand-500/20 text-brand-400"
                  : "border-slate-700 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              )}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="flex-1"></div>
        <label className="text-xs text-slate-400">Table</label>
        <Select
          value={activeTable?.id ?? ""}
          onChange={(e) => setActiveTable(tables.find((t) => t.id === e.target.value))}
          className="w-48"
        >
          <option value="">None</option>
          {tables.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name} ({STATUS_SHORT[t.status]})
            </option>
          ))}
        </Select>
        <div className="flex items-end gap-2">
          <span className="text-xs text-slate-400">Guests</span>
          <Input
            type="number"
            min="1"
            value={guestCount}
            onChange={(e) => setGuestCount(Math.max(1, parseInt(e.target.value) || 1))}
            className="w-16"
          />
        </div>
        <Button onClick={() => { setCart([]); setActiveTable(undefined); setSplitGroups({}); setCartOpen(false); }}>
          New Order
        </Button>
        {heldOrders.length > 0 && (
          <Button variant="outline" size="sm" onClick={() => setShowResume(true)}>
            Resume {heldOrders.length}
          </Button>
        )}
        {isMobile && (
          <Button size="sm" onClick={() => setCartOpen(true)} variant="ghost">
            <Wallet size={18} /> Cart {cartItemCount > 0 ? `(${cartItemCount})` : ""}
          </Button>
        )}
      </div>

      {showResume && (
        <Drawer
          open={showResume}
          onClose={() => setShowResume(false)}
          title="Held orders"
        >
          <div className="space-y-2">
            {heldOrders.map((o) => (
              <div
                key={o.id}
                className="border rounded p-3 flex items-center justify-between cursor-pointer hover:bg-slate-50/50"
                onClick={() => {
                  resumeOrder(o);
                  setShowResume(false);
                }}
              >
                <div>
                  <div className="font-medium">Order #{o.number}</div>
                  <div className="text-xs text-slate-500">
                    T{o.tableNumber} • {o.guestCount} guests • {formatMoney(o.total)}
                  </div>
                </div>
                <Button size="sm">Resume</Button>
              </div>
            ))}
          </div>
        </Drawer>
      )}

      <div className="flex flex-col lg:flex-row gap-4">
        <div className="flex-1 min-w-0 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {filtered.length ? (
              filtered.map((item) => (
                <Card key={item.id} className="p-3 cursor-pointer hover:border-brand-500/50 transition border">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <div className="font-semibold text-slate-900">{item.name}</div>
                      <div className="text-xs text-slate-500">
                        {item.category} • {item.station}
                      </div>
                      {hasModifiers(item) && (
                        <span className="text-[10px] bg-amber-900/20 text-amber-400 border border-amber-900/40 rounded px-1.5 py-0.5 ml-2">
                          options
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-bold text-slate-900">{formatMoney(item.price)}</div>
                  </div>
                  <Button
                    size="sm"
                    className="w-full"
                    onClick={() => (hasModifiers(item) ? setModifierItem(item) : addItem(item, emptySelection()))}
                  >
                    <Plus size={16} /> Add
                  </Button>
                </Card>
              ))
            ) : (
              <div className="col-span-full text-center py-8 text-slate-500 text-sm">
                No items found.
              </div>
            )}
          </div>
        </div>

        {!isMobile && <CartContent />}
      </div>

      {isMobile && (
        <Drawer open={cartOpen} onClose={() => setCartOpen(false)} title="Cart">
          <CartContent />
        </Drawer>
      )}

      {modifierItem && (
        <Drawer
          open={!!modifierItem}
          onClose={() => setModifierItem(null)}
          title={`Modifiers — ${modifierItem.name}`}
        >
          <div className="space-y-4">
            {modifierItem.variations?.length ? (
              <>
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-500 uppercase">Variation</p>
                  {modifierItem.variations.map((v) => (
                    <div key={v.id} className="space-y-1">
                      <label className="text-sm text-slate-700">
                        {v.name}{v.required ? " *" : ""}
                      </label>
                      <div className="flex gap-2">
                        {v.options.map((o) => (
                          <label key={o.id} className="cursor-pointer flex items-center gap-2 border rounded px-3 py-2 text-sm">
                            <input
                              type="radio"
                              name={`var-${v.id}`}
                              checked={modifierSel.variationId === o.id}
                              onChange={() =>
                                setModifierSel((s) => ({
                                  ...s,
                                  variationId: o.id,
                                  optionIds: [o.id],
                                }))
                              }
                            />
                            {o.name}
                            {o.priceDelta > 0 ? ` +${formatMoney(o.priceDelta)}` : ""}
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : null}
            {modifierItem.addOns?.length ? (
              <>
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-500 uppercase">Add-ons</p>
                  {modifierItem.addOns.map((a) => (
                    <label key={a.id} className="flex items-center gap-3 cursor-pointer text-sm">
                      <input
                        type="checkbox"
                        checked={modifierSel.addOnIds.includes(a.id)}
                        onChange={() =>
                          setModifierSel((s) => {
                            const ids = s.addOnIds.includes(a.id)
                              ? s.addOnIds.filter((x) => x !== a.id)
                              : [...s.addOnIds, a.id];
                            return { ...s, addOnIds: ids };
                          })
                        }
                      />
                      <span>{a.name}</span>
                      <span className="ml-auto text-slate-500">{formatMoney(a.price)}</span>
                    </label>
                  ))}
                </div>
              </>
            ) : null}
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setModifierItem(null)}>
                Cancel
              </Button>
              <Button onClick={confirmModifier}>Add to cart</Button>
            </div>
          </div>
        </Drawer>
      )}
    </div>
  );
}
