"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/** Where the visit came from: utm_source, Facebook's fbclid, or the external referrer's host. */
function visitSource(): string | null {
  const params = new URLSearchParams(window.location.search);
  const utm = params.get("utm_source");
  if (utm) return utm;
  if (params.has("fbclid")) return "facebook.com";
  if (!document.referrer) return null;
  try {
    const host = new URL(document.referrer).hostname.replace(/^(www|m|l|lm)\./, "");
    return host && host !== window.location.hostname.replace(/^www\./, "") ? host : null;
  } catch {
    return null;
  }
}

export function PageViewTracker() {
  const pathname = usePathname();
  const firstView = useRef(true);

  useEffect(() => {
    if (!pathname || pathname.startsWith("/app")) return;
    const source = firstView.current ? (visitSource() ?? "direct") : null;
    firstView.current = false;
    const body = JSON.stringify({ path: pathname, source });
    if (!navigator.sendBeacon?.("/api/track", new Blob([body], { type: "application/json" }))) {
      fetch("/api/track", { method: "POST", body, keepalive: true }).catch(() => {});
    }
  }, [pathname]);

  return null;
}
