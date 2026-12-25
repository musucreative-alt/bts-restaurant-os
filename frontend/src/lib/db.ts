import { openDB, type DBSchema, type IDBPDatabase, type StoreNames } from "idb";

export type OrderStatus = "open" | "held" | "paid" | "voided";
export type ItemStatus = "sent" | "preparing" | "ready" | "served";
export type TableStatus = "available" | "occupied" | "reserved" | "cleaning";
export type PaymentMethod = "cash" | "card" | "upi" | "wallet" | "split";

export interface VariationOption {
  id: string;
  name: string;
  priceDelta: number;
}
export interface Variation {
  id: string;
  name: string;
  options: VariationOption[];
  required?: boolean;
  multiple?: boolean;
}
export interface AddOn {
  id: string;
  name: string;
  price: number;
  default?: boolean;
}
export interface ModifierSelection {
  variationId: string | null;
  optionIds: string[];
  addOnIds: string[];
}
export interface MenuItem {
  id: string;
  name: string;
  category: string;
  station: "kitchen" | "bar";
  price: number;
  active: boolean;
  image?: string;
  variations?: Variation[];
  addOns?: AddOn[];
}
export interface CartItem {
  id: string;
  menuItemId: string;
  name: string;
  price: number;
  qty: number;
  station: "kitchen" | "bar";
  modifiers: ModifierSelection;
  notes: string;
  sentToKitchen: boolean;
  sentAt: number | null;
  status: ItemStatus;
  readyAt: number | null;
}
export interface Order {
  id: string;
  number: number;
  tableId?: string;
  tableNumber?: string;
  guestCount: number;
  status: OrderStatus;
  items: CartItem[];
  subtotal: number;
  discountAmount: number;
  discountReason: string;
  tax: number;
  total: number;
  paymentMethod: PaymentMethod | null;
  paymentStatus: "unpaid" | "partial" | "paid";
  createdAt: number;
  updatedAt: number;
  holdAt: number | null;
  version: number;
  synced: boolean;
  serverId?: string;
}
export interface Table {
  id: string;
  number: string;
  name: string;
  status: TableStatus;
  capacity: number;
  x: number;
  y: number;
  w: number;
  h: number;
  color?: string;
  currentOrderId?: string;
}
export interface SyncEntry {
  id: string;
  type: "order" | "table" | "menu";
  payload: any;
  createdAt: number;
  retries: number;
}

interface RestaurantDB extends DBSchema {
  orders: {
    key: string;
    value: Order;
    indexes: { byStatus: string; byTable: string; byUpdated: number };
  };
  tables: { key: string; value: Table };
  menuItems: { key: string; value: MenuItem };
  modifiers: { key: string; value: any; indexes: { byItem: string } };
  syncQueue: { key: string; value: SyncEntry };
  counters: { key: string; value: { id: string; value: number } };
  settings: { key: string; value: string };
}

const DB_NAME = "restaurant-os";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<RestaurantDB>> | null = null;

export function getDB(): Promise<IDBPDatabase<RestaurantDB>> {
  if (!dbPromise) {
    dbPromise = openDB<RestaurantDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        const orders = db.createObjectStore("orders", { keyPath: "id" });
        orders.createIndex("byStatus", "status");
        orders.createIndex("byTable", "tableId");
        orders.createIndex("byUpdated", "updatedAt");
        db.createObjectStore("tables", { keyPath: "id" });
        db.createObjectStore("menuItems", { keyPath: "id" });
        const mods = db.createObjectStore("modifiers", { keyPath: "id" });
        mods.createIndex("byItem", "menuItemId");
        db.createObjectStore("syncQueue", { keyPath: "id" });
        db.createObjectStore("counters", { keyPath: "id" });
        db.createObjectStore("settings", { keyPath: "key" });
      },
    });
  }
  return dbPromise;
}

export async function resetDB() {
  dbPromise = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const req = (indexedDB as any).deleteDatabase(DB_NAME);
  if (req?.then) await req;
}

async function tx<R>(
  store: StoreNames<RestaurantDB>,
  mode: "readonly" | "readwrite",
  fn: (store: any) => Promise<R>,
): Promise<R> {
  const db = await getDB();
  return fn(db.transaction(store, mode).store);
}
async function rw<R>(store: StoreNames<RestaurantDB>, fn: (store: any) => Promise<R>): Promise<R> {
  return tx(store, "readwrite", fn);
}

async function nextCounter(name: string) {
  return rw("counters", async (store) => {
    let row = await store.get(name);
    if (!row) {
      row = { id: name, value: 0 };
      await store.add(row);
    }
    row.value += 1;
    await store.put(row);
    return row.value;
  });
}

export async function nextOrderNumber(): Promise<number> {
  return nextCounter("orderNumber");
}

