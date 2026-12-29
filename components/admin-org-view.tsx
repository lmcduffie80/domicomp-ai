"use client";

import { createContext, useContext, useState } from "react";
import type { SubscriptionStatus } from "@/lib/subscription-status";

export type OrgFilter = "all" | "paid" | "lapsed" | SubscriptionStatus;
export type OrgSortKey = "name" | "members" | "deals" | "lookups" | "createdAt" | "trialEndsAt";
export type OrgView = { filter: OrgFilter; sort: OrgSortKey; dir: "asc" | "desc"; label?: string };

export const DEFAULT_VIEW: OrgView = { filter: "all", sort: "createdAt", dir: "desc" };
export const ORGS_ANCHOR = "organizations";

export const sameView = (a: OrgView, b: OrgView) =>
  a.filter === b.filter && a.sort === b.sort && a.dir === b.dir && a.label === b.label;

type Ctx = { view: OrgView; setView: (v: OrgView) => void; focus: (v: OrgView) => void };

const OrgViewContext = createContext<Ctx | null>(null);

export function OrgViewProvider({ children }: { children: React.ReactNode }) {
  const [view, setView] = useState<OrgView>(DEFAULT_VIEW);

  function focus(next: OrgView) {
    if (sameView(next, view)) return setView(DEFAULT_VIEW);
    setView(next);
    document.getElementById(ORGS_ANCHOR)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return <OrgViewContext value={{ view, setView, focus }}>{children}</OrgViewContext>;
}

export function useOrgView() {
  const ctx = useContext(OrgViewContext);
  if (!ctx) throw new Error("useOrgView must be used inside OrgViewProvider");
  return ctx;
}
