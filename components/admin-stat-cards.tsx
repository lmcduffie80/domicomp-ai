"use client";

import {
  AlertTriangle,
  Building2,
  ChevronRight,
  CircleDollarSign,
  Crown,
  FileStack,
  Hourglass,
  Search,
  TimerOff,
  Users,
  WalletCards,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { sameView, useOrgView, type OrgView } from "@/components/admin-org-view";

export type StatId = "paid" | "mrr" | "trial" | "expired" | "lapsed" | "founder" | "orgs" | "members" | "deals" | "lookups";
export type Stat = { id: StatId; value: string | number; label: string; hint?: string };

const CARD: Record<StatId, { icon: LucideIcon; tone: string; view: OrgView }> = {
  paid: { icon: WalletCards, tone: "text-emerald-600 bg-emerald-50", view: { filter: "paid", sort: "createdAt", dir: "desc", label: "Paid subscriptions" } },
  mrr: { icon: CircleDollarSign, tone: "text-emerald-600 bg-emerald-50", view: { filter: "paid", sort: "members", dir: "desc", label: "Revenue: paid orgs by seats" } },
  trial: { icon: Hourglass, tone: "text-amber-600 bg-amber-50", view: { filter: "trial", sort: "trialEndsAt", dir: "asc", label: "Active trials, ending soonest" } },
  expired: { icon: TimerOff, tone: "text-slate-600 bg-slate-100", view: { filter: "expired", sort: "trialEndsAt", dir: "desc", label: "Expired trials, most recent" } },
  lapsed: { icon: AlertTriangle, tone: "text-rose-600 bg-rose-50", view: { filter: "lapsed", sort: "createdAt", dir: "desc", label: "Canceled or past due" } },
  founder: { icon: Crown, tone: "text-violet-600 bg-violet-50", view: { filter: "founder", sort: "createdAt", dir: "desc", label: "Comped (founder)" } },
  orgs: { icon: Building2, tone: "text-sky-600 bg-sky-50", view: { filter: "all", sort: "createdAt", dir: "desc", label: "All organizations, newest" } },
  members: { icon: Users, tone: "text-sky-600 bg-sky-50", view: { filter: "all", sort: "members", dir: "desc", label: "Most members" } },
  deals: { icon: FileStack, tone: "text-sky-600 bg-sky-50", view: { filter: "all", sort: "deals", dir: "desc", label: "Most deals" } },
  lookups: { icon: Search, tone: "text-sky-600 bg-sky-50", view: { filter: "all", sort: "lookups", dir: "desc", label: "Most lookups this month" } },
};

export function AdminStatCards({ stats, className }: { stats: Stat[]; className?: string }) {
  const { view, focus } = useOrgView();

  return (
    <div className={cn("grid gap-4", className)}>
      {stats.map((s) => {
        const { icon: Icon, tone, view: target } = CARD[s.id];
        const active = sameView(view, target);
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => focus(target)}
            aria-pressed={active}
            title={active ? "Click to clear this filter" : `Show ${target.label?.toLowerCase()}`}
            className={cn(
              "group relative rounded-xl border bg-card p-4 text-left transition-all",
              "hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              active && "border-primary ring-2 ring-primary/25 shadow-md",
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-2xl font-bold tabular-nums">{s.value}</p>
              <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", tone)}>
                <Icon className="size-4" />
              </span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{s.label}</p>
            {s.hint && <p className="mt-1 text-xs text-muted-foreground/80">{s.hint}</p>}
            <ChevronRight
              className={cn(
                "absolute right-3 bottom-3 size-4 text-primary opacity-0 transition-opacity group-hover:opacity-100",
                active && "opacity-100",
              )}
            />
          </button>
        );
      })}
    </div>
  );
}