export async function getOrders(): Promise<Order[]> {
  return tx("orders", "readonly", async (store) => store.getAll());
}
export async function getOrder(id: string): Promise<Order | undefined> {
  return tx("orders", "readonly", async (store) => store.get(id));
}
export async function saveOrder(order: Order): Promise<void> {
  await rw("orders", async (store) => {
    await store.put({ ...order, version: (order.version || 0) + 1 });
  });
}
export async function removeOrder(id: string): Promise<void> {
  await rw("orders", async (store) => store.delete(id));
}
export async function getOpenOrders(): Promise<Order[]> {
  const orders = await getOrders();
  return orders.filter((o) => o.status === "open" || o.status === "held");
}

export async function getTables(): Promise<Table[]> {
  return tx("tables", "readonly", async (store) => store.getAll());
}
export async function getTable(id: string): Promise<Table | undefined> {
  return tx("tables", "readonly", async (store) => store.get(id));
}
export async function saveTable(table: Table): Promise<void> {
  await rw("tables", async (store) => store.put(table));
}

export async function getMenuItems(): Promise<MenuItem[]> {
  return tx("menuItems", "readonly", async (store) => store.getAll());
}
export async function saveMenuItem(item: MenuItem): Promise<void> {
  await rw("menuItems", async (store) => store.put(item));
}

export async function getSetting(key: string): Promise<string | undefined> {
  return tx("settings", "readonly", async (store) => store.get(key));
}
export async function saveSetting(key: string, value: string): Promise<void> {
  await rw("settings", async (store) => store.put({ key, value }));
}

export async function enqueueSync(type: SyncEntry["type"], payload: any): Promise<void> {
  await rw("syncQueue", async (store) => {
    const id = `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    await store.add({ id, type, payload, createdAt: Date.now(), retries: 0 });
  });
}
export async function getSyncQueue(): Promise<SyncEntry[]> {
  return tx("syncQueue", "readonly", async (store) => store.getAll());
}
export async function removeSync(id: string): Promise<void> {
  await rw("syncQueue", async (store) => store.delete(id));
}

const DEFAULT_MENU: MenuItem[] = [
  {
    id: "m1", name: "Paneer Butter Masala", category: "Main", station: "kitchen", price: 240, active: true,
    variations: [{ id: "v1", name: "Portion", options: [
      { id: "v1o1", name: "Regular", priceDelta: 0 },
      { id: "v1o2", name: "Large", priceDelta: 60 },
    ], multiple: false }],
    addOns: [ { id: "a1", name: "Extra Paneer", price: 50 }, { id: "a2", name: "Extra Butter", price: 20 } ],
  },
  {
    id: "m2", name: "Masala Dosa", category: "South Indian", station: "kitchen", price: 140, active: true,
    addOns: [ { id: "a3", name: "Extra Sambar", price: 20 }, { id: "a4", name: "Extra Chutney", price: 15 } ],
  },
  {
    id: "m3", name: "Chicken Biryani", category: "Main", station: "kitchen", price: 280, active: true,
    variations: [{ id: "v2", name: "Spice", options: [
      { id: "v2o1", name: "Mild", priceDelta: 0 },
      { id: "v2o2", name: "Medium", priceDelta: 0 },
      { id: "v2o3", name: "Hot", priceDelta: 0 },
    ], multiple: false }],
  },
  {
    id: "m4", name: "Fresh Lime Soda", category: "Beverage", station: "bar", price: 90, active: true,
    addOns: [ { id: "a5", name: "Mint", price: 10 }, { id: "a6", name: "Salted", price: 10 } ],
  },
  {
    id: "m5", name: "Cold Coffee", category: "Beverage", station: "bar", price: 130, active: true,
  },
];

const DEFAULT_TABLES: Table[] = [
  { id: "t1", number: "1", name: "Table 1", status: "available", capacity: 4, x: 120, y: 110, w: 130, h: 110, color: "#3b82f6" },
  { id: "t2", number: "2", name: "Table 2", status: "available", capacity: 4, x: 300, y: 110, w: 130, h: 110, color: "#3b82f6" },
  { id: "t3", number: "3", name: "Table 3", status: "available", capacity: 2, x: 480, y: 110, w: 110, h: 90, color: "#3b82f6" },
  { id: "t4", number: "4", name: "Table 4", status: "available", capacity: 6, x: 120, y: 260, w: 150, h: 120, color: "#3b82f6" },
  { id: "t5", number: "5", name: "Table 5", status: "available", capacity: 4, x: 300, y: 260, w: 130, h: 110, color: "#3b82f6" },
  { id: "t6", number: "6", name: "Table 6", status: "available", capacity: 4, x: 480, y: 260, w: 130, h: 110, color: "#3b82f6" },
];

export async function seed() {
  const db = await getDB();
  const tables = await db.getAll("tables");
  if (tables.length === 0) {
    for (const t of DEFAULT_TABLES) await db.put("tables", t);
  }
  const menu = await db.getAll("menuItems");
  if (menu.length === 0) {
    for (const m of DEFAULT_MENU) await db.put("menuItems", m);
    const now = Date.now();
    for (const m of DEFAULT_MENU) {
      await db.put("modifiers", { id: `mod-${m.id}`, menuItemId: m.id, name: "default", createdAt: now });
    }
  }
}
