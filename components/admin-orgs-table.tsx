"use client";

import { useState } from "react";
import { Building2, CalendarClock, Check, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { SubscriptionBadge } from "@/components/subscription-badge";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import type { SubscriptionStatus } from "@/lib/subscription-status";
import { fmtDate } from "@/lib/format";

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

const FILTERS: { id: "all" | "paid" | SubscriptionStatus; label: string }[] = [
  { id: "all", label: "All" },
  { id: "paid", label: "Paid" },
  { id: "trial", label: "Trial" },
  { id: "expired", label: "Expired" },
  { id: "canceled", label: "Canceled" },
  { id: "past_due", label: "Past due" },
  { id: "founder", label: "Founder" },
];

type AdminResponse = { status: SubscriptionStatus; trialEndsAt?: number };

const TRIAL_MONTHS = [1, 3, 6, 12];

export function AdminOrgsTable({ rows }: { rows: OrgRow[] }) {
  const [data, setData] = useState(rows);
  const [pending, setPending] = useState<string | null>(null);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");

  const visible = data.filter((r) =>
    filter === "all" ? true : filter === "paid" ? r.status === "pro" || r.status === "team" : r.status === filter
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
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <Button
            key={f.id}
            size="sm"
            variant={filter === f.id ? "secondary" : "ghost"}
            onClick={() => setFilter(f.id)}
            className="text-xs"
          >
            {f.label}
          </Button>
        ))}
      </div>

      <div className="rounded-xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50">
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Organization</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Subscription</th>
              <th className="px-4 py-3 text-right font-medium text-muted-foreground">Members</th>
              <th className="px-4 py-3 text-right font-medium text-muted-foreground">Deals</th>
              <th className="px-4 py-3 text-right font-medium text-muted-foreground">Lookups</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Created</th>
              <th className="px-4 py-3 text-right font-medium text-muted-foreground">Actions</th>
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
                <tr key={org.id} className={`border-b last:border-0 ${i % 2 === 0 ? "" : "bg-muted/20"}`}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                        <Building2 className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <Link href={`/app/admin/orgs/${org.id}`} className="block truncate font-medium hover:underline">
                          {org.name}
                        </Link>
                        {org.slug && <p className="truncate text-xs text-muted-foreground">/{org.slug}</p>}
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-3">
                    <SubscriptionBadge status={org.status} />
                    {(org.status === "trial" || org.status === "expired") && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {org.status === "trial" ? "Ends" : "Ended"} {fmtDate(org.trialEndsAt)}
                        {org.customTrial && " · custom"}
                      </p>
                    )}
                  </td>

                  <td className="px-4 py-3 text-right">
                    <span className="flex items-center justify-end gap-1 text-muted-foreground">
                      <Users className="size-3.5" /> {org.members}
                    </span>
                  </td>

                  <td className="px-4 py-3 text-right font-medium">{org.deals}</td>

                  <td className="px-4 py-3 text-right">
                    <span className={org.lookups > 0 ? "font-medium text-primary" : "text-muted-foreground"}>
                      {org.lookups}
                    </span>
                  </td>

                  <td className="px-4 py-3 text-muted-foreground">{fmtDate(org.createdAt)}</td>

                  <td className="flex items-center justify-end gap-2 px-4 py-3">
                    <Select<string>
                      value={null}
                      disabled={pending === org.id}
                      onValueChange={(v) => v && setTrial(org.id, v === "reset" ? null : Number(v))}
                    >
                      <SelectTrigger size="sm" className="text-xs">
                        <CalendarClock className="size-3" /> Extend trial
                      </SelectTrigger>
                      <SelectContent alignItemWithTrigger={false} align="end">
                        {TRIAL_MONTHS.map((m) => (
                          <SelectItem key={m} value={String(m)}>
                            {m} {m === 1 ? "month" : "months"} from today
                          </SelectItem>
                        ))}
                        {org.customTrial && <SelectItem value="reset">Reset to standard trial</SelectItem>}
                      </SelectContent>
                    </Select>
                    <Button
                      size="sm"
                      variant={comped ? "secondary" : "outline"}
                      disabled={pending === org.id}
                      onClick={() => toggleComped(org.id)}
                      className="gap-1.5 text-xs"
                    >
                      {comped && <Check className="size-3" />}
                      {pending === org.id ? "Saving…" : comped ? "Comped" : "Comp org"}
                    </Button>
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
