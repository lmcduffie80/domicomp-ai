"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { dealNumbers } from "@/lib/calc";
import { money } from "@/lib/format";
import type { Deal, DealSettings } from "@/lib/schemas";
import type { UpdateDeal } from "@/components/types";

export function DealSummary({ deal, update, compact = false }: { deal: Deal; update: UpdateDeal; compact?: boolean }) {
  const n = dealNumbers(deal);
  const set = (patch: Partial<DealSettings>) => update((d) => ({ ...d, settings: { ...d.settings, ...patch } }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Deal summary</CardTitle>
        <CardDescription className="truncate">{deal.address || "No property selected"}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="grid grid-cols-2 gap-3">
          <Stat label="Max offer" value={money(n.mao)} highlight hint={`${deal.settings.maoPct}% of ARV − rehab`} />
          <Stat
            label="Est. profit"
            value={n.profit != null ? money(n.profit) : "—"}
            hint={n.roi != null ? `${(n.roi * 100).toFixed(1)}% ROI` : "Enter a purchase price"}
            tone={n.profit == null ? undefined : n.profit >= 0 ? "good" : "bad"}
          />
        </div>

        <div className="grid gap-2">
          <Field label="Purchase / asking price" value={deal.settings.purchasePrice || ""} format={money} onChange={(v) => set({ purchasePrice: v })} />
          {n.purchase > 0 && n.mao > 0 && (
            <Badge className={n.purchase <= n.mao ? "w-fit bg-emerald-600" : "w-fit bg-red-600"}>
              {n.purchase <= n.mao ? "Under max offer" : `${money(n.purchase - n.mao)} over max offer`}
            </Badge>
          )}
        </div>

        {!compact && (
          <dl className="grid gap-1.5 rounded-lg bg-muted/50 p-4 text-sm">
            <Line label={`ARV · ${n.arvSource}`} value={money(n.arv)} />
            <Line label="Purchase price" value={`− ${money(n.purchase)}`} />
            <Line label={`Rehab · ${deal.rehab.length} items`} value={`− ${money(n.rehab)}`} />
            <Line label={`Closing + holding · ${deal.settings.closingHoldingPct}%`} value={`− ${money(n.closingHolding)}`} />
            <div className="flex justify-between border-t pt-2 font-semibold">
              <dt>Estimated profit</dt>
              <dd>{n.profit != null ? money(n.profit) : "—"}</dd>
            </div>
          </dl>
        )}

        <details className="text-sm">
          <summary className="cursor-pointer select-none text-muted-foreground hover:text-foreground">Assumptions</summary>
          <div className={`mt-3 grid gap-3 ${compact ? "" : "sm:grid-cols-3"}`}>
            <Field
              label="ARV override"
              format={money}
              placeholder={money(deal.compAnalysis?.arvMid ?? deal.avm?.price ?? 0)}
              value={deal.settings.arvOverride ?? ""}
              onChange={(v) => set({ arvOverride: v || null })}
            />
            <Field label="Max offer %" value={deal.settings.maoPct} onChange={(v) => set({ maoPct: v })} />
            <Field label="Closing + holding %" value={deal.settings.closingHoldingPct} onChange={(v) => set({ closingHoldingPct: v })} />
          </div>
        </details>

        <p className="text-xs text-muted-foreground">Estimates only — verify comps and get contractor bids before offering.</p>
      </CardContent>
    </Card>
  );
}

function Stat({
  label,
  value,
  hint,
  highlight,
  tone,
}: {
  label: string;
  value: string;
  hint?: string;
  highlight?: boolean;
  tone?: "good" | "bad";
}) {
  return (
    <div className={`rounded-lg border p-3 ${highlight ? "border-primary bg-primary/5" : ""}`}>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`text-lg font-semibold sm:text-xl ${tone === "good" ? "text-emerald-700" : tone === "bad" ? "text-red-700" : ""}`}>
        {value}
      </p>
      {hint && <p className="truncate text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  format,
}: {
  label: string;
  value: number | string;
  onChange: (v: number) => void;
  placeholder?: string;
  format?: (v: number) => string;
}) {
  // Raw text while focused; formatted value otherwise. One input element, so focus and typing are never interrupted.
  const [draft, setDraft] = useState<string | null>(null);
  const empty = value === "" || value == null;
  const display = draft ?? (empty ? "" : format ? format(Number(value)) : String(value));

  return (
    <div className="grid gap-1.5">
      <Label className="text-xs">{label}</Label>
      <Input
        type="text"
        inputMode="decimal"
        value={display}
        placeholder={placeholder}
        onFocus={(e) => {
          const el = e.currentTarget;
          flushSync(() => setDraft(empty ? "" : String(value)));
          el.select();
        }}
        onBlur={() => setDraft(null)}
        onChange={(e) => {
          const raw = e.target.value.replace(/[^0-9.]/g, "");
          setDraft(raw);
          const n = Number(raw);
          if (!Number.isNaN(n)) onChange(n);
        }}
      />
    </div>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="shrink-0">{value}</dd>
    </div>
  );
}
