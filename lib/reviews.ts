import "server-only";
import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/lib/db";
import { reviews } from "@/lib/db/schema";

export const REVIEWS_TAG = "public-reviews";
export const MAX_COMMENT = 1000;
export const MAX_ROLE = 80;

export type Review = typeof reviews.$inferSelect;
export type PublicReview = { id: string; rating: number; comment: string; name: string; role: string };

export type ReviewInput = {
  rating: number;
  comment: string;
  displayRole: string;
  allowPublic: boolean;
};

export function parseReviewInput(body: unknown): ReviewInput | string {
  const b = (body ?? {}) as Record<string, unknown>;
  const rating = Number(b.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return "Pick a rating from 1 to 5 stars";
  const comment = typeof b.comment === "string" ? b.comment.trim() : "";
  if (comment.length > MAX_COMMENT) return `Comments can be up to ${MAX_COMMENT} characters`;
  const displayRole = typeof b.displayRole === "string" ? b.displayRole.trim() : "";
  if (displayRole.length > MAX_ROLE) return `Role can be up to ${MAX_ROLE} characters`;
  return { rating, comment, displayRole, allowPublic: b.allowPublic === true };
}

/** "Lee McDuffie" -> "Lee M." so public reviews never show a full surname. */
export function publicName(first?: string | null, last?: string | null): string {
  const f = first?.trim();
  const l = last?.trim();
  if (!f) return "DomiComp customer";
  return l ? `${f} ${l[0].toUpperCase()}.` : f;
}

export async function getUserReview(userId: string): Promise<Review | null> {
  const [row] = await getDb().select().from(reviews).where(eq(reviews.userId, userId)).limit(1);
  return row ?? null;
}

/**
 * Creates or updates the customer's review. Any change to what would be shown publicly sends an
 * approved review back for approval.
 */
export async function saveUserReview(
  userId: string,
  orgId: string | null,
  displayName: string,
  input: ReviewInput,
): Promise<{ review: Review; wasApproved: boolean }> {
  const existing = await getUserReview(userId);
  const now = new Date();
  if (!existing) {
    const [review] = await getDb()
      .insert(reviews)
      .values({ id: randomUUID(), userId, orgId, displayName, ...input, createdAt: now, updatedAt: now })
      .returning();
    return { review, wasApproved: false };
  }
  const unchanged =
    existing.rating === input.rating &&
    existing.comment === input.comment &&
    existing.displayRole === input.displayRole &&
    existing.displayName === displayName &&
    existing.allowPublic === input.allowPublic;
  const [review] = await getDb()
    .update(reviews)
    .set({ ...input, orgId, displayName, approved: existing.approved && unchanged, updatedAt: now })
    .where(eq(reviews.id, existing.id))
    .returning();
  return { review, wasApproved: existing.approved };
}

export async function listAllReviews(): Promise<Review[]> {
  return getDb().select().from(reviews).orderBy(desc(reviews.updatedAt));
}

export async function setReviewApproved(id: string, approved: boolean): Promise<boolean> {
  const rows = await getDb()
    .update(reviews)
    .set({ approved })
    .where(approved ? and(eq(reviews.id, id), eq(reviews.allowPublic, true)) : eq(reviews.id, id))
    .returning({ id: reviews.id });
  return rows.length > 0;
}

export async function deleteReview(id: string) {
  await getDb().delete(reviews).where(eq(reviews.id, id));
}

/** Approved reviews for the homepage. Cached until an admin or customer changes one. */
export async function getPublicReviews(): Promise<PublicReview[]> {
  "use cache";
  cacheTag(REVIEWS_TAG);
  cacheLife("days");
  const rows = await getDb()
    .select()
    .from(reviews)
    .where(and(eq(reviews.approved, true), eq(reviews.allowPublic, true)))
    .orderBy(desc(reviews.rating), desc(reviews.updatedAt))
    .limit(6);
  return rows.map((r) => ({ id: r.id, rating: r.rating, comment: r.comment, name: r.displayName, role: r.displayRole }));
}
