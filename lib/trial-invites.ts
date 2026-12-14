import "server-only";
import { clerkClient } from "@clerk/nextjs/server";
import { addMonths, isValidTrialMonths } from "@/lib/trial";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://domicomp-ai.com";

export type PendingTrialInvite = { id: string; email: string; months: number; createdAt: number };

/**
 * Invites someone to sign up. `trialMonths` rides on the invitation and lands in the new user's
 * public metadata, where `applyPendingTrial` picks it up once they create their first workspace.
 */
export async function createTrialInvitation(email: string, months: number) {
  const clerk = await clerkClient();
  return clerk.invitations.createInvitation({
    emailAddress: email,
    publicMetadata: { trialMonths: months },
    redirectUrl: `${APP_URL}/sign-up`,
    // We send our own branded email; Clerk's would also be forwarded through Resend as a duplicate.
    notify: false,
  });
}

export async function listPendingTrialInvites(): Promise<PendingTrialInvite[]> {
  const clerk = await clerkClient();
  const { data } = await clerk.invitations.getInvitationList({ status: "pending", orderBy: "-created_at", limit: 100 });
  return data.flatMap((inv) => {
    const months = inv.publicMetadata?.trialMonths;
    return isValidTrialMonths(months) ? [{ id: inv.id, email: inv.emailAddress, months, createdAt: inv.createdAt }] : [];
  });
}

/**
 * Starts the invited trial on the creator's first workspace, counted from when it was created, then
 * clears it so later workspaces get the standard trial.
 */
export async function applyPendingTrial(orgId: string, createdBy: string, orgCreatedAt: number) {
  const clerk = await clerkClient();
  const user = await clerk.users.getUser(createdBy);
  const months = user.publicMetadata?.trialMonths;
  if (!isValidTrialMonths(months)) return null;

  const trialEndsAtOverride = addMonths(orgCreatedAt, months);
  await clerk.organizations.updateOrganizationMetadata(orgId, { publicMetadata: { trialEndsAtOverride } });
  // Clerk merges metadata updates, so clearing requires an explicit null rather than omitting the key.
  await clerk.users.updateUserMetadata(createdBy, { publicMetadata: { trialMonths: null } });
  return trialEndsAtOverride;
}
