"use client";

import { useAuth } from "@clerk/nextjs";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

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

/** Signs the user out after 20 minutes without activity, warning them a minute beforehand. */
export function IdleSignOut() {
  const { isSignedIn, sessionId, signOut } = useAuth();
  if (!isSignedIn || !sessionId) return null;
  return (
    <IdleTimer
      sessionId={sessionId}
      onExpire={async () => {
        // If Clerk can't reach its servers (e.g. the computer just woke up), the session survives;
        // reloading /sign-in retries, because the stale timestamp signs this session out again on load.
        const fallback = setTimeout(() => window.location.replace("/sign-in"), 10_000);
        try {
          await signOut({ redirectUrl: "/sign-in" });
        } catch {
          window.location.replace("/sign-in");
        } finally {
          clearTimeout(fallback);
        }
      }}
    />
  );
}

export function IdleTimer({ sessionId, onExpire }: { sessionId: string; onExpire: () => void }) {
  const [warning, setWarning] = useState(false);
  const [expired, setExpired] = useState(false);
  const onExpireRef = useRef(onExpire);
  useEffect(() => {
    onExpireRef.current = onExpire;
  });

  useEffect(() => {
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
        onExpireRef.current();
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
  }, [sessionId]);

  if (expired) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background" role="status">
        <p className="text-sm text-muted-foreground">Signing you out…</p>
      </div>
    );
  }
  if (!warning) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4" role="alertdialog" aria-modal="true" aria-labelledby="idle-title">
      <div className="w-full max-w-sm rounded-xl bg-background p-6 shadow-xl">
        <h2 id="idle-title" className="text-lg font-semibold">Still there?</h2>
        <p className="mt-2 text-sm text-muted-foreground">You&apos;ll be signed out in 1 minute for security.</p>
        <Button
          className="mt-5 w-full"
          onClick={() => {
            writeLastActive(sessionId);
            setWarning(false);
          }}
        >
          Stay signed in
        </Button>
      </div>
    </div>
  );
}
