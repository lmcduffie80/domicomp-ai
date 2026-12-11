import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { and, desc, gte, isNotNull, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { pageViews } from "@/lib/db/schema";

const TIME_ZONE = "America/New_York";
const BOT_UA = /bot|crawl|spider|slurp|facebookexternalhit|preview|monitor|headless|lighthouse|curl|wget|python|node-fetch/i;

// Rotating the salt daily means a visitor can't be followed across days, and the raw IP is never stored.
const SALT = process.env.ANALYTICS_SALT ?? process.env.DATABASE_URL ?? "";

export function isBot(userAgent: string) {
  return !userAgent || BOT_UA.test(userAgent);
}

function visitorId(ip: string, userAgent: string, now: Date) {
  const day = now.toLocaleDateString("en-CA", { timeZone: TIME_ZONE });
  return createHash("sha256").update(`${day}|${ip}|${userAgent}|${SALT}`).digest("hex").slice(0, 32);
}

export async function recordPageView(opts: { path: string; source: string | null; ip: string; userAgent: string }) {
  const now = new Date();
  await getDb()
    .insert(pageViews)
    .values({
      id: randomUUID(),
      path: opts.path,
      source: opts.source,
      visitorId: visitorId(opts.ip, opts.userAgent, now),
      createdAt: now,
    });
}

export type TrafficStats = Awaited<ReturnType<typeof getTrafficStats>>;

export async function getTrafficStats() {
  const db = getDb();
  const since30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  // Inlined rather than bound so the same expression matches in SELECT and GROUP BY.
  const tz = sql.raw(`'${TIME_ZONE}'`);
  const day = sql`(${pageViews.createdAt} at time zone ${tz})::date`;
  const today = sql`(now() at time zone ${tz})::date`;
  const visitors = sql<number>`cast(count(distinct ${pageViews.visitorId}) as int)`;
  const views = sql<number>`cast(count(*) as int)`;

  const [[totals], daily, topPages, topSources] = await Promise.all([
    db
      .select({
        viewsToday: sql<number>`cast(count(*) filter (where ${day} = ${today}) as int)`,
        visitorsToday: sql<number>`cast(count(distinct ${pageViews.visitorId}) filter (where ${day} = ${today}) as int)`,
        views7: sql<number>`cast(count(*) filter (where ${day} > ${today} - 7) as int)`,
        visitors7: sql<number>`cast(count(distinct ${pageViews.visitorId}) filter (where ${day} > ${today} - 7) as int)`,
        views30: views,
        visitors30: visitors,
      })
      .from(pageViews)
      .where(gte(pageViews.createdAt, since30)),
    db
      .select({ day: sql<string>`to_char(${day}, 'YYYY-MM-DD')`, views, visitors })
      .from(pageViews)
      .where(gte(pageViews.createdAt, since30))
      .groupBy(day)
      .orderBy(day),
    db
      .select({ path: pageViews.path, views, visitors })
      .from(pageViews)
      .where(gte(pageViews.createdAt, since30))
      .groupBy(pageViews.path)
      .orderBy(desc(views))
      .limit(8),
    db
      .select({ source: pageViews.source, visitors })
      .from(pageViews)
      .where(and(gte(pageViews.createdAt, since30), isNotNull(pageViews.source)))
      .groupBy(pageViews.source)
      .orderBy(desc(visitors))
      .limit(8),
  ]);

  return { totals, daily, topPages, topSources };
}
