"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, CalendarClock, Check, Filter, Settings2, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { SubscriptionBadge } from "@/components/subscription-badge";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
} from "@/components/ui/select";
import type { SubscriptionStatus } from "@/lib/subscription-status";
import { fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { DEFAULT_VIEW, ORGS_ANCHOR, useOrgView, type OrgFilter, type OrgSortKey } from "@/components/admin-org-view";

type OrgRow = {
  id: string;
  name: string;
  slug: string;
  status: SubscriptionStatus;
  trialEndsAt: number;
  customTrial: boolean;
  members: number;
  deals: number;
  lookups: number;
  createdAt: number;
};

const FILTERS: { id: OrgFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "paid", label: "Paid" },
  { id: "trial", label: "Trial" },
  { id: "expired", label: "Expired" },
  { id: "canceled", label: "Canceled" },
  { id: "past_due", label: "Past due" },
  { id: "founder", label: "Founder" },
];

function matches(status: SubscriptionStatus, filter: OrgFilter) {
  if (filter === "all") return true;
  if (filter === "paid") return status === "pro" || status === "team";
  if (filter === "lapsed") return status === "canceled" || status === "past_due";
  return status === filter;
}

function SortHeader({ k, children, align = "left" }: { k: OrgSortKey; children: React.ReactNode; align?: "left" | "right" }) {
  const { view, setView } = useOrgView();
  const active = view.sort === k;
  const Icon = !active ? ArrowUpDown : view.dir === "asc" ? ArrowUp : ArrowDown;
  const firstDir = k === "name" || k === "trialEndsAt" ? "asc" : "desc";
  return (
    <th className={cn("px-3 py-3 font-medium whitespace-nowrap text-muted-foreground", align === "right" ? "text-right" : "text-left")}>
      <button
        type="button"
        onClick={() =>
          setView({ ...view, sort: k, dir: active ? (view.dir === "asc" ? "desc" : "asc") : firstDir, label: undefined })
        }
        className={cn("inline-flex items-center gap-1 hover:text-foreground", active && "text-foreground")}
      >
        {children}
        <Icon className={cn("size-3", !active && "opacity-40")} />
      </button>
    </th>
  );
}

type AdminResponse = { status: SubscriptionStatus; trialEndsAt?: number };

const TRIAL_MONTHS = [1, 3, 6, 12];

