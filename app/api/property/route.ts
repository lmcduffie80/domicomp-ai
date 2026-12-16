import { after } from "next/server";
import { z } from "zod";
import { requireApiAccess } from "@/lib/require-api";
import { getProperty, getValueWithComps, RentCastError } from "@/lib/rentcast";
import { assertLookupQuota, incrementLookups } from "@/lib/usage";
import { logLookup } from "@/lib/lookup-log";

const bodySchema = z.object({
  address: z.string().min(5),
  maxRadius: z.number().positive().max(10).optional(),
  daysOld: z.number().int().positive().max(1095).optional(),
  compCount: z.number().int().min(5).max(25).optional(),
});

export async function POST(req: Request) {
  const access = await requireApiAccess();
  if ("error" in access) return access.error;

  const started = Date.now();
  const body = await req.json().catch(() => null);
  const rawAddress = typeof body?.address === "string" ? body.address : "";
  const log = (result: { ok: boolean; error?: string; compCount?: number; avmPrice?: number | null }) =>
    after(() =>
      logLookup({ orgId: access.orgId, userId: access.userId, address: rawAddress, durationMs: Date.now() - started, ...result }),
    );

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    const error = "Enter a full address: Street, City, State, Zip";
    log({ ok: false, error });
    return Response.json({ error }, { status: 400 });
  }
  const { address, maxRadius = 1, daysOld = 270, compCount = 15 } = parsed.data;

  try {
    await assertLookupQuota(access.orgId, access.entitlements);
    const [property, value] = await Promise.all([
      getProperty(address),
      getValueWithComps(address, { maxRadius, daysOld, compCount }),
    ]);
    const subject = property ?? value.subject;
    const searched = `${value.search.maxRadius} mi and ${value.search.daysOld} days`;

    if (!value.avm && !subject) {
      const error = `RentCast couldn't find this address or enough recent sales near it (searched up to ${searched}). Check the street, city, state, and zip.`;
      log({ ok: false, error });
      return Response.json({ error }, { status: 422 });
    }

    await incrementLookups(access.orgId, 1);

    let notice: string | undefined;
    if (!value.avm) {
      notice = `Property details loaded, but there weren't enough recent sales within ${searched} to estimate a value. Add comps manually on the Comps tab.`;
      log({ ok: false, error: `No valuation: not enough comps within ${searched}` });
    } else {
      if (value.widened) {
        notice = `Not enough recent sales within ${maxRadius} mi and ${daysOld} days, so comps were pulled from within ${searched}.`;
      }
      log({ ok: true, compCount: value.comps.length, avmPrice: value.avm.price });
    }

    return Response.json({ property: subject, avm: value.avm, comps: value.comps, search: value.search, notice });
  } catch (err) {
    const status = err instanceof RentCastError ? err.status : 500;
    const message = err instanceof Error ? err.message : "Property lookup failed";
    log({ ok: false, error: status === 500 ? message : `${message} (HTTP ${status})` });
    return Response.json({ error: message }, { status });
  }
}
