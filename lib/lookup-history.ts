import "server-only";
import { sql, type SQL } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { ADMIN_TZ } from "@/lib/format";

export const HISTORY_PAGE_SIZE = 50;
/**
 * When `property_lookups` started recording. Saved deals created before this stand in for the
 * lookups that weren't logged; later ones are skipped because their lookup is already in the log.
 */
export const LOOKUP_LOG_STARTED_AT = new Date("2026-12-16T02:15:00Z");

export type HistoryFilters = {
  orgId?: string;
  userId?: string;
  q?: string;
  status?: "ok" | "failed";
  source?: "lookups" | "deals";
  from?: string;
  to?: string;
  page: number;
};

export type HistoryEntry = {
  id: string;
  source: "lookup" | "deal";
  dealId: string | null;
  orgId: string;
  userId: string | null;
  address: string;
  ok: boolean;
  error: string | null;
  compCount: number | null;
  avmPrice: number | null;
  durationMs: number | null;
  createdAt: number;
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function searchLookupHistory(f: HistoryFilters) {
  const where: SQL[] = [];
  if (f.orgId) where.push(sql`org_id = ${f.orgId}`);
  if (f.userId) where.push(sql`user_id = ${f.userId}`);
  if (f.q?.trim()) where.push(sql`address ilike ${`%${f.q.trim().replace(/[\\%_]/g, "\\$&")}%`}`);
  if (f.status === "ok") where.push(sql`ok`);
  if (f.status === "failed") where.push(sql`not ok`);
  if (f.source === "lookups") where.push(sql`source = 'lookup'`);
  if (f.source === "deals") where.push(sql`source = 'deal'`);
  const localDate = sql`(created_at at time zone ${ADMIN_TZ})::date`;
  if (f.from && DATE_RE.test(f.from)) where.push(sql`${localDate} >= ${f.from}::date`);
  if (f.to && DATE_RE.test(f.to)) where.push(sql`${localDate} <= ${f.to}::date`);

  const offset = (Math.max(1, f.page) - 1) * HISTORY_PAGE_SIZE;
  const result = await getDb().execute<{
    id: string;
    source: "lookup" | "deal";
    deal_id: string | null;
    org_id: string;
    user_id: string | null;
    address: string;
    ok: boolean;
    error: string | null;
    comp_count: number | null;
    avm_price: number | null;
    duration_ms: number | null;
    created_at: string;
    total: number;
    failed: number;
  }>(sql`
    with history as (
      select id, 'lookup' as source, null::text as deal_id, org_id, user_id, address, ok, error,
             comp_count, avm_price, duration_ms, created_at
      from property_lookups
      union all
      select 'deal_' || id, 'deal', id, org_id, null, address, true, null,
             case when jsonb_typeof(payload->'comps') = 'array' then jsonb_array_length(payload->'comps') end,
             round((payload->'avm'->>'price')::numeric)::int, null, created_at
      from deals
      where address <> '' and created_at < ${LOOKUP_LOG_STARTED_AT}
    )
    select *, (count(*) over ())::int as total, (count(*) filter (where not ok) over ())::int as failed
    from history
    where ${where.length ? sql.join(where, sql` and `) : sql`true`}
    order by created_at desc
    limit ${HISTORY_PAGE_SIZE} offset ${offset}
  `);

  const rows = result.rows;
  return {
    total: rows[0]?.total ?? 0,
    failed: rows[0]?.failed ?? 0,
    entries: rows.map<HistoryEntry>((r) => ({
      id: r.id,
      source: r.source,
      dealId: r.deal_id,
      orgId: r.org_id,
      userId: r.user_id,
      address: r.address,
      ok: r.ok,
      error: r.error,
      compCount: r.comp_count,
      avmPrice: r.avm_price,
      durationMs: r.duration_ms,
      createdAt: new Date(r.created_at).getTime(),
    })),
  };
}

/** Everyone who has ever run a logged lookup, for the person filter. */
export async function lookupUserIds(): Promise<string[]> {
  const result = await getDb().execute<{ user_id: string }>(sql`select distinct user_id from property_lookups`);
  return result.rows.map((r) => r.user_id);
}
