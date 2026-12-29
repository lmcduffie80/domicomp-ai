const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const usdCents = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });

export const STORE_DISCLAIMER =
  "DomiComp AI is not affiliated with, endorsed by, or sponsored by The Home Depot or Lowe's. Prices are estimates based on publicly listed prices and may vary by location and date.";

export const money = (n: number | null | undefined) => (n == null || Number.isNaN(n) ? "—" : usd.format(n));
export const moneyCents = (n: number | null | undefined) => (n == null || Number.isNaN(n) ? "—" : usdCents.format(n));
export const num = (n: number | null | undefined, digits = 0) =>
  n == null ? "—" : n.toLocaleString("en-US", { maximumFractionDigits: digits });
export const shortDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—";
