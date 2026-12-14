export const TRIAL_DAYS = 7;
const DAY_MS = 86_400_000;

/** Orgs created before the trial shipped get a full trial counted from this date instead. */
export const TRIAL_LAUNCH_MS = Date.UTC(2026, 10, 25);

/** An admin-set `trialEndsAtOverride` replaces the standard trial window entirely, so it can also shorten it. */
export function trialEndsAt(
  orgCreatedAt: number,
  trialStartedAt?: number | null,
  trialEndsAtOverride?: number | null,
): number {
  if (trialEndsAtOverride != null) return trialEndsAtOverride;
  const start = trialStartedAt ?? Math.max(orgCreatedAt, TRIAL_LAUNCH_MS);
  return start + TRIAL_DAYS * DAY_MS;
}

export const MAX_TRIAL_MONTHS = 24;

export function isValidTrialMonths(months: unknown): months is number {
  return Number.isInteger(months) && (months as number) >= 1 && (months as number) <= MAX_TRIAL_MONTHS;
}

/** Same calendar day `months` later in UTC, clamped to the month's last day (Aug 31 + 6 → Feb 28/29). */
export function addMonths(from: number, months: number): number {
  const d = new Date(from);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, lastDay));
  return d.getTime();
}

export function isTrialActive(endsAt: number, now = Date.now()): boolean {
  return now < endsAt;
}

export function trialDaysLeft(endsAt: number, now = Date.now()): number {
  return Math.max(0, Math.ceil((endsAt - now) / DAY_MS));
}
