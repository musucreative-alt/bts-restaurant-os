import { getDB } from "./db";

export const API_BASE =
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ((import.meta as any).env?.VITE_API_BASE ?? "/api") as string;

export async function flushSync(): Promise<{ processed: number; failed: number }> {
  const db = await getDB();
  const queue = await db.getAll("syncQueue");
  let processed = 0;
  let failed = 0;
  for (const entry of queue) {
    try {
      const res = await fetch(`${API_BASE}/sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(entry.payload),
      });
      if (res.ok) {
        await db.delete("syncQueue", entry.id);
        processed += 1;
      } else {
        entry.retries += 1;
        await db.put("syncQueue", entry);
        failed += 1;
      }
    } catch {
      entry.retries += 1;
      await db.put("syncQueue", entry);
      failed += 1;
    }
  }
  return { processed, failed };
}

export async function registerBackgroundSync(): Promise<void> {
  if ("serviceWorker" in navigator) {
    try {
      const reg = await navigator.serviceWorker.ready;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if ("sync" in (reg as any)) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (reg as any).sync.register("order-sync");
      }
    } catch {
      // Background Sync not supported; client-side online flush covers it.
    }
  }
}
