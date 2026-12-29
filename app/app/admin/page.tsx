import { requireSuperAdmin } from "@/lib/admin";
import { clerkClient } from "@clerk/nextjs/server";
import { getDb } from "@/lib/db";
import { deals, usageMonthly } from "@/lib/db/schema";
import { sql } from "drizzle-orm";
import { yearMonth } from "@/lib/entitlements";
import { subscriptionStatus, type OrgBillingMeta } from "@/lib/subscription-status";
import { stripe, PRICES } from "@/lib/stripe";
import { TRIAL_DAYS } from "@/lib/trial";
import { AdminOrgsTable } from "@/components/admin-orgs-table";
import { AdminTraffic } from "@/components/admin-traffic";
import { AdminTrialInvites } from "@/components/admin-trial-invites";
import { listPendingTrialInvites } from "@/lib/trial-invites";
import { AdminLookupsTable } from "@/components/admin-lookups-table";
import { SectionTitle } from "@/components/admin-header";
import { listLookups } from "@/lib/lookup-log";
import { listAllOrgs, peopleById, toLookupRows } from "@/lib/admin-data";
import { listAllReviews } from "@/lib/reviews";
import { AdminReviews, type AdminReviewRow } from "@/components/admin-reviews";
import { getTrafficStats } from "@/lib/analytics";
import { ADMIN_TZ, fmtDate } from "@/lib/format";
import { AdminStatCards, type Stat } from "@/components/admin-stat-cards";
import { OrgViewProvider } from "@/components/admin-org-view";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandMark } from "@/components/brand";
export const instant = false;

export const metadata = { title: "Admin · DomiComp AI" };

/** Monthly price in cents per plan, or null if Stripe isn't reachable. */
async function monthlyPrices(): Promise<Record<"pro" | "team", number> | null> {
  try {
    const [pro, team] = await Promise.all([PRICES.pro, PRICES.team].map((id) => stripe.prices.retrieve(id)));
    const monthly = (p: typeof pro) => {
      const amount = p.unit_amount ?? 0;
      const interval = p.recurring?.interval;
      const count = p.recurring?.interval_count ?? 1;
      if (interval === "year") return amount / (12 * count);
      if (interval === "week") return (amount * 52) / (12 * count);
      if (interval === "day") return (amount * 365) / (12 * count);
      return amount / count;
    };
    return { pro: monthly(pro), team: monthly(team) };
  } catch (e) {
    console.error("Admin: could not load Stripe prices", e);
    return null;
  }
}

