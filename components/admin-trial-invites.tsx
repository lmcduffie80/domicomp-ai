"use client";

import { useState } from "react";
import { Mail, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { PendingTrialInvite } from "@/lib/trial-invites";

const MONTH_OPTIONS = [1, 3, 6, 12];
const monthsLabel = (m: number) => `${m} ${m === 1 ? "month" : "months"}`;
const fmtDate = (ms: number) =>
  new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export function AdminTrialInvites({ invites }: { invites: PendingTrialInvite[] }) {
  const [pending, setPending] = useState(invites);
  const [email, setEmail] = useState("");
  const [months, setMonths] = useState(6);
  const [sending, setSending] = useState(false);
  const [revoking, setRevoking] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "invite_trial", email, months }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMessage({ tone: "error", text: json.error ?? "Something went wrong" });
        return;
      }
      setPending((prev) => [json.invite, ...prev]);
      setMessage({ tone: "ok", text: `Invite sent to ${json.invite.email} with ${monthsLabel(months)} free.` });
      setEmail("");
    } finally {
      setSending(false);
    }
  }

  async function revoke(id: string) {
    setRevoking(id);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "revoke_invite", invitationId: id }),
      });
      if (res.ok) setPending((prev) => prev.filter((i) => i.id !== id));
    } finally {
      setRevoking(null);
    }
  }

  return (
    <div className="mb-8 rounded-xl border bg-card p-4">
      <form onSubmit={send} className="flex flex-wrap items-end gap-2">
        <div className="min-w-56 flex-1">
          <label htmlFor="trial-invite-email" className="mb-1 block text-xs font-medium text-muted-foreground">
            Email
          </label>
          <Input
            id="trial-invite-email"
            type="email"
            required
            placeholder="realtor@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div>
          <span className="mb-1 block text-xs font-medium text-muted-foreground">Free trial</span>
          <Select<number> value={months} onValueChange={(v) => v && setMonths(v)}>
            <SelectTrigger className="w-32">
              <SelectValue>{(v: number) => monthsLabel(v)}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {MONTH_OPTIONS.map((m) => (
                <SelectItem key={m} value={m}>
                  {monthsLabel(m)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button type="submit" disabled={sending} className="gap-1.5">
          <Send className="size-3.5" /> {sending ? "Sending…" : "Send invite"}
        </Button>
      </form>
      <p className="mt-2 text-xs text-muted-foreground">
        They create their own account and workspace. The trial starts when the workspace is created.
      </p>
      {message && (
        <p className={`mt-2 text-sm ${message.tone === "ok" ? "text-emerald-700" : "text-red-600"}`}>{message.text}</p>
      )}

      {pending.length > 0 && (
        <ul className="mt-4 divide-y border-t">
          {pending.map((inv) => (
            <li key={inv.id} className="flex items-center gap-3 py-2.5 text-sm">
              <Mail className="size-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate font-medium">{inv.email}</span>
              <span className="text-xs text-muted-foreground">
                {monthsLabel(inv.months)} · sent {fmtDate(inv.createdAt)} · not signed up yet
              </span>
              <Button
                size="sm"
                variant="ghost"
                disabled={revoking === inv.id}
                onClick={() => revoke(inv.id)}
                className="gap-1 text-xs"
              >
                <X className="size-3" /> {revoking === inv.id ? "Revoking…" : "Revoke"}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
