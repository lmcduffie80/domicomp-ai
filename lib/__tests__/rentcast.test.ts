import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { compSearchSteps, getValueWithComps } = await import("@/lib/rentcast");

const NOT_ENOUGH = JSON.stringify({
  status: 400,
  error: "resource/bad-request",
  message: "Not enough comparable properties were found to calculate the AVM",
});
const avmBody = { price: 200_000, priceRangeLow: 180_000, priceRangeHigh: 220_000, comparables: [{ id: "c1", formattedAddress: "1 A St", price: 199_000 }] };

const respond = (status: number, body: string | object) =>
  new Response(typeof body === "string" ? body : JSON.stringify(body), { status });

describe("compSearchSteps", () => {
  it("widens the default search to 5 mi / 365 days, then 10 mi / 730 days", () => {
    expect(compSearchSteps({ maxRadius: 1, daysOld: 270 })).toEqual([
      { maxRadius: 1, daysOld: 270 },
      { maxRadius: 5, daysOld: 365 },
      { maxRadius: 10, daysOld: 730 },
    ]);
  });

  it("never narrows what the customer asked for and skips steps that aren't wider", () => {
    expect(compSearchSteps({ maxRadius: 10, daysOld: 1095 })).toEqual([{ maxRadius: 10, daysOld: 1095 }]);
    expect(compSearchSteps({ maxRadius: 6, daysOld: 900 })).toEqual([
      { maxRadius: 6, daysOld: 900 },
      { maxRadius: 10, daysOld: 900 },
    ]);
  });
});

describe("getValueWithComps", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    vi.stubEnv("RENTCAST_API_KEY", "test");
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  const radiusOf = (call: unknown[]) => new URL(String(call[0])).searchParams.get("maxRadius");

  it("returns the first search when it has enough comps", async () => {
    fetchMock.mockResolvedValueOnce(respond(200, avmBody));
    const r = await getValueWithComps("181 Cedar Ridge Rd", { maxRadius: 1, daysOld: 270 });
    expect(r).toMatchObject({ avm: { price: 200_000 }, widened: false, search: { maxRadius: 1, daysOld: 270 } });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("widens until RentCast finds enough comps", async () => {
    fetchMock.mockResolvedValueOnce(respond(400, NOT_ENOUGH)).mockResolvedValueOnce(respond(200, avmBody));
    const r = await getValueWithComps("181 Cedar Ridge Rd", { maxRadius: 1, daysOld: 270 });
    expect(r).toMatchObject({ widened: true, search: { maxRadius: 5, daysOld: 365 } });
    expect(r.comps).toHaveLength(1);
    expect(fetchMock.mock.calls.map(radiusOf)).toEqual(["1", "5"]);
  });

  it("returns no valuation once every search comes up short", async () => {
    fetchMock.mockImplementation(async () => respond(400, NOT_ENOUGH));
    const r = await getValueWithComps("181 Cedar Ridge Rd", { maxRadius: 1, daysOld: 270 });
    expect(r).toEqual({ avm: null, subject: null, comps: [], widened: true, search: { maxRadius: 10, daysOld: 730 } });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("doesn't retry other errors", async () => {
    fetchMock.mockResolvedValueOnce(respond(401, "bad key"));
    await expect(getValueWithComps("x", { maxRadius: 1, daysOld: 270 })).rejects.toMatchObject({ status: 401 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
