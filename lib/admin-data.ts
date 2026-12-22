import "server-only";
import { clerkClient } from "@clerk/nextjs/server";
import type { Organization } from "@clerk/backend";
import { desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { deals, photos } from "@/lib/db/schema";
import { rehabTotals, dealNumbers } from "@/lib/calc";
import { fromRow, getDeal, listPhotoUrls } from "@/lib/deals";
import type { LookupLogEntry } from "@/lib/lookup-log";
import type { AdminLookupRow } from "@/components/admin-lookups-table";

export async function listAllOrgs(): Promise<Organization[]> {
  const clerk = await clerkClient();
  const all: Organization[] = [];
  for (let offset = 0; ; offset += 100) {
    const { data, totalCount } = await clerk.organizations.getOrganizationList({ limit: 100, offset });
    all.push(...data);
    if (data.length < 100 || all.length >= totalCount) return all;
  }
}

export type Person = { name: string; email: string };

/** Looks up display names for a set of Clerk user IDs. Deleted users are simply missing from the result. */
export async function peopleById(userIds: string[]): Promise<Record<string, Person>> {
  const ids = [...new Set(userIds)];
  if (!ids.length) return {};
  const clerk = await clerkClient();
  const { data } = await clerk.users.getUserList({ userId: ids, limit: 500 });
  return Object.fromEntries(
    data.map((u) => {
      const email = u.emailAddresses.find((e) => e.id === u.primaryEmailAddressId)?.emailAddress ?? "";
      return [u.id, { name: [u.firstName, u.lastName].filter(Boolean).join(" ") || email || u.id, email }];
    }),
  );
}

export async function toLookupRows(entries: LookupLogEntry[], orgNames?: Record<string, string>): Promise<AdminLookupRow[]> {
  const people = await peopleById(entries.map((e) => e.userId)).catch((err) => {
    console.error("[admin] could not load lookup names", err);
    return {} as Record<string, Person>;
  });
  return entries.map(({ userId, createdAt, ...e }) => ({
    ...e,
    person: people[userId]?.name ?? "Deleted user",
    orgName: orgNames?.[e.orgId],
    createdAt: createdAt.getTime(),
  }));
}

export type DealSummary = {
  id: string;
  address: string;
  createdAt: number;
  updatedAt: number;
  hasProperty: boolean;
  avmPrice: number | null;
  comps: number;
  compsIncluded: number;
  photos: number;
  hasPhotoAnalysis: boolean;
  hasCompAnalysis: boolean;
  rehabTotal: number;
  arv: number;
};

export async function listDealSummaries(orgId: string): Promise<DealSummary[]> {
  const db = getDb();
  const [rows, photoCounts] = await Promise.all([
    db.select().from(deals).where(eq(deals.orgId, orgId)).orderBy(desc(deals.updatedAt)),
    db
      .select({ dealId: photos.dealId, count: sql<number>`cast(count(*) as int)` })
      .from(photos)
      .where(eq(photos.orgId, orgId))
      .groupBy(photos.dealId),
  ]);
  const photoMap = Object.fromEntries(photoCounts.map((r) => [r.dealId, r.count]));

  return rows.map((row) => {
    const deal = fromRow(row, []);
    return {
      id: deal.id,
      address: deal.address || "Untitled deal",
      createdAt: deal.createdAt,
      updatedAt: deal.updatedAt,
      hasProperty: !!deal.property,
      avmPrice: deal.avm?.price ?? null,
      comps: deal.comps.length,
      compsIncluded: deal.comps.filter((c) => c.included).length,
      photos: photoMap[deal.id] ?? 0,
      hasPhotoAnalysis: !!deal.photoAnalysis,
      hasCompAnalysis: !!deal.compAnalysis,
      rehabTotal: rehabTotals(deal).total,
      arv: dealNumbers(deal).arv,
    };
  });
}

export async function getDealWithPhotos(orgId: string, dealId: string) {
  const deal = await getDeal(orgId, dealId);
  if (!deal) return null;
  const rows = await listPhotoUrls(orgId, dealId);
  return { deal, photoUrls: Object.fromEntries(rows.map((r) => [r.id, r.url])) as Record<string, string> };
}
