"use client";

import { useState } from "react";
import { ArrowDownRight, ArrowUpRight, CalendarDays, Minus, X } from "lucide-react";
import type { TrafficStats } from "@/lib/analytics";
import { cn } from "@/lib/utils";

type Period = 1 | 7 | 30;

/** Calendar days (YYYY-MM-DD) ending at `today`, oldest first. Noon UTC avoids DST edge cases. */
function daysEnding(today: string, n: number) {
  const end = new Date(`${today}T12:00:00Z`).getTime();
  return Array.from({ length: n }, (_, i) => new Date(end - (n - 1 - i) * 86_400_000).toISOString().slice(0, 10));
}

function shortDate(isoDay: string) {
  return new Date(`${isoDay}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

function top<T extends { key: string; visitors: number; views?: number }>(rows: T[], days: Set<string>, getDay: (r: T) => string) {
  const map = new Map<string, { key: string; views: number; visitors: number }>();
  for (const r of rows) {
    if (!days.has(getDay(r))) continue;
    const cur = map.get(r.key) ?? { key: r.key, views: 0, visitors: 0 };
    cur.views += r.views ?? 0;
    cur.visitors += r.visitors;
    map.set(r.key, cur);
  }
  return [...map.values()].sort((a, b) => b.views - a.views || b.visitors - a.visitors).slice(0, 8);
}

function Delta({ now, before, label }: { now: number; before: number; label: string }) {
  if (!before && !now) return <span className="text-muted-foreground/80">No visits yet</span>;
  if (!before) return <span className="text-emerald-600">New activity {label}</span>;
  const pct = Math.round(((now - before) / before) * 100);
  const Icon = pct > 0 ? ArrowUpRight : pct < 0 ? ArrowDownRight : Minus;
  return (
    <span className={cn("inline-flex items-center gap-0.5", pct > 0 ? "text-emerald-600" : pct < 0 ? "text-rose-600" : "text-muted-foreground")}>
      <Icon className="size-3.5" />
      {Math.abs(pct)}% {label}
    </span>
  );
}

export function AdminTraffic({ stats, today }: { stats: TrafficStats | null; today: string }) {
  const [period, setPeriod] = useState<Period>(30);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  if (!stats) {
    return (
      <div className="mb-8 rounded-xl border bg-card p-4 text-sm text-muted-foreground">
        Website traffic is unavailable right now.
      </div>
    );
  }

  const { totals, daily, pagesByDay, sourcesByDay } = stats;
  const byDay = new Map(daily.map((d) => [d.day, d]));
  const sum = (days: string[], k: "views" | "visitors") => days.reduce((s, d) => s + (byDay.get(d)?.[k] ?? 0), 0);
  const last14 = daysEnding(today, 14);
  const yesterday = last14[12];

  const cards: { period: Period; label: string; value: number; views: number; delta: React.ReactNode }[] = [
    {
      period: 1,
      label: "Visitors today",
      value: totals.visitorsToday,
      views: totals.viewsToday,
      delta: <Delta now={totals.visitorsToday} before={sum([yesterday], "visitors")} label="vs yesterday" />,
    },
    {
      period: 7,
      label: "Visitors, last 7 days",
      value: totals.visitors7,
      views: totals.views7,
      delta: <Delta now={totals.visitors7} before={sum(last14.slice(0, 7), "visitors")} label="vs prior 7 days" />,
    },
    { period: 30, label: "Visitors, last 30 days", value: totals.visitors30, views: totals.views30, delta: null },
  ];

  const chartDays = daysEnding(today, period === 30 ? 30 : 14);
  const inPeriod = new Set(daysEnding(today, period));
  const chart = chartDays.map((day) => ({ day, views: byDay.get(day)?.views ?? 0, visitors: byDay.get(day)?.visitors ?? 0 }));
  const maxViews = Math.max(1, ...chart.map((d) => d.views));

  const focusDays = selectedDay ? new Set([selectedDay]) : inPeriod;
  const scope = selectedDay ? shortDate(selectedDay) : period === 1 ? "today" : `last ${period} days`;
  const pages = top(pagesByDay.map((r) => ({ ...r, key: r.path })), focusDays, (r) => r.day);
  const sources = top(sourcesByDay.map((r) => ({ ...r, key: r.source ?? "direct" })), focusDays, (r) => r.day).sort(
    (a, b) => b.visitors - a.visitors,
  );

  const choosePeriod = (p: Period) => {
    setPeriod(p);
    setSelectedDay(null);
  };

  return (
    <div className="mb-8 space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {cards.map((c) => {
          const active = period === c.period && !selectedDay;
          return (
            <button
              key={c.period}
              type="button"
              onClick={() => choosePeriod(c.period)}
              aria-pressed={active}
              className={cn(
                "rounded-xl border bg-card p-4 text-left transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md",
                "focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                active && "border-primary ring-2 ring-primary/25 shadow-md",
              )}
            >
              <p className="text-2xl font-bold tabular-nums">{c.value}</p>
              <p className="text-sm text-muted-foreground">{c.label}</p>
              <p className="mt-1 flex flex-wrap gap-x-2 text-xs text-muted-foreground/80">
                <span>{c.views} page views</span>
                {c.delta}
              </p>
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border bg-card p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium">Page views, last {chartDays.length} days</p>
          {selectedDay ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 py-1 pr-1 pl-3 text-xs font-medium text-primary">
              <CalendarDays className="size-3" /> {shortDate(selectedDay)}
              <button
                type="button"
                aria-label="Clear selected day"
                onClick={() => setSelectedDay(null)}
                className="grid size-5 place-items-center rounded-full hover:bg-primary/15"
              >
                <X className="size-3" />
              </button>
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">Click a bar to see that day</span>
          )}
        </div>
        <div className="relative">
          <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed" />
          <span className="pointer-events-none absolute -top-2 right-0 bg-card pl-1 text-[10px] text-muted-foreground tabular-nums">
            {maxViews}
          </span>
          <div className="flex h-36 items-end gap-1">
            {chart.map((d, i) => {
              const selected = selectedDay === d.day;
              const tipPos = i < 2 ? "left-0" : i > chart.length - 3 ? "right-0" : "left-1/2 -translate-x-1/2";
              const dim = selectedDay ? !selected : !inPeriod.has(d.day);
              return (
                <button
                  key={d.day}
                  type="button"
                  onClick={() => setSelectedDay(selected ? null : d.day)}
                  aria-label={`${shortDate(d.day)}: ${d.views} views, ${d.visitors} visitors`}
                  className="group relative flex h-full flex-1 flex-col justify-end rounded-t outline-none hover:bg-muted/60 focus-visible:bg-muted/60"
                >
                  <span
                    className={cn(
                      "block rounded-t transition-colors",
                      selected ? "bg-primary" : dim ? "bg-primary/25 group-hover:bg-primary/50" : "bg-primary/70 group-hover:bg-primary",
                    )}
                    style={{ height: `${(d.views / maxViews) * 100}%`, minHeight: d.views ? 3 : 0 }}
                  />
                  <span
                    className={cn(
                      "pointer-events-none absolute bottom-full z-10 mb-1 hidden rounded-md bg-foreground px-2 py-1 text-left text-[11px] leading-tight whitespace-nowrap text-background shadow-lg group-hover:block group-focus-visible:block",
                      tipPos,
                    )}
                  >
                    <span className="block font-semibold">{shortDate(d.day)}</span>
                    {d.views} views · {d.visitors} visitors
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="mt-1 flex justify-between text-xs text-muted-foreground">
          <span>{shortDate(chart[0].day)}</span>
          <span>{shortDate(chart[chart.length - 1].day)}</span>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <BreakdownCard
          title={`Top pages, ${scope}`}
          head="Page"
          rows={pages.map((p) => ({ key: p.key, label: <span className="font-mono text-xs">{p.key}</span>, primary: p.views, secondary: p.visitors }))}
          primaryLabel="Views"
          secondaryLabel="Visitors"
        />
        <BreakdownCard
          title={`Where visitors came from, ${scope}`}
          head="Source"
          rows={sources.map((s) => ({ key: s.key, label: s.key === "direct" ? "Direct or unknown" : s.key, primary: s.visitors }))}
          primaryLabel="Visitors"
        />
      </div>

      <p className="text-xs text-muted-foreground">
        Public website pages only (not the signed-in app or the iPhone app). A visitor is counted once per day; bots are excluded.
      </p>
    </div>
  );
}

function BreakdownCard({
  title,
  head,
  rows,
  primaryLabel,
  secondaryLabel,
}: {
  title: string;
  head: string;
  rows: { key: string; label: React.ReactNode; primary: number; secondary?: number }[];
  primaryLabel: string;
  secondaryLabel?: string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.primary));
  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="mb-2 text-sm font-medium">{title}</p>
      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">No visits in this range.</p>
      ) : (
        <table className="w-full text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr>
              <th className="pb-1 text-left font-normal">{head}</th>
              <th className="pb-1 text-right font-normal">{primaryLabel}</th>
              {secondaryLabel && <th className="pb-1 text-right font-normal">{secondaryLabel}</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="border-t">
                <td className="relative py-1.5 pr-2">
                  <span
                    className="absolute inset-y-1 left-0 rounded bg-primary/10"
                    style={{ width: `${(r.primary / max) * 100}%` }}
                    aria-hidden
                  />
                  <span className="relative pl-1.5">{r.label}</span>
                </td>
                <td className="py-1.5 text-right tabular-nums">{r.primary}</td>
                {secondaryLabel && <td className="py-1.5 text-right tabular-nums">{r.secondary}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
