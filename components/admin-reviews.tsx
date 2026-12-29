"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { StarRow } from "@/components/star-row";
import { fmtDate } from "@/lib/format";

export type AdminReviewRow = {
  id: string;
  rating: number;
  comment: string;
  displayName: string;
  displayRole: string;
  email: string;
  orgId: string | null;
  orgName?: string;
  allowPublic: boolean;
  approved: boolean;
  updatedAt: number;
};

type Action = "approve_review" | "hide_review" | "delete_review";

export function AdminReviews({ initial }: { initial: AdminReviewRow[] }) {
  const [rows, setRows] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);

  const avg = rows.length ? rows.reduce((s, r) => s + r.rating, 0) / rows.length : 0;

  async function act(row: AdminReviewRow, action: Action) {
    if (action === "delete_review" && !confirm(`Delete ${row.displayName}'s review? This can't be undone.`)) return;
    setBusy(row.id);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, reviewId: row.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Something went wrong");
      setRows((rs) =>
        action === "delete_review"
          ? rs.filter((r) => r.id !== row.id)
          : rs.map((r) => (r.id === row.id ? { ...r, approved: action === "approve_review" } : r)),
      );
      toast.success(
        action === "approve_review" ? "Now showing on the homepage" : action === "hide_review" ? "Hidden from the homepage" : "Review deleted",
      );
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  if (!rows.length) {
    return <p className="rounded-xl border px-4 py-8 text-center text-sm text-muted-foreground">No customer reviews yet.</p>;
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <StarRow rating={Math.round(avg)} />
        <span>
          {avg.toFixed(1)} average from {rows.length} review{rows.length === 1 ? "" : "s"} ·{" "}
          {rows.filter((r) => r.approved).length} on the homepage
        </span>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {rows.map((r) => (
          <div key={r.id} className="flex flex-col rounded-xl border p-4">
            <div className="mb-2 flex items-start justify-between gap-3">
              <StarRow rating={r.rating} />
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  r.approved
                    ? "bg-emerald-100 text-emerald-800"
                    : r.allowPublic
                      ? "bg-amber-100 text-amber-800"
                      : "bg-muted text-muted-foreground"
                }`}
              >
                {r.approved ? "On homepage" : r.allowPublic ? "Awaiting approval" : "Private feedback"}
              </span>
            </div>
            <p className="mb-3 flex-1 text-sm whitespace-pre-wrap">
              {r.comment || <span className="text-muted-foreground italic">No comment</span>}
            </p>
            <p className="text-xs text-muted-foreground">
              {r.displayName}
              {r.displayRole && ` · ${r.displayRole}`} · {r.email}
              {r.orgId && (
                <>
                  {" · "}
                  <Link href={`/app/admin/orgs/${r.orgId}`} className="hover:underline">
                    {r.orgName ?? "Deleted org"}
                  </Link>
                </>
              )}
              {" · "}
              {fmtDate(r.updatedAt)}
            </p>
            <div className="mt-3 flex gap-1.5">
              {r.allowPublic && !r.approved && (
                <Button size="sm" disabled={busy === r.id} onClick={() => act(r, "approve_review")}>
                  Show on homepage
                </Button>
              )}
              {r.approved && (
                <Button size="sm" variant="outline" disabled={busy === r.id} onClick={() => act(r, "hide_review")}>
                  Hide from homepage
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                className="text-destructive"
                disabled={busy === r.id}
                onClick={() => act(r, "delete_review")}
              >
                Delete
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
