import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock("@/lib/db", () => ({ getDb: vi.fn() }));

const { parseReviewInput, publicName } = await import("@/lib/reviews");

describe("parseReviewInput", () => {
  it("accepts a valid review and trims text", () => {
    expect(parseReviewInput({ rating: 5, comment: "  Great  ", displayRole: " Investor ", allowPublic: true })).toEqual({
      rating: 5,
      comment: "Great",
      displayRole: "Investor",
      allowPublic: true,
    });
  });

  it("defaults optional fields and treats anything but true as not public", () => {
    expect(parseReviewInput({ rating: "3", allowPublic: "yes" })).toEqual({
      rating: 3,
      comment: "",
      displayRole: "",
      allowPublic: false,
    });
  });

  it.each([0, 6, 4.5, "abc", null])("rejects rating %s", (rating) => {
    expect(typeof parseReviewInput({ rating })).toBe("string");
  });

  it("rejects missing body and overlong text", () => {
    expect(typeof parseReviewInput(null)).toBe("string");
    expect(typeof parseReviewInput({ rating: 4, comment: "x".repeat(1001) })).toBe("string");
    expect(typeof parseReviewInput({ rating: 4, displayRole: "x".repeat(81) })).toBe("string");
  });
});

describe("publicName", () => {
  it("shows first name and last initial only", () => {
    expect(publicName("Lee", "mcDuffie")).toBe("Lee M.");
    expect(publicName(" Lee ", null)).toBe("Lee");
    expect(publicName(null, "McDuffie")).toBe("DomiComp customer");
  });
});
