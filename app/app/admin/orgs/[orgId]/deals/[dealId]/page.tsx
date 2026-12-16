import { notFound } from "next/navigation";
import { clerkClient } from "@clerk/nextjs/server";
import { AlertTriangle } from "lucide-react";
import { requireSuperAdmin } from "@/lib/admin";
import { getDealWithPhotos } from "@/lib/admin-data";
import { dealNumbers, rehabTotals } from "@/lib/calc";
import { fmtDate, fmtDateTime, money } from "@/lib/format";
import { AdminHeader, SectionTitle } from "@/components/admin-header";

export const instant = false;

export const metadata = { title: "Deal · Admin · DomiComp AI" };

const box = "rounded-xl border bg-card p-4";
const th = "px-3 py-2.5 font-medium";
const td = "px-3 py-2.5";

export default async function AdminDealPage({ params }: { params: Promise<{ orgId: string; dealId: string }> }) {
  await requireSuperAdmin();
  const { orgId, dealId } = await params;

  const clerk = await clerkClient();
  const [org, found] = await Promise.all([
    clerk.organizations.getOrganization({ organizationId: orgId }).catch(() => null),
    getDealWithPhotos(orgId, dealId),
  ]);
  if (!found) notFound();
  const { deal, photoUrls } = found;

  const numbers = dealNumbers(deal);
  const rehab = rehabTotals(deal);
  const p = deal.property;

  const summary = [
    { label: `ARV (${numbers.arvSource})`, value: numbers.arv ? money(numbers.arv) : "—" },
    { label: "Rehab total", value: rehab.total ? money(rehab.total) : "—" },
    { label: `Max offer (${deal.settings.maoPct}%)`, value: numbers.arv ? money(numbers.mao) : "—" },
    { label: "Purchase price", value: numbers.purchase ? money(numbers.purchase) : "—" },
    { label: "Profit", value: numbers.profit != null ? money(numbers.profit) : "—" },
  ];

  const facts: [string, string | number | undefined][] = [
    ["Type", p?.propertyType],
    ["Beds", p?.bedrooms],
    ["Baths", p?.bathrooms],
    ["Sq ft", p?.squareFootage?.toLocaleString()],
    ["Lot sq ft", p?.lotSize?.toLocaleString()],
    ["Year built", p?.yearBuilt],
    ["Last sale", p?.lastSalePrice ? `${money(p.lastSalePrice)}${p.lastSaleDate ? ` on ${fmtDate(Date.parse(p.lastSaleDate))}` : ""}` : undefined],
  ];

  return (
    <div className="min-h-dvh bg-background">
      <AdminHeader backHref={`/app/admin/orgs/${orgId}`} backLabel={org?.name ?? "Customer"} />

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8">
        <div>
          <h1 className="text-2xl font-bold">{deal.address || "Untitled deal"}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {org?.name} · Created {fmtDateTime(deal.createdAt)} · Updated {fmtDateTime(deal.updatedAt)}
          </p>
          <p className="font-mono text-xs text-muted-foreground">Deal {deal.id}</p>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          {summary.map((s) => (
            <div key={s.label} className={box}>
              <p className="text-xl font-bold tabular-nums">{s.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>

        <section>
          <SectionTitle>Property</SectionTitle>
          {p ? (
            <div className={`${box} grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4`}>
              {facts.map(([label, value]) => (
                <div key={label}>
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="font-medium">{value ?? "—"}</p>
                </div>
              ))}
              <div>
                <p className="text-xs text-muted-foreground">RentCast AVM</p>
                <p className="font-medium">
                  {deal.avm ? `${money(deal.avm.price)} (${money(deal.avm.priceRangeLow)}–${money(deal.avm.priceRangeHigh)})` : "—"}
                </p>
              </div>
            </div>
          ) : (
            <p className={`${box} text-sm text-muted-foreground`}>No property data. The lookup never ran or didn&apos;t succeed for this deal.</p>
          )}
        </section>

        <section>
          <SectionTitle>Comps ({deal.comps.filter((c) => c.included).length} of {deal.comps.length} used)</SectionTitle>
          {deal.comps.length ? (
            <div className="overflow-x-auto rounded-xl border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50 text-left text-muted-foreground">
                    <th className={th}>Address</th>
                    <th className={`${th} text-right`}>Price</th>
                    <th className={`${th} text-right`}>Bd / Ba</th>
                    <th className={`${th} text-right`}>Sq ft</th>
                    <th className={`${th} text-right`}>Distance</th>
                    <th className={th}>Status</th>
                    <th className={th}>Used</th>
                  </tr>
                </thead>
                <tbody>
                  {deal.comps.map((c) => (
                    <tr key={c.id} className={`border-b last:border-0 ${c.included ? "" : "text-muted-foreground"}`}>
                      <td className={td}>
                        {c.formattedAddress}
                        {c.manual && <span className="ml-1.5 text-xs text-muted-foreground">(added manually)</span>}
                      </td>
                      <td className={`${td} text-right tabular-nums`}>{money(c.price)}</td>
                      <td className={`${td} text-right tabular-nums`}>{c.bedrooms ?? "—"} / {c.bathrooms ?? "—"}</td>
                      <td className={`${td} text-right tabular-nums`}>{c.squareFootage?.toLocaleString() ?? "—"}</td>
                      <td className={`${td} text-right tabular-nums`}>{c.distance != null ? `${c.distance.toFixed(2)} mi` : "—"}</td>
                      <td className={td}>{c.status ?? "—"}</td>
                      <td className={td}>{c.included ? "Yes" : "No"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className={`${box} text-sm text-muted-foreground`}>No comps.</p>
          )}
        </section>

        <section>
          <SectionTitle>Photos ({deal.photos.length})</SectionTitle>
          {deal.photos.length ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {deal.photos.map((ph) => {
                const src = photoUrls[ph.id];
                return (
                  <figure key={ph.id} className="overflow-hidden rounded-xl border bg-card">
                    {src ? (
                      <a href={src} target="_blank" rel="noreferrer">
                        {/* eslint-disable-next-line @next/next/no-img-element -- arbitrary customer blob URLs */}
                        <img src={src} alt={ph.room} className="aspect-[4/3] w-full object-cover" loading="lazy" />
                      </a>
                    ) : (
                      <div className="grid aspect-[4/3] place-items-center text-xs text-muted-foreground">File missing</div>
                    )}
                    <figcaption className="px-3 py-2 text-xs">
                      <span className="font-medium">{ph.room}</span> · {fmtDate(ph.createdAt)}
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          ) : (
            <p className={`${box} text-sm text-muted-foreground`}>No photos.</p>
          )}
        </section>

        {deal.photoAnalysis && (
          <section>
            <SectionTitle>Photo analysis</SectionTitle>
            <div className={`${box} space-y-3 text-sm`}>
              <p>
                <span className="font-semibold">{deal.photoAnalysis.conditionLabel}</span> ({deal.photoAnalysis.overallCondition}/5)
              </p>
              <p className="text-muted-foreground">{deal.photoAnalysis.summary}</p>
              {deal.photoAnalysis.redFlags.length > 0 && (
                <ul className="space-y-1">
                  {deal.photoAnalysis.redFlags.map((f, i) => (
                    <li key={i} className="flex items-start gap-1.5 text-amber-700">
                      <AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> {f}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )}

        <section>
          <SectionTitle>Rehab items ({deal.rehab.length})</SectionTitle>
          {deal.rehab.length ? (
            <div className="overflow-x-auto rounded-xl border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50 text-left text-muted-foreground">
                    <th className={th}>Task</th>
                    <th className={th}>Product</th>
                    <th className={th}>Store</th>
                    <th className={`${th} text-right`}>Qty</th>
                    <th className={`${th} text-right`}>Unit price</th>
                    <th className={`${th} text-right`}>Materials</th>
                  </tr>
                </thead>
                <tbody>
                  {deal.rehab.map((r) => (
                    <tr key={r.id} className="border-b last:border-0">
                      <td className={td}>{r.task}</td>
                      <td className={td}>
                        {r.url ? (
                          <a href={r.url} target="_blank" rel="noreferrer" className="hover:underline">
                            {r.productName}
                          </a>
                        ) : (
                          r.productName
                        )}
                      </td>
                      <td className={td}>{r.store}</td>
                      <td className={`${td} text-right tabular-nums`}>
                        {r.quantity} {r.unit}
                      </td>
                      <td className={`${td} text-right tabular-nums`}>{money(r.unitPrice)}</td>
                      <td className={`${td} text-right tabular-nums`}>{money(r.unitPrice * r.quantity)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="border-t px-3 py-2.5 text-right text-sm text-muted-foreground">
                Materials {money(rehab.materials)} · Labor {money(rehab.labor)} · Contingency {money(rehab.contingency)} ·{" "}
                <span className="font-semibold text-foreground">Total {money(rehab.total)}</span>
              </p>
            </div>
          ) : (
            <p className={`${box} text-sm text-muted-foreground`}>No rehab items.</p>
          )}
        </section>

        <section>
          <details className={box}>
            <summary className="cursor-pointer text-sm font-medium">Raw deal data (for debugging)</summary>
            <pre className="mt-3 max-h-[600px] overflow-auto rounded-lg bg-muted p-3 text-xs">{JSON.stringify(deal, null, 2)}</pre>
          </details>
        </section>
      </main>
    </div>
  );
}