export function AdminOrgsTable({ rows }: { rows: OrgRow[] }) {
  const [data, setData] = useState(rows);
  const [pending, setPending] = useState<string | null>(null);
  const { view, setView } = useOrgView();

  const sign = view.dir === "asc" ? 1 : -1;
  const visible = data
    .filter((r) => matches(r.status, view.filter))
    .sort((a, b) =>
      view.sort === "name" ? sign * a.name.localeCompare(b.name) : sign * (a[view.sort] - b[view.sort]) || b.createdAt - a.createdAt,
    );

  async function adminAction(orgId: string, body: Record<string, unknown>, patch: (json: AdminResponse) => Partial<OrgRow>) {
    setPending(orgId);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, orgId }),
      });
      const json = await res.json();
      if (res.ok) {
        setData((prev) => prev.map((r) => (r.id === orgId ? { ...r, ...patch(json) } : r)));
      }
    } finally {
      setPending(null);
    }
  }

  const toggleComped = (orgId: string) =>
    adminAction(orgId, { action: "toggle_comped" }, (json) => ({ status: json.status }));

  const setTrial = (orgId: string, months: number | null) =>
    adminAction(orgId, { action: "set_trial", months }, (json) => ({
      status: json.status,
      trialEndsAt: json.trialEndsAt!,
      customTrial: months !== null,
    }));

  return (
    <div id={ORGS_ANCHOR} className="scroll-mt-28 space-y-3">
      <div className="flex flex-wrap items-center gap-1.5">
        {FILTERS.map((f) => (
          <Button
            key={f.id}
            size="sm"
            variant={view.filter === f.id ? "secondary" : "ghost"}
            onClick={() => setView({ ...view, filter: f.id, label: undefined })}
            className="text-xs"
          >
            {f.label}
          </Button>
        ))}
        {view.label && (
          <span className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 py-1 pr-1 pl-3 text-xs font-medium text-primary">
            <Filter className="size-3" />
            {view.label} · {visible.length}
            <button
              type="button"
              aria-label="Clear filter"
              onClick={() => setView(DEFAULT_VIEW)}
              className="grid size-5 place-items-center rounded-full hover:bg-primary/15"
            >
              <X className="size-3" />
            </button>
          </span>
        )}
      </div>

      <div className="rounded-xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50">
              <SortHeader k="name">Organization</SortHeader>
              <SortHeader k="trialEndsAt">Subscription</SortHeader>
              <SortHeader k="members" align="right">Members</SortHeader>
              <SortHeader k="deals" align="right">Deals</SortHeader>
              <SortHeader k="lookups" align="right">Lookups</SortHeader>
              <SortHeader k="createdAt">Created</SortHeader>
              <th className="px-3 py-3 text-right font-medium text-muted-foreground">Actions</th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                  No organizations match this filter.
                </td>
              </tr>
            )}
            {visible.map((org, i) => {
              const comped = org.status === "founder";
              return (
                <tr key={org.id} className={`border-b last:border-0 hover:bg-muted/40 ${i % 2 === 0 ? "" : "bg-muted/20"}`}>
                  <td className="px-3 py-3">
                    <Link
                      href={`/app/admin/orgs/${org.id}`}
                      title={org.name}
                      className="block max-w-52 truncate font-medium hover:underline"
                    >
                      {org.name}
                    </Link>
                  </td>

                  <td className="px-3 py-3 whitespace-nowrap">
                    <SubscriptionBadge status={org.status} />
                    {(org.status === "trial" || org.status === "expired") && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {org.status === "trial" ? "Ends" : "Ended"} {fmtDate(org.trialEndsAt)}
                        {org.customTrial && " · custom"}
                      </p>
                    )}
                  </td>

                  <td className="px-3 py-3 text-right">
                    <span className="flex items-center justify-end gap-1 text-muted-foreground">
                      <Users className="size-3.5" /> {org.members}
                    </span>
                  </td>

                  <td className="px-3 py-3 text-right font-medium tabular-nums">{org.deals}</td>

                  <td className="px-3 py-3 text-right tabular-nums">
                    <span className={org.lookups > 0 ? "font-medium text-primary" : "text-muted-foreground"}>
                      {org.lookups}
                    </span>
                  </td>

                  <td className="px-3 py-3 whitespace-nowrap text-muted-foreground">{fmtDate(org.createdAt)}</td>

                  <td className="px-3 py-3 text-right">
                    <Select<string>
                      value={null}
                      disabled={pending === org.id}
                      onValueChange={(v) => {
                        if (!v) return;
                        if (v === "comp") return toggleComped(org.id);
                        setTrial(org.id, v === "reset" ? null : Number(v));
                      }}
                    >
                      <SelectTrigger size="sm" className="ml-auto text-xs">
                        <Settings2 className="size-3" /> {pending === org.id ? "Saving…" : "Manage"}
                      </SelectTrigger>
                      <SelectContent alignItemWithTrigger={false} align="end" className="w-auto min-w-60">
                        <SelectGroup>
                          <SelectLabel className="flex items-center gap-1.5">
                            <CalendarClock className="size-3" /> Extend trial
                          </SelectLabel>
                          {TRIAL_MONTHS.map((m) => (
                            <SelectItem key={m} value={String(m)}>
                              {m} {m === 1 ? "month" : "months"} from today
                            </SelectItem>
                          ))}
                          {org.customTrial && <SelectItem value="reset">Reset to standard trial</SelectItem>}
                        </SelectGroup>
                        <SelectSeparator />
                        <SelectItem value="comp">
                          {comped ? <><Check className="size-3.5" /> Comped · remove free access</> : "Comp org (free access)"}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
