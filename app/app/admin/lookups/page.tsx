import Link from "next/link";
import { requireSuperAdmin } from "@/lib/admin";
import { listAllOrgs, peopleById } from "@/lib/admin-data";
import { fmtDate } from "@/lib/format";
import {
  HISTORY_PAGE_SIZE,
  LOOKUP_LOG_STARTED_AT,
  lookupUserIds,
  searchLookupHistory,
  type HistoryFilters,
} from "@/lib/lookup-history";
import { AdminHeader } from "@/components/admin-header";
import { AdminLookupsTable, type AdminLookupRow } from "@/components/admin-lookups-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const instant = false;

export const metadata = { title: "Lookup history · Admin · DomiComp AI" };

type SearchParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
const selectClass = "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm";
const labelClass = "mb-1 block text-xs font-medium text-muted-foreground";

function parseFilters(sp: SearchParams): HistoryFilters {
  const status = one(sp.status);
  const source = one(sp.source);
  return {
    q: one(sp.q),
    orgId: one(sp.org),
    userId: one(sp.person),
    status: status === "ok" || status === "failed" ? status : undefined,
    source: source === "lookups" || source === "deals" ? source : undefined,
    from: one(sp.from),
    to: one(sp.to),
    page: Math.max(1, Number.parseInt(one(sp.page) ?? "1", 10) || 1),
  };
}

export default async function AdminLookupHistoryPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireSuperAdmin();
  const sp = await searchParams;
  const filters = parseFilters(sp);

  const [orgs, userIds, history] = await Promise.all([listAllOrgs(), lookupUserIds(), searchLookupHistory(filters)]);
  const people = await peopleById(userIds).catch((e) => {
    console.error("Admin: could not load lookup names", e);
    return {} as Awaited<ReturnType<typeof peopleById>>;
  });
  const orgNames = Object.fromEntries(orgs.map((o) => [o.id, o.name]));

  const rows: AdminLookupRow[] = history.entries.map((e) => ({
    ...e,
    orgName: orgNames[e.orgId],
    person: e.userId ? (people[e.userId]?.name ?? "Deleted user") : "Not recorded",
  }));

  const pages = Math.max(1, Math.ceil(history.total / HISTORY_PAGE_SIZE));
  const pageHref = (page: number) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) {
      const value = one(v);
      if (value && k !== "page") params.set(k, value);
    }
    if (page > 1) params.set("page", String(page));
    const qs = params.toString();
    return `/app/admin/lookups${qs ? `?${qs}` : ""}`;
  };
  const first = history.total ? (filters.page - 1) * HISTORY_PAGE_SIZE + 1 : 0;
  const last = Math.min(filters.page * HISTORY_PAGE_SIZE, history.total);
  const hasFilters = Object.keys(sp).some((k) => k !== "page" && one(sp[k]));

  return (
    <div className="min-h-dvh bg-background">
      <AdminHeader backHref="/app/admin" backLabel="Admin" />

      <main className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="text-2xl font-bold">Lookup history</h1>
        <p className="mt-1 mb-6 text-sm text-muted-foreground">
          Every property search by every customer. Searches have been recorded since {fmtDate(LOOKUP_LOG_STARTED_AT.getTime())}.
          Before that, each customer&apos;s saved deals are shown instead; those don&apos;t record who searched or whether a search failed.
        </p>

        <form method="get" className="mb-6 grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <label htmlFor="q" className={labelClass}>Address contains</label>
            <Input id="q" name="q" defaultValue={filters.q} placeholder="e.g. Cedar Ridge or Tifton" />
          </div>
          <div>
            <label htmlFor="org" className={labelClass}>Customer</label>
            <select id="org" name="org" defaultValue={filters.orgId ?? ""} className={selectClass}>
              <option value="">All customers</option>
              {[...orgs].sort((a, b) => a.name.localeCompare(b.name)).map((o) => (
                <option key={o.id} value={o.id}>{o.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="person" className={labelClass}>Person</label>
            <select id="person" name="person" defaultValue={filters.userId ?? ""} className={selectClass}>
              <option value="">Everyone</option>
              {userIds
                .map((id) => ({ id, name: people[id]?.name ?? "Deleted user", email: people[id]?.email }))
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}{p.email && p.email !== p.name ? ` (${p.email})` : ""}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label htmlFor="status" className={labelClass}>Result</label>
            <select id="status" name="status" defaultValue={filters.status ?? ""} className={selectClass}>
              <option value="">Any result</option>
              <option value="ok">Succeeded</option>
              <option value="failed">Failed</option>
            </select>
          </div>
          <div>
            <label htmlFor="source" className={labelClass}>Source</label>
            <select id="source" name="source" defaultValue={filters.source ?? ""} className={selectClass}>
              <option value="">Searches and older saved deals</option>
              <option value="lookups">Recorded searches only</option>
              <option value="deals">Older saved deals only</option>
            </select>
          </div>
          <div>
            <label htmlFor="from" className={labelClass}>From</label>
            <Input id="from" name="from" type="date" defaultValue={filters.from} />
          </div>
          <div>
            <label htmlFor="to" className={labelClass}>To</label>
            <Input id="to" name="to" type="date" defaultValue={filters.to} />
          </div>
          <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-4">
            <Button type="submit">Apply filters</Button>
            {hasFilters && (
              <Link href="/app/admin/lookups" className="px-2 text-sm text-muted-foreground hover:text-foreground">
                Clear
              </Link>
            )}
          </div>
        </form>

        <p className="mb-3 text-sm text-muted-foreground">
          {history.total
            ? `Showing ${first}–${last} of ${history.total}${history.failed ? ` · ${history.failed} failed` : ""}`
            : "No matches."}
        </p>

        <AdminLookupsTable rows={rows} showOrg filterable={false} />

        {pages > 1 && (
          <nav className="mt-4 flex items-center justify-between text-sm">
            {filters.page > 1 ? (
              <Link href={pageHref(filters.page - 1)} className="hover:underline">← Newer</Link>
            ) : (
              <span />
            )}
            <span className="text-muted-foreground">Page {filters.page} of {pages}</span>
            {filters.page < pages ? (
              <Link href={pageHref(filters.page + 1)} className="hover:underline">Older →</Link>
            ) : (
              <span />
            )}
          </nav>
        )}
      </main>
    </div>
  );
}
