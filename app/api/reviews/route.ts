import { auth, clerkClient } from "@clerk/nextjs/server";
import { revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { getUserReview, parseReviewInput, publicName, REVIEWS_TAG, saveUserReview, type Review } from "@/lib/reviews";

const toClient = (r: Review | null) =>
  r && {
    rating: r.rating,
    comment: r.comment,
    displayRole: r.displayRole,
    allowPublic: r.allowPublic,
    approved: r.approved,
    displayName: r.displayName,
  };

export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  return NextResponse.json({ review: toClient(await getUserReview(userId)) });
}

export async function POST(req: NextRequest) {
  const { userId, orgId } = await auth();
  if (!userId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const input = parseReviewInput(await req.json().catch(() => null));
  if (typeof input === "string") return NextResponse.json({ error: input }, { status: 400 });

  const user = await (await clerkClient()).users.getUser(userId);
  const { review, wasApproved } = await saveUserReview(userId, orgId ?? null, publicName(user.firstName, user.lastName), input);
  if (wasApproved) revalidateTag(REVIEWS_TAG, { expire: 0 });

  return NextResponse.json({ review: toClient(review) });
}
