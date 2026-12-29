import { getPublicReviews } from "@/lib/reviews";
import { StarRow } from "@/components/star-row";

/** Approved customer reviews for the homepage. Renders nothing until at least one is approved. */
export async function PublicReviews() {
  const reviews = await getPublicReviews().catch((e) => {
    console.error("Homepage: could not load reviews", e);
    return [];
  });
  if (!reviews.length) return null;

  return (
    <section className="mx-auto max-w-6xl px-4 py-20">
      <div className="mb-12 text-center">
        <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-primary">Customer reviews</p>
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">What investors are saying</h2>
      </div>
      <div className="grid gap-6 md:grid-cols-3">
        {reviews.map(({ id, rating, comment, name, role }) => (
          <div key={id} className="flex flex-col rounded-2xl border bg-background p-6">
            <StarRow rating={rating} className="size-4" />
            {comment && <p className="mt-4 text-sm leading-relaxed text-muted-foreground">&ldquo;{comment}&rdquo;</p>}
            <div className="mt-auto flex items-center gap-3 pt-5">
              <div className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                {name[0]}
              </div>
              <div>
                <p className="text-sm font-semibold">{name}</p>
                {role && <p className="text-xs text-muted-foreground">{role}</p>}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
