import { useEffect, useState } from "react";
import { saveSetting, getSetting, seed, resetDB } from "../lib/db";
import { flushSync } from "../lib/sync";
import { Button } from "../components/ui/button";
import { Card, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Badge } from "../components/ui/badge";

export default function Settings() {
  const [appName, setAppName] = useState("BTS");
  const [apiBase, setApiBase] = useState("");
  const [syncStatus, setSyncStatus] = useState("");
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [swSupported, setSwSupported] = useState(false);

  useEffect(() => {
    (async () => {
      const [name, base] = await Promise.all([getSetting("appName"), getSetting("apiBase")]);
      if (name) setAppName(name);
      if (base) setApiBase(base);
      setSwSupported("serviceWorker" in navigator);
    })();

    const onPrompt = (e: any) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  async function save() {
    await saveSetting("appName", appName);
    await saveSetting("apiBase", apiBase);
    setSyncStatus("Settings saved.");
  }

  async function doSync() {
    const res = await flushSync();
    setSyncStatus(`Synced: ${res.processed} processed, ${res.failed} failed.`);
    setTimeout(() => setSyncStatus(""), 4000);
  }

  async function handleInstall() {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    setInstallPrompt(null);
    setSyncStatus(`Install ${outcome}.`);
    setTimeout(() => setSyncStatus(""), 4000);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-200">Settings</h1>
        <Badge variant={swSupported ? "success" : "default"}>
          Service Worker {swSupported ? "supported" : "not supported"}
        </Badge>
      </div>

      <Card>
        <CardTitle>General</CardTitle>
        <div className="p-4 space-y-4">
          <div>
            <label className="block text-xs text-slate-500 mb-1">App name</label>
            <Input
              value={appName}
              onChange={(e) => setAppName(e.target.value)}
              placeholder="BTS"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">API base (relative, e.g. /api)</label>
            <Input
              value={apiBase}
              onChange={(e) => setApiBase(e.target.value)}
              placeholder="/api"
            />
          </div>
          <Button onClick={save}>Save settings</Button>
          {syncStatus && <p className="text-sm text-emerald-400">{syncStatus}</p>}
        </div>
      </Card>

      <Card>
        <CardTitle>Offline data & sync</CardTitle>
        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Background sync</p>
              <p className="text-xs text-slate-500">
                Pushes queued orders to the API when online.
              </p>
            </div>
            <Button size="sm" onClick={doSync}>Sync now</Button>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Seed sample data</p>
              <p className="text-xs text-slate-500">
                Adds default menu items and tables.
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={() => { seed(); setSyncStatus("Seeded."); }}>
              Seed
            </Button>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Reset local database</p>
              <p className="text-xs text-slate-500">
                Clears all offline orders/tables/menu.
              </p>
            </div>
            <Button size="sm" variant="destructive" onClick={() => { resetDB(); setSyncStatus("Reset."); }}>
              Reset
            </Button>
          </div>
        </div>
      </Card>

      <Card>
        <CardTitle>Install (PWA)</CardTitle>
        <div className="p-4 space-y-3">
          <p className="text-sm text-slate-600">
            Install BTS on your phone or PC for offline use.
          </p>
          {installPrompt ? (
            <Button onClick={handleInstall}>Install App</Button>
          ) : swSupported ? (
            <p className="text-sm text-slate-500">
              Use "Add to Home Screen" (iOS) or "Install" (Android/Chrome) from
              your browser menu.
            </p>
          ) : (
            <p className="text-sm text-slate-500">PWA install not supported in this browser.</p>
          )}
        </div>
      </Card>
    </div>
  );
}
