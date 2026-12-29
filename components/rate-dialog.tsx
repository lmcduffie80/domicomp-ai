"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export type MyReview = {
  rating: number;
  comment: string;
  displayRole: string;
  allowPublic: boolean;
  approved: boolean;
  displayName: string;
};

const LABELS = ["", "Poor", "Fair", "Good", "Great", "Excellent"];

export function RateDialog({ open, onClose, prompted = false }: { open: boolean; onClose: () => void; prompted?: boolean }) {
  return open ? <RateForm onClose={onClose} prompted={prompted} /> : null;
}

function RateForm({ onClose, prompted }: { onClose: () => void; prompted: boolean }) {
  const [loaded, setLoaded] = useState(false);
  const [existing, setExisting] = useState<MyReview | null>(null);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [displayRole, setDisplayRole] = useState("");
  const [allowPublic, setAllowPublic] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/reviews")
      .then((r) => (r.ok ? r.json() : { review: null }))
      .then(({ review }: { review: MyReview | null }) => {
        setExisting(review);
        setRating(review?.rating ?? 0);
        setComment(review?.comment ?? "");
        setDisplayRole(review?.displayRole ?? "");
        setAllowPublic(review?.allowPublic ?? true);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!rating) return setError("Tap a star to choose your rating");
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, comment, displayRole, allowPublic }),
      });
      const data = await res.json();
      if (!res.ok) return setError(data.error ?? "Something went wrong");
      toast.success(existing ? "Your review was updated" : "Thanks for rating DomiComp AI!");
      onClose();
    } catch {
      setError("Network error — please try again");
    } finally {
      setSaving(false);
    }
  }

  const shown = hover || rating;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-md rounded-xl border bg-background p-6 shadow-xl">
        <form onSubmit={submit} className="grid gap-4">
          <div>
            <h2 className="font-semibold">{existing ? "Update your rating" : prompted ? "Enjoying DomiComp AI?" : "Rate DomiComp AI"}</h2>
            <p className="text-sm text-muted-foreground">
              {prompted && !existing
                ? "You've analyzed a few deals now. How is it working for you?"
                : "Your feedback goes straight to our team and helps us improve."}
            </p>
          </div>

          <div className="flex flex-col items-center gap-1.5">
            <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-label={`${n} star${n > 1 ? "s" : ""}`}
                  disabled={!loaded}
                  onMouseEnter={() => setHover(n)}
                  onClick={() => setRating(n)}
                  className="rounded p-0.5 transition-transform hover:scale-110"
                >
                  <Star className={`size-8 ${n <= shown ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40"}`} />
                </button>
              ))}
            </div>
            <p className="h-4 text-xs font-medium text-muted-foreground">{LABELS[shown]}</p>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="review-comment">What do you think? (optional)</Label>
            <Textarea
              id="review-comment"
              rows={4}
              maxLength={1000}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="What do you like, and what could be better?"
            />
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="review-role">Your role (optional)</Label>
            <Input
              id="review-role"
              maxLength={80}
              value={displayRole}
              onChange={(e) => setDisplayRole(e.target.value)}
              placeholder="e.g. Real estate investor"
            />
          </div>

          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              checked={allowPublic}
              onChange={(e) => setAllowPublic(e.target.checked)}
              className="mt-0.5 size-4 accent-primary"
            />
            <span className="text-muted-foreground">
              DomiComp AI may feature my review on its website with my first name and last initial
              {existing?.displayName ? ` (${existing.displayName})` : ""}.
            </span>
          </label>

          {error && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}

          <div className="flex gap-2">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>
              {prompted && !existing ? "Not now" : "Cancel"}
            </Button>
            <Button type="submit" className="flex-1" disabled={saving || !loaded}>
              {saving ? "Saving…" : existing ? "Update" : "Submit"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
