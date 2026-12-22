"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, FileText, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fmtDateTime, money } from "@/lib/format";

export type AdminLookupRow = {
  id: string;
  /** "deal" rows come from saved deals created before the lookup log existed. */
  source?: "lookup" | "deal";
  dealId?: string | null;
  orgId: string;
  orgName?: string;
  person: string;
  address: string;
  ok: boolean;
  error: string | null;
  compCount: number | null;
  avmPrice: number | null;
  durationMs: number | null;
  createdAt: number;
};

export function AdminLookupsTable({
  rows,
  showOrg = false,
  filterable = true,
}: {
  rows: AdminLookupRow[];
  showOrg?: boolean;
  /** Show the quick All / Failed toggle. Off when the page filters on the server instead. */
  filterable?: boolean;
}) {
  const [failedOnly, setFailedOnly] = useState(false);
  const failed = rows.filter((r) => !r.ok).length;
  const visible = filterable && failedOnly ? rows.filter((r) => !r.ok) : rows;

  return (
    <div className="space-y-3">
      {filterable && (
        <div className="flex gap-1.5">
          <Button size="sm" variant={failedOnly ? "ghost" : "secondary"} onClick={() => setFailedOnly(false)} className="text-xs">
            All ({rows.length})
          </Button>
          <Button size="sm" variant={failedOnly ? "secondary" : "ghost"} onClick={() => setFailedOnly(true)} className="text-xs">
            Failed ({failed})
          </Button>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50 text-left text-muted-foreground">
              <th className="px-4 py-3 font-medium">When</th>
              {showOrg && <th className="px-4 py-3 font-medium">Customer</th>}
              <th className="px-4 py-3 font-medium">Person</th>
              <th className="px-4 py-3 font-medium">Address searched</th>
              <th className="px-4 py-3 font-medium">Result</th>
              <th className="px-4 py-3 text-right font-medium">Time</th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={showOrg ? 6 : 5} className="px-4 py-10 text-center text-muted-foreground">
                  {failedOnly ? "No failed lookups." : "No lookups found."}
                </td>
              </tr>
            )}
            {visible.map((r, i) => (
              <tr key={r.id} className={`border-b align-top last:border-0 ${i % 2 ? "bg-muted/20" : ""}`}>
                <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{fmtDateTime(r.createdAt)}</td>
                {showOrg && (
                  <td className="px-4 py-3">
                    <Link href={`/app/admin/orgs/${r.orgId}`} className="font-medium hover:underline">
                      {r.orgName ?? "Deleted org"}
                    </Link>
                  </td>
                )}
                <td className="px-4 py-3">{r.person}</td>
                <td className="px-4 py-3 font-medium">{r.address || <span className="text-muted-foreground">(blank)</span>}</td>
                <td className="px-4 py-3">
                  {r.source === "deal" ? (
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                      <FileText className="size-3.5 shrink-0" />
                      <Link href={`/app/admin/orgs/${r.orgId}/deals/${r.dealId}`} className="hover:underline">
                        Saved deal
                      </Link>
                      {r.compCount != null && ` · ${r.compCount} comps`}
                      {r.avmPrice != null && ` · AVM ${money(r.avmPrice)}`}
                    </span>
                  ) : r.ok ? (
                    <span className="flex items-center gap-1.5 text-emerald-700">
                      <CheckCircle2 className="size-3.5 shrink-0" />
                      {r.compCount ?? 0} comps{r.avmPrice != null && ` · AVM ${money(r.avmPrice)}`}
                    </span>
                  ) : (
                    <span className="flex items-start gap-1.5 text-red-700">
                      <XCircle className="mt-0.5 size-3.5 shrink-0" />
                      {r.error ?? "Failed"}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap text-muted-foreground tabular-nums">
                  {r.durationMs == null ? "—" : `${(r.durationMs / 1000).toFixed(1)}s`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
