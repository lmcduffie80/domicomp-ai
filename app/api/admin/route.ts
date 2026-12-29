import { NextRequest, NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/admin";
import { clerkClient } from "@clerk/nextjs/server";
import { subscriptionStatus, type OrgBillingMeta } from "@/lib/subscription-status";
import { addMonths, isValidTrialMonths, MAX_TRIAL_MONTHS } from "@/lib/trial";
import { createTrialInvitation } from "@/lib/trial-invites";
import { sendTrialInviteEmail } from "@/lib/email";
import { revalidateTag } from "next/cache";
import { deleteReview, REVIEWS_TAG, setReviewApproved } from "@/lib/reviews";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MONTHS_ERROR = `months must be an integer from 1 to ${MAX_TRIAL_MONTHS}`;

export async function POST(req: NextRequest) {
  await requireSuperAdmin();

  const { action, orgId, months, email, invitationId, reviewId } = await req.json();
  const clerk = await clerkClient();

  if (action === "invite_trial") {
    const to = typeof email === "string" ? email.trim().toLowerCase() : "";
    if (!EMAIL_RE.test(to)) return NextResponse.json({ error: "A valid email is required" }, { status: 400 });
    if (!isValidTrialMonths(months)) return NextResponse.json({ error: MONTHS_ERROR }, { status: 400 });

    let invitation;
    try {
      invitation = await createTrialInvitation(to, months);
    } catch (err) {
      console.error("[admin] trial invitation failed", err);
      return NextResponse.json(
        { error: "Couldn't create the invitation. This email may already have an account or a pending invite." },
        { status: 409 },
      );
    }
    if (!invitation.url) {
      console.error("[admin] trial invitation has no url", invitation.id);
      await clerk.invitations.revokeInvitation(invitation.id);
      return NextResponse.json({ error: "Clerk didn't return an invitation link" }, { status: 502 });
    }

    const result = await sendTrialInviteEmail({ to, months, inviteUrl: invitation.url });
    if (result.error) {
      console.error("[admin] trial invite email failed", result.error);
      await clerk.invitations.revokeInvitation(invitation.id);
      return NextResponse.json({ error: "The invite email failed to send" }, { status: 502 });
    }
    console.info("[admin] trial invite sent", invitation.id, result.data?.id);
    return NextResponse.json({
      invite: { id: invitation.id, email: to, months, createdAt: invitation.createdAt },
    });
  }

  if (action === "revoke_invite") {
    if (typeof invitationId !== "string") return NextResponse.json({ error: "invitationId required" }, { status: 400 });
    await clerk.invitations.revokeInvitation(invitationId);
    return NextResponse.json({ revoked: invitationId });
  }

  if (action === "approve_review" || action === "hide_review" || action === "delete_review") {
    if (typeof reviewId !== "string") return NextResponse.json({ error: "reviewId required" }, { status: 400 });
    if (action === "delete_review") {
      await deleteReview(reviewId);
    } else if (!(await setReviewApproved(reviewId, action === "approve_review"))) {
      return NextResponse.json({ error: "This customer didn't agree to show their review publicly" }, { status: 409 });
    }
    revalidateTag(REVIEWS_TAG, { expire: 0 });
    return NextResponse.json({ ok: true });
  }

  if (!orgId) return NextResponse.json({ error: "orgId required" }, { status: 400 });

  if (action === "toggle_comped") {
    const org = await clerk.organizations.getOrganization({ organizationId: orgId });
    const meta = (org.publicMetadata ?? {}) as Record<string, unknown>;
    const next = !meta.comped;
    const publicMetadata = { ...meta, comped: next };
    await clerk.organizations.updateOrganizationMetadata(orgId, { publicMetadata });
    const { status } = subscriptionStatus(publicMetadata as OrgBillingMeta, org.createdAt);
    return NextResponse.json({ comped: next, status });
  }

  // `months: null` clears the override and returns the org to its standard trial window.
  if (action === "set_trial") {
    if (months !== null && !isValidTrialMonths(months)) {
      return NextResponse.json({ error: `${MONTHS_ERROR}, or null` }, { status: 400 });
    }
    const org = await clerk.organizations.getOrganization({ organizationId: orgId });
    // Clerk merges metadata updates, so clearing requires an explicit null rather than omitting the key.
    const trialEndsAtOverride = months === null ? null : addMonths(Date.now(), months);
    const publicMetadata = { ...(org.publicMetadata ?? {}), trialEndsAtOverride };
    await clerk.organizations.updateOrganizationMetadata(orgId, { publicMetadata });
    const { status, trialEndsAt } = subscriptionStatus(publicMetadata as OrgBillingMeta, org.createdAt);
    return NextResponse.json({ status, trialEndsAt });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
