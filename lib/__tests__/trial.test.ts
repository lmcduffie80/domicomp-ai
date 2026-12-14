import { describe, it, expect } from "vitest";
import { TRIAL_LAUNCH_MS, addMonths, isTrialActive, trialDaysLeft, trialEndsAt } from "@/lib/trial";

const DAY = 86_400_000;
const created = TRIAL_LAUNCH_MS + 3 * DAY;

describe("trialEndsAt", () => {
  it("ends 7 days after the org is created", () => {
    expect(trialEndsAt(created)).toBe(created + 7 * DAY);
  });

  it("gives orgs created before launch a full trial from launch day", () => {
    expect(trialEndsAt(TRIAL_LAUNCH_MS - 90 * DAY)).toBe(TRIAL_LAUNCH_MS + 7 * DAY);
  });

  it("uses an explicit trialStartedAt override when present", () => {
    const start = TRIAL_LAUNCH_MS - 30 * DAY;
    expect(trialEndsAt(created, start)).toBe(start + 7 * DAY);
  });

  it("uses an admin-set end date over the standard window, even if it's shorter", () => {
    const longer = created + 180 * DAY;
    expect(trialEndsAt(created, null, longer)).toBe(longer);
    expect(trialEndsAt(created, created - 30 * DAY, longer)).toBe(longer);
    expect(trialEndsAt(created, null, created + DAY)).toBe(created + DAY);
  });
});

describe("addMonths", () => {
  it("lands on the same calendar day", () => {
    expect(addMonths(Date.UTC(2026, 11, 14, 14, 21), 6)).toBe(Date.UTC(2027, 5, 14, 14, 21));
  });

  it("rolls over the year", () => {
    expect(addMonths(Date.UTC(2026, 10, 1), 12)).toBe(Date.UTC(2027, 10, 1));
  });

  it("clamps to the end of shorter months", () => {
    expect(addMonths(Date.UTC(2026, 7, 31), 6)).toBe(Date.UTC(2027, 1, 28));
    expect(addMonths(Date.UTC(2027, 7, 31), 6)).toBe(Date.UTC(2028, 1, 29));
  });
});

describe("isTrialActive", () => {
  const ends = trialEndsAt(created);

  it("is active on day 1 and the last moment of day 7", () => {
    expect(isTrialActive(ends, created)).toBe(true);
    expect(isTrialActive(ends, ends - 1)).toBe(true);
  });

  it("expires exactly at the end and stays expired", () => {
    expect(isTrialActive(ends, ends)).toBe(false);
    expect(isTrialActive(ends, ends + 30 * DAY)).toBe(false);
  });
});

describe("trialDaysLeft", () => {
  const ends = trialEndsAt(created);

  it("counts 7 days at the start", () => {
    expect(trialDaysLeft(ends, created)).toBe(7);
  });

  it("rounds a partial final day up to 1", () => {
    expect(trialDaysLeft(ends, ends - 60_000)).toBe(1);
  });

  it("never goes negative after expiry", () => {
    expect(trialDaysLeft(ends, ends + 5 * DAY)).toBe(0);
  });
});
