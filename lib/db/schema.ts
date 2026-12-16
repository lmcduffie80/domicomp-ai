import { boolean, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

export const deals = pgTable("deals", {
  id: text("id").primaryKey(),
  orgId: text("org_id").notNull(),
  address: text("address").notNull().default(""),
  payload: jsonb("payload").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const photos = pgTable("photos", {
  id: text("id").primaryKey(),
  orgId: text("org_id").notNull(),
  dealId: text("deal_id")
    .notNull()
    .references(() => deals.id, { onDelete: "cascade" }),
  room: text("room").notNull(),
  url: text("url").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const usageMonthly = pgTable(
  "usage_monthly",
  {
    id: text("id").primaryKey(),
    orgId: text("org_id").notNull(),
    yearMonth: text("year_month").notNull(),
    lookups: integer("lookups").notNull().default(0),
  },
  (t) => [uniqueIndex("usage_org_month").on(t.orgId, t.yearMonth)],
);

/** One row per property lookup attempt, successful or not, for admin troubleshooting. */
export const propertyLookups = pgTable(
  "property_lookups",
  {
    id: text("id").primaryKey(),
    orgId: text("org_id").notNull(),
    userId: text("user_id").notNull(),
    address: text("address").notNull(),
    ok: boolean("ok").notNull(),
    error: text("error"),
    compCount: integer("comp_count"),
    avmPrice: integer("avm_price"),
    durationMs: integer("duration_ms").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("property_lookups_org_created").on(t.orgId, t.createdAt), index("property_lookups_created").on(t.createdAt)],
);

/** One row per public website page view. `visitorId` is a daily-rotating hash, never an IP. */
export const pageViews = pgTable(
  "page_views",
  {
    id: text("id").primaryKey(),
    path: text("path").notNull(),
    source: text("source"),
    visitorId: text("visitor_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("page_views_created_at").on(t.createdAt)],
);
