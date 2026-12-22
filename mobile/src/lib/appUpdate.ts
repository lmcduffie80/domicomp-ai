import { useEffect, useState } from "react";
import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";

type AppVersionConfig = { ios?: { minVersion: string; storeUrl: string } };

export function isOlderVersion(current: string, minimum: string) {
  const a = current.split(".").map(Number);
  const b = minimum.split(".").map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const diff = (a[i] || 0) - (b[i] || 0);
    if (diff !== 0) return diff < 0;
  }
  return false;
}

/** Returns the App Store URL when the installed iOS app is below the server's minimum version. Fails open when offline. */
export function useRequiredUpdate() {
  const [storeUrl, setStoreUrl] = useState<string | null>(null);

  useEffect(() => {
    if (Capacitor.getPlatform() !== "ios") return;
    let cancelled = false;
    const check = async () => {
      try {
        const [{ version }, res] = await Promise.all([App.getInfo(), fetch("https://domicomp-ai.com/api/app-version")]);
        if (!res.ok) return;
        const { ios } = (await res.json()) as AppVersionConfig;
        if (!cancelled && ios && isOlderVersion(version, ios.minVersion)) setStoreUrl(ios.storeUrl);
      } catch {
        // Offline or server unreachable: never block the app on a failed check.
      }
    };
    void check();
    const sub = App.addListener("resume", check);
    return () => {
      cancelled = true;
      void sub.then((s) => s.remove());
    };
  }, []);

  return storeUrl;
}
