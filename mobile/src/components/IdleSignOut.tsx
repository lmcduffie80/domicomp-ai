import { useEffect, useState } from "react";
import { useAuth, useClerk } from "@clerk/react";

const IDLE_MS = 20 * 60_000;
const WARN_MS = 60_000;
const CHECK_MS = 15_000;
const STORAGE_KEY = "domicomp:last-active";
const ACTIVITY_EVENTS = ["pointerdown", "keydown", "scroll", "wheel", "touchstart"] as const;

/** Stored as "<sessionId>:<timestamp>" so a new sign-in never inherits an old session's idle time. */
function readLastActive(sessionId: string): number | null {
  const [sid, t] = (localStorage.getItem(STORAGE_KEY) ?? "").split(":");
  return sid === sessionId && t ? Number(t) : null;
}

function writeLastActive(sessionId: string) {
  localStorage.setItem(STORAGE_KEY, `${sessionId}:${Date.now()}`);
}

/**
 * Signs the user out after 20 minutes without activity, warning them a minute beforehand.
 * Timers pause while the app is in the background, so the check also runs when it returns to the foreground.
 */
export function IdleSignOut() {
  const { sessionId } = useAuth({ treatPendingAsSignedOut: false });
  const { signOut } = useClerk();
  const [warning, setWarning] = useState(false);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    if (!sessionId) return;
    if (readLastActive(sessionId) === null) writeLastActive(sessionId);

    let lastWrite = 0;
    let expiring = false;
    const onActivity = () => {
      if (expiring || Date.now() - lastWrite < 5_000) return;
      lastWrite = Date.now();
      writeLastActive(sessionId);
      setWarning(false);
    };

    const check = () => {
      const last = readLastActive(sessionId) ?? Date.now();
      const idle = Date.now() - last;
      if (idle >= IDLE_MS) {
        if (expiring) return;
        expiring = true;
        setWarning(false);
        setExpired(true);
        // Offline sign-outs fail; the next check retries. The stale timestamp also signs out again on relaunch.
        signOut().catch(() => {
          expiring = false;
        });
      } else {
        setWarning(idle >= IDLE_MS - WARN_MS);
      }
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") check();
    };

    for (const e of ACTIVITY_EVENTS) window.addEventListener(e, onActivity, { passive: true });
    document.addEventListener("visibilitychange", onVisible);
    const timer = setInterval(check, CHECK_MS);
    check();
    return () => {
      for (const e of ACTIVITY_EVENTS) window.removeEventListener(e, onActivity);
      document.removeEventListener("visibilitychange", onVisible);
      clearInterval(timer);
    };
  }, [sessionId, signOut]);

  if (expired) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0d1f17]" role="status">
        <p className="text-sm text-emerald-200">Signing you out…</p>
      </div>
    );
  }
  if (!warning) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 p-4 md:items-center" role="alertdialog" aria-modal="true" aria-labelledby="idle-title">
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-left shadow-xl">
        <h2 id="idle-title" className="text-lg font-bold text-slate-900">Still there?</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">You&apos;ll be signed out in 1 minute for security.</p>
        <button
          onClick={() => {
            if (sessionId) writeLastActive(sessionId);
            setWarning(false);
          }}
          className="mt-5 w-full rounded-xl bg-emerald-600 py-3.5 text-sm font-semibold text-white active:scale-95 transition-transform"
        >
          Stay signed in
        </button>
      </div>
    </div>
  );
}
