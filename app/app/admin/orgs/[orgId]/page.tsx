import Link from "next/link";
import { notFound } from "next/navigation";
import { clerkClient } from "@clerk/nextjs/server";
import { Check, Minus } from "lucide-react";
import { requireSuperAdmin } from "@/lib/admin";
import { listDealSummaries, toLookupRows } from "@/lib/admin-data";
import { PLANS } from "@/lib/entitlements";
import { fmtDate, fmtDateTime, money } from "@/lib/format";
import { listLookups } from "@/lib/lookup-log";
import { subscriptionStatus, type OrgBillingMeta } from "@/lib/subscription-status";
import { getLookupUsage } from "@/lib/usage";
import { AdminHeader, SectionTitle } from "@/components/admin-header";
import { AdminLookupsTable } from "@/components/admin-lookups-table";
import { SubscriptionBadge } from "@/components/subscription-badge";

export const instant = false;

export const metadata = { title: "Customer · Admin · DomiComp AI" };

const Yes = ({ on }: { on: boolean }) =>
  on ? <Check className="size-4 text-emerald-600" aria-label="Yes" /> : <Minus className="size-4 text-muted-foreground/50" aria-label="No" />;

export default async function AdminOrgPage({ params }: { params: Promise<{ orgId: string }> }) {
  await requireSuperAdmin();
  const { orgId } = await params;

  const clerk = await clerkClient();
  const org = await clerk.organizations.getOrganization({ organizationId: orgId }).catch(() => null);
  if (!org) notFound();

  const [members, dealRows, usage, lookups] = await Promise.all([
    clerk.organizations.getOrganizationMembershipList({ organizationId: orgId, limit: 100 }),
    listDealSummaries(orgId),
    getLookupUsage(orgId),
    listLookups({ orgId, limit: 200 })
      .then((l) => toLookupRows(l))
      .catch((e) => {
        console.error("Admin: could not load property lookups", e);
        return [];
      }),
  ]);

  const { status, trialEndsAt } = subscriptionStatus((org.publicMetadata ?? {}) as OrgBillingMeta, org.createdAt);
  const limit = status in PLANS ? PLANS[status as keyof typeof PLANS].lookupsPerMonth : null;

  const facts = [
    { label: "Plan", value: <SubscriptionBadge status={status} /> },
    {
      label: status === "trial" ? "Trial ends" : "Created",
      value: fmtDate(status === "trial" ? trialEndsAt : org.createdAt),
    },
    { label: `Lookups (${usage.yearMonth})`, value: limit == null ? usage.used : `${usage.used} / ${limit}` },
    { label: "Saved deals", value: dealRows.length },
  ];

  return (
    <div className="min-h-dvh bg-background">
      <AdminHeader backHref="/app/admin" backLabel="All customers" />

      <main className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="text-2xl font-bold">{org.name}</h1>
        <p className="mb-6 font-mono text-xs text-muted-foreground">{org.id}</p>

        <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {facts.map((f) => (
            <div key={f.label} className="rounded-xl border bg-card p-4">
              <div className="text-xl font-bold tabular-nums">{f.value}</div>
              <p className="mt-1 text-sm text-muted-foreground">{f.label}</p>
            </div>
          ))}
        </div>

        <SectionTitle>Members</SectionTitle>
        <div className="mb-8 overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50 text-left text-muted-foreground">
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Joined</th>
              </tr>
            </thead>
            <tbody>
              {members.data.map((m) => {
                const u = m.publicUserData;
                return (
                  <tr key={m.id} className="border-b last:border-0">
                    <td className="px-4 py-3 font-medium">{[u?.firstName, u?.lastName].filter(Boolean).join(" ") || "—"}</td>
                    <td className="px-4 py-3">{u?.identifier ?? "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{m.role.replace("org:", "")}</td>
                    <td className="px-4 py-3 text-muted-foreground">{fmtDate(m.createdAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <SectionTitle>Saved deals</SectionTitle>
        <div className="mb-8 overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50 text-left text-muted-foreground">
                <th className="px-4 py-3 font-medium">Address</th>
                <th className="px-4 py-3 font-medium">Last updated</th>
                <th className="px-3 py-3 text-center font-medium">Property data</th>
                <th className="px-3 py-3 text-right font-medium">Comps used</th>
                <th className="px-3 py-3 text-right font-medium">Photos</th>
                <th className="px-3 py-3 text-center font-medium">Photo analysis</th>
                <th className="px-3 py-3 text-center font-medium">Comp analysis</th>
                <th className="px-3 py-3 text-right font-medium">ARV</th>
                <th className="px-4 py-3 text-right font-medium">Rehab</th>
              </tr>
            </thead>
            <tbody>
              {dealRows.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-muted-foreground">
                    No saved deals.
                  </td>
                </tr>
              )}
              {dealRows.map((d) => (
                <tr key={d.id} className="border-b last:border-0">
                  <td className="px-4 py-3">
                    <Link href={`/app/admin/orgs/${orgId}/deals/${d.id}`} className="font-medium hover:underline">
                      {d.address}
                    </Link>
                    <p className="text-xs text-muted-foreground">Created {fmtDate(d.createdAt)}</p>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{fmtDateTime(d.updatedAt)}</td>
                  <td className="px-3 py-3"><span className="flex justify-center"><Yes on={d.hasProperty} /></span></td>
                  <td className="px-3 py-3 text-right tabular-nums">{d.comps ? `${d.compsIncluded} / ${d.comps}` : "—"}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{d.photos || "—"}</td>
                  <td className="px-3 py-3"><span className="flex justify-center"><Yes on={d.hasPhotoAnalysis} /></span></td>
                  <td className="px-3 py-3"><span className="flex justify-center"><Yes on={d.hasCompAnalysis} /></span></td>
                  <td className="px-3 py-3 text-right tabular-nums">{d.arv ? money(d.arv) : "—"}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{d.rehabTotal ? money(d.rehabTotal) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <SectionTitle link={{ href: `/app/admin/lookups?org=${org.id}`, label: "Full history →" }}>Property lookups</SectionTitle>
        <AdminLookupsTable rows={lookups} />
      </main>
    </div>
  );
}
