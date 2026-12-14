import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const clerk = {
  users: { getUser: vi.fn(), updateUserMetadata: vi.fn() },
  organizations: { updateOrganizationMetadata: vi.fn() },
};
vi.mock("@clerk/nextjs/server", () => ({ clerkClient: async () => clerk }));

const { applyPendingTrial } = await import("@/lib/trial-invites");

const created = Date.UTC(2026, 11, 14, 15, 0);

describe("applyPendingTrial", () => {
  beforeEach(() => vi.clearAllMocks());

  it("sets the org's trial end from its creation date and clears the user's pending months", async () => {
    clerk.users.getUser.mockResolvedValue({ publicMetadata: { trialMonths: 6 } });

    const endsAt = await applyPendingTrial("org_1", "user_1", created);

    expect(endsAt).toBe(Date.UTC(2027, 5, 14, 15, 0));
    expect(clerk.organizations.updateOrganizationMetadata).toHaveBeenCalledWith("org_1", {
      publicMetadata: { trialEndsAtOverride: endsAt },
    });
    expect(clerk.users.updateUserMetadata).toHaveBeenCalledWith("user_1", { publicMetadata: { trialMonths: null } });
  });

  it("does nothing for users who weren't invited with a trial", async () => {
    for (const publicMetadata of [{}, { trialMonths: null }, { trialMonths: 0 }, { trialMonths: "6" }]) {
      clerk.users.getUser.mockResolvedValue({ publicMetadata });
      expect(await applyPendingTrial("org_1", "user_1", created)).toBeNull();
    }
    expect(clerk.organizations.updateOrganizationMetadata).not.toHaveBeenCalled();
    expect(clerk.users.updateUserMetadata).not.toHaveBeenCalled();
  });
});
