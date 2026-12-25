import { useEffect, useState } from "react";
import { getMenuItems, saveMenuItem } from "../lib/db";
import { formatMoney } from "../lib/format";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";

export default function Inventory() {
  const [items, setItems] = useState<any[]>([]);
  const [editing, setEditing] = useState<string | null>(null);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setItems(await getMenuItems());
  }

  async function toggleActive(id: string, active: boolean) {
    const item = items.find((i) => i.id === id);
    if (!item) return;
    await saveMenuItem({ ...item, active: !active });
    await load();
  }

  async function savePrice(id: string, price: string) {
    const item = items.find((i) => i.id === id);
    if (!item) return;
    const p = parseFloat(price);
    if (!isNaN(p)) {
      await saveMenuItem({ ...item, price: p });
      setEditing(null);
      await load();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-200">Inventory</h1>
        <p className="text-slate-500 text-sm">
          Manage menu items, prices, and availability.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="px-4 py-3">Item</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Station</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.length ? (
              items.map((item) => {
                const isEditing = editing === item.id;
                return (
                  <tr key={item.id} className="border-b border-slate-100">
                    <td className="px-4 py-3 font-medium">
                      {item.name}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{item.category}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {item.station}
                    </td>
                    <td className="px-4 py-3">
                      {isEditing ? (
                        <div className="flex items-center gap-2">
                          <Input
                            defaultValue={String(item.price)}
                            className="w-24"
                            onBlur={(e) => savePrice(item.id, e.currentTarget.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter")
                                savePrice(item.id, (e.target as HTMLInputElement).value);
                              if (e.key === "Escape") setEditing(null);
                            }}
                          />
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setEditing(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        formatMoney(item.price)
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={item.active ? "success" : "default"}
                        onClick={() => toggleActive(item.id, item.active)}
                        style={{ cursor: "pointer" }}
                      >
                        {item.active ? "Active" : "Inactive"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setEditing(isEditing ? null : item.id)}
                      >
                        {isEditing ? "Save" : "Edit Price"}
                      </Button>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                  No menu items.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
