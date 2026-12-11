import type { TrafficStats } from "@/lib/analytics";

const CHART_DAYS = 14;

function lastDays(n: number) {
  const days: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    days.push(d.toLocaleDateString("en-CA", { timeZone: "America/New_York" }));
  }
  return days;
}

function shortDate(isoDay: string) {
  const [y, m, d] = isoDay.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function AdminTraffic({ stats }: { stats: TrafficStats | null }) {
  if (!stats) {
    return (
      <div className="mb-8 rounded-xl border bg-card p-4 text-sm text-muted-foreground">
        Website traffic is unavailable right now.
      </div>
    );
  }

  const { totals, daily, topPages, topSources } = stats;
  const cards = [
    { label: "Visitors today", value: totals.visitorsToday, hint: `${totals.viewsToday} page views` },
    { label: "Visitors, last 7 days", value: totals.visitors7, hint: `${totals.views7} page views` },
    { label: "Visitors, last 30 days", value: totals.visitors30, hint: `${totals.views30} page views` },
  ];

  const byDay = new Map(daily.map((d) => [d.day, d]));
  const chart = lastDays(CHART_DAYS).map((day) => ({ day, views: byDay.get(day)?.views ?? 0, visitors: byDay.get(day)?.visitors ?? 0 }));
  const maxViews = Math.max(1, ...chart.map((d) => d.views));

  return (
    <div className="mb-8 space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {cards.map((s) => (
          <div key={s.label} className="rounded-xl border bg-card p-4">
            <p className="text-2xl font-bold tabular-nums">{s.value}</p>
            <p className="text-sm text-muted-foreground">{s.label}</p>
            <p className="mt-1 text-xs text-muted-foreground/80">{s.hint}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border bg-card p-4">
        <p className="mb-3 text-sm font-medium">Page views, last {CHART_DAYS} days</p>
        <div className="flex h-32 items-end gap-1">
          {chart.map((d) => (
            <div key={d.day} className="flex h-full flex-1 flex-col justify-end" title={`${shortDate(d.day)}: ${d.views} views, ${d.visitors} visitors`}>
              <div className="rounded-t bg-primary/70" style={{ height: `${(d.views / maxViews) * 100}%`, minHeight: d.views ? 2 : 0 }} />
            </div>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-xs text-muted-foreground">
          <span>{shortDate(chart[0].day)}</span>
          <span>{shortDate(chart[chart.length - 1].day)}</span>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border bg-card p-4">
          <p className="mb-2 text-sm font-medium">Top pages, last 30 days</p>
          {topPages.length === 0 ? (
            <p className="text-sm text-muted-foreground">No visits yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr>
                  <th className="pb-1 text-left font-normal">Page</th>
                  <th className="pb-1 text-right font-normal">Views</th>
                  <th className="pb-1 text-right font-normal">Visitors</th>
                </tr>
              </thead>
              <tbody>
                {topPages.map((p) => (
                  <tr key={p.path} className="border-t">
                    <td className="py-1.5 font-mono text-xs">{p.path}</td>
                    <td className="py-1.5 text-right tabular-nums">{p.views}</td>
                    <td className="py-1.5 text-right tabular-nums">{p.visitors}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="rounded-xl border bg-card p-4">
          <p className="mb-2 text-sm font-medium">Where visitors came from, last 30 days</p>
          {topSources.length === 0 ? (
            <p className="text-sm text-muted-foreground">No visits yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr>
                  <th className="pb-1 text-left font-normal">Source</th>
                  <th className="pb-1 text-right font-normal">Visitors</th>
                </tr>
              </thead>
              <tbody>
                {topSources.map((s) => (
                  <tr key={s.source ?? ""} className="border-t">
                    <td className="py-1.5">{s.source === "direct" ? "Direct or unknown" : s.source}</td>
                    <td className="py-1.5 text-right tabular-nums">{s.visitors}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Public website pages only (not the signed-in app or the iPhone app). A visitor is counted once per day; bots are excluded.
      </p>
    </div>
  );
}
