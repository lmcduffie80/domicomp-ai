import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { propertyLookups } from "@/lib/db/schema";
import { uid } from "@/lib/id";

export type LookupLogInput = {
  orgId: string;
  userId: string;
  address: string;
  ok: boolean;
  error?: string | null;
  compCount?: number | null;
  avmPrice?: number | null;
  durationMs: number;
};

export type LookupLogEntry = typeof propertyLookups.$inferSelect;

/** Never throws: a logging failure must not break the customer's lookup. */
export async function logLookup(input: LookupLogInput) {
  try {
    await getDb()
      .insert(propertyLookups)
      .values({
        id: uid(),
        orgId: input.orgId,
        userId: input.userId,
        address: input.address.slice(0, 500),
        ok: input.ok,
        error: input.error?.slice(0, 1000) ?? null,
        compCount: input.compCount ?? null,
        avmPrice: input.avmPrice == null ? null : Math.round(input.avmPrice),
        durationMs: Math.round(input.durationMs),
      });
  } catch (err) {
    console.error("[lookup-log] insert failed", err);
  }
}

export async function listLookups({
  orgId,
  failedOnly = false,
  limit = 100,
}: { orgId?: string; failedOnly?: boolean; limit?: number } = {}): Promise<LookupLogEntry[]> {
  const filters = [orgId ? eq(propertyLookups.orgId, orgId) : undefined, failedOnly ? eq(propertyLookups.ok, false) : undefined];
  return getDb()
    .select()
    .from(propertyLookups)
    .where(and(...filters))
    .orderBy(desc(propertyLookups.createdAt))
    .limit(limit);
}
