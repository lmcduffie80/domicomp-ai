const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const usdCents = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });

export const money = (n: number | null | undefined) => (n == null || Number.isNaN(n) ? "—" : usd.format(n));
export const moneyCents = (n: number | null | undefined) => (n == null || Number.isNaN(n) ? "—" : usdCents.format(n));
export const num = (n: number | null | undefined, digits = 0) =>
  n == null ? "—" : n.toLocaleString("en-US", { maximumFractionDigits: digits });
export const shortDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—";

export const STORE_DISCLAIMER =
  "DomiComp AI is not affiliated with, endorsed by, or sponsored by The Home Depot or Lowe's. Prices are estimates based on publicly listed prices and may vary by location and date.";

/** Admin times are shown, and admin date filters applied, in the business's local zone. A fixed zone also keeps server and browser rendering identical. */
export const ADMIN_TZ = "America/New_York";
export const fmtDate = (ms: number) =>
  new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: ADMIN_TZ });
export const fmtDateTime = (ms: number) =>
  new Date(ms).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: ADMIN_TZ,
  });

export async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({ error: `Request failed (${res.status})` }));
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data as T;
}
