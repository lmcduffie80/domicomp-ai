import { useEffect, useState } from "react";
import { Loader2, Star } from "lucide-react";
import { useApi } from "@/lib/useApi";
import type { MyReview } from "@/lib/api";

const LABELS = ["", "Poor", "Fair", "Good", "Great", "Excellent"];

export function RateSheet({ open, onClose, prompted = false }: { open: boolean; onClose: () => void; prompted?: boolean }) {
  return open ? <RateForm onClose={onClose} prompted={prompted} /> : null;
}

function RateForm({ onClose, prompted }: { onClose: () => void; prompted: boolean }) {
  const { call } = useApi();
  const [loaded, setLoaded] = useState(false);
  const [existing, setExisting] = useState<MyReview | null>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [displayRole, setDisplayRole] = useState("");
  const [allowPublic, setAllowPublic] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    call(a => a.reviews.mine())
      .then(({ review }) => {
        setExisting(review);
        setRating(review?.rating ?? 0);
        setComment(review?.comment ?? "");
        setDisplayRole(review?.displayRole ?? "");
        setAllowPublic(review?.allowPublic ?? true);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, [call]);

  async function submit() {
    if (!rating) return setError("Tap a star to choose your rating.");
    setSaving(true);
    setError(null);
    try {
      await call(a => a.reviews.save({ rating, comment, displayRole, allowPublic }));
      setDone(true);
    } catch (e) {
      setError((e as Error).message || "Could not save your rating.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 md:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rate-title"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-left shadow-xl">
        {done ? (
          <div className="text-center">
            <div className="mx-auto mb-3 grid size-14 place-items-center rounded-2xl bg-amber-50">
              <Star className="size-7 fill-amber-400 text-amber-400" />
            </div>
            <h2 id="rate-title" className="text-lg font-bold text-slate-900">Thank you!</h2>
            <p className="mt-2 text-sm text-slate-600">Your feedback goes straight to our team and helps us improve.</p>
            <button onClick={onClose} className="mt-5 w-full rounded-xl bg-green-800 py-3.5 text-sm font-semibold text-white active:scale-95 transition-transform">
              Done
            </button>
          </div>
        ) : (
          <>
            <h2 id="rate-title" className="text-lg font-bold text-slate-900">
              {existing ? "Update your rating" : prompted ? "Enjoying DomiComp AI?" : "Rate DomiComp AI"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {prompted && !existing
                ? "You've analyzed a few deals now. How is it working for you?"
                : "Your feedback goes straight to our team."}
            </p>

            <div className="mt-4 flex flex-col items-center gap-1">
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    disabled={!loaded}
                    aria-label={`${n} star${n > 1 ? "s" : ""}`}
                    onClick={() => setRating(n)}
                    className="p-1 active:scale-90 transition-transform"
                  >
                    <Star className={`size-9 ${n <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} />
                  </button>
                ))}
              </div>
              <p className="h-4 text-xs font-medium text-slate-500">{LABELS[rating]}</p>
            </div>

            <label className="mt-3 block text-xs font-semibold text-slate-600" htmlFor="rate-comment">
              What do you think? (optional)
            </label>
            <textarea
              id="rate-comment"
              rows={3}
              maxLength={1000}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="What do you like, and what could be better?"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-base text-slate-900 outline-none focus:border-green-700"
            />

            <label className="mt-3 block text-xs font-semibold text-slate-600" htmlFor="rate-role">
              Your role (optional)
            </label>
            <input
              id="rate-role"
              maxLength={80}
              value={displayRole}
              onChange={(e) => setDisplayRole(e.target.value)}
              placeholder="e.g. Real estate investor"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-base text-slate-900 outline-none focus:border-green-700"
            />

            <label className="mt-3 flex items-start gap-2.5 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={allowPublic}
                onChange={(e) => setAllowPublic(e.target.checked)}
                className="mt-0.5 size-4 shrink-0 accent-green-800"
              />
              DomiComp AI may feature my review on its website with my first name and last initial
              {existing?.displayName ? ` (${existing.displayName})` : ""}.
            </label>

            {error && <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}

            <button
              onClick={submit}
              disabled={saving || !loaded}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-green-800 py-3.5 text-sm font-semibold text-white active:scale-95 transition-transform disabled:opacity-60"
            >
              {saving && <Loader2 className="size-4 animate-spin" />}
              {saving ? "Saving…" : existing ? "Update rating" : "Submit rating"}
            </button>
            <button
              onClick={onClose}
              disabled={saving}
              className="mt-3 w-full rounded-xl border border-slate-200 py-3 text-sm font-semibold text-slate-700"
            >
              {prompted && !existing ? "Not now" : "Cancel"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