const usd = (cents: number) =>
  (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export default async function AdminPage() {
  await requireSuperAdmin();

  const clerk = await clerkClient();
  const db = getDb();
  const ym = yearMonth();

  const [orgs, dealCounts, usageRows, prices, traffic, trialInvites, recentLookups, allReviews] = await Promise.all([
    listAllOrgs(),
    db
      .select({ orgId: deals.orgId, count: sql<number>`cast(count(*) as int)` })
      .from(deals)
      .groupBy(deals.orgId),
    db
      .select({ orgId: usageMonthly.orgId, lookups: usageMonthly.lookups })
      .from(usageMonthly)
      .where(sql`${usageMonthly.yearMonth} = ${ym}`),
    monthlyPrices(),
    getTrafficStats().catch((e) => {
      console.error("Admin: could not load website traffic", e);
      return null;
    }),
    listPendingTrialInvites().catch((e) => {
      console.error("Admin: could not load trial invites", e);
      return [];
    }),
    listLookups({ limit: 100 }).catch((e) => {
      console.error("Admin: could not load property lookups", e);
      return [];
    }),
    listAllReviews().catch((e) => {
      console.error("Admin: could not load reviews", e);
      return [];
    }),
  ]);
  const orgNames = Object.fromEntries(orgs.map((o) => [o.id, o.name]));
  const lookupRows = await toLookupRows(recentLookups, orgNames);
  const reviewPeople = await peopleById(allReviews.map((r) => r.userId)).catch((e) => {
    console.error("Admin: could not load reviewer emails", e);
    return {} as Awaited<ReturnType<typeof peopleById>>;
  });
  const reviewRows: AdminReviewRow[] = allReviews.map((r) => ({
    id: r.id,
    rating: r.rating,
    comment: r.comment,
    displayName: r.displayName,
    displayRole: r.displayRole,
    email: reviewPeople[r.userId]?.email ?? "Deleted user",
    orgId: r.orgId,
    orgName: r.orgId ? orgNames[r.orgId] : undefined,
    allowPublic: r.allowPublic,
    approved: r.approved,
    updatedAt: r.updatedAt.getTime(),
  }));
  const dealMap = Object.fromEntries(dealCounts.map((r) => [r.orgId, r.count]));
  const usageMap = Object.fromEntries(usageRows.map((r) => [r.orgId, r.lookups]));

  const memberCounts = await Promise.all(
    orgs.map((o) =>
      clerk.organizations
        .getOrganizationMembershipList({ organizationId: o.id, limit: 1 })
        .then((r) => ({ orgId: o.id, count: r.totalCount ?? r.data.length }))
    )
  );
  const memberMap = Object.fromEntries(memberCounts.map((r) => [r.orgId, r.count]));

  const rows = orgs
    .map((o) => {
      const meta = (o.publicMetadata ?? {}) as OrgBillingMeta;
      const { status, trialEndsAt } = subscriptionStatus(meta, o.createdAt);
      return {
        id: o.id,
        name: o.name,
        slug: o.slug ?? "",
        status,
        trialEndsAt,
        customTrial: meta.trialEndsAtOverride != null,
        members: memberMap[o.id] ?? 0,
        deals: dealMap[o.id] ?? 0,
        lookups: usageMap[o.id] ?? 0,
        createdAt: o.createdAt,
      };
    })
    .sort((a, b) => b.createdAt - a.createdAt);

  const count = (s: (typeof rows)[number]["status"]) => rows.filter((r) => r.status === s).length;
  const pro = count("pro");
  const team = count("team");
  const mrr = prices ? pro * prices.pro + team * prices.team : null;
  const totalDeals = rows.reduce((s, r) => s + r.deals, 0);
  const totalLookups = rows.reduce((s, r) => s + r.lookups, 0);
  const totalMembers = rows.reduce((s, r) => s + r.members, 0);

  const nextTrial = rows.filter((r) => r.status === "trial").sort((a, b) => a.trialEndsAt - b.trialEndsAt)[0];

  const subscriptionStats: Stat[] = [
    { id: "paid", label: "Paid subscriptions", value: pro + team, hint: `${pro} Pro · ${team} Team` },
    { id: "mrr", label: "Est. monthly revenue", value: mrr == null ? "—" : usd(mrr), hint: mrr == null ? "Stripe prices unavailable" : "From active Stripe plans" },
    {
      id: "trial",
      label: "Active trials",
      value: count("trial"),
      hint: nextTrial ? `Next ends ${fmtDate(nextTrial.trialEndsAt)} · ${nextTrial.name}` : `${TRIAL_DAYS}-day trial unless extended`,
    },
    { id: "expired", label: "Trials expired", value: count("expired"), hint: "Never subscribed" },
    { id: "lapsed", label: "Canceled / past due", value: count("canceled") + count("past_due"), hint: `${count("canceled")} canceled · ${count("past_due")} past due` },
    { id: "founder", label: "Comped (founder)", value: count("founder"), hint: "Free access" },
  ];
  const usageStats: Stat[] = [
    { id: "orgs", label: "Organizations", value: rows.length },
    { id: "members", label: "Total members", value: totalMembers },
    { id: "deals", label: "Total deals", value: totalDeals },
    { id: "lookups", label: `Lookups (${ym})`, value: totalLookups },
  ];
  const today = new Date().toLocaleDateString("en-CA", { timeZone: ADMIN_TZ });

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
          <BrandMark />
          <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">Admin</span>
          <Link
            href="/app"
            className="ml-auto flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" /> Back to app
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <OrgViewProvider>
          <div className="mb-3 flex items-baseline justify-between gap-4">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Subscriptions</h2>
            <p className="hidden text-xs text-muted-foreground sm:block">Click any card to drill into the organizations behind it</p>
          </div>
          <AdminStatCards stats={subscriptionStats} className="mb-8 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6" />

          <h2 className="mb-3 text-sm font-semibold text-muted-foreground uppercase tracking-wide">Usage</h2>
          <AdminStatCards stats={usageStats} className="mb-8 grid-cols-2 sm:grid-cols-4" />

          <h2 className="mb-3 text-sm font-semibold text-muted-foreground uppercase tracking-wide">Website traffic</h2>
          <AdminTraffic stats={traffic} today={today} />

          <h2 className="mb-3 text-sm font-semibold text-muted-foreground uppercase tracking-wide">
            Invite with a free trial
          </h2>
          <AdminTrialInvites invites={trialInvites} />

          <h2 className="mb-3 text-sm font-semibold text-muted-foreground uppercase tracking-wide">
            Organizations
          </h2>
          <AdminOrgsTable rows={rows} />
        </OrgViewProvider>

        <div className="mt-8">
          <SectionTitle link={{ href: "/app/admin/lookups", label: "Search all lookups →" }}>Recent property lookups</SectionTitle>
          <AdminLookupsTable rows={lookupRows} showOrg />
        </div>

        <div className="mt-8">
          <SectionTitle>Customer reviews</SectionTitle>
          <AdminReviews initial={reviewRows} />
        </div>
      </main>
    </div>
  );
}
