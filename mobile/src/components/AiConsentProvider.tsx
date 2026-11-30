import { useCallback, useRef, useState, type ReactNode } from "react";
import { Preferences } from "@capacitor/preferences";
import { Sparkles } from "lucide-react";
import { AiConsentContext } from "@/lib/aiConsent";

const CONSENT_KEY = "ai_data_sharing_consent_v1";

export function AiConsentProvider({ children }: { children: ReactNode }) {
  const granted = useRef(false);
  const [pending, setPending] = useState<((ok: boolean) => void) | null>(null);

  const ensureConsent = useCallback(async () => {
    if (granted.current) return true;
    const { value } = await Preferences.get({ key: CONSENT_KEY });
    if (value === "granted") {
      granted.current = true;
      return true;
    }
    return new Promise<boolean>(resolve => setPending(() => resolve));
  }, []);

  function answer(ok: boolean) {
    if (ok) {
      granted.current = true;
      void Preferences.set({ key: CONSENT_KEY, value: "granted" });
    }
    pending?.(ok);
    setPending(null);
  }

  return (
    <AiConsentContext.Provider value={ensureConsent}>
      {children}
      {pending && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 md:items-center" role="dialog" aria-modal="true" aria-labelledby="ai-consent-title">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-left shadow-xl">
            <div className="flex size-10 items-center justify-center rounded-2xl bg-green-50 text-green-800">
              <Sparkles className="size-5" />
            </div>
            <h2 id="ai-consent-title" className="mt-3 text-lg font-bold text-slate-900">Allow AI analysis?</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              To create condition reports, ARV estimates, rehab pricing and chat answers, DomiComp AI sends the
              information for that request to <span className="font-medium text-slate-800">OpenAI</span>: your
              property photos, the property address and details, comparable sales and your deal numbers.
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              OpenAI uses it only to return results to you, not to train its models. Nothing is sent unless you allow it.
              {" "}
              <a href="https://domicomp-ai.com/privacy" target="_blank" rel="noreferrer" className="font-medium text-green-800 underline">
                Privacy Policy
              </a>
            </p>
            <button
              onClick={() => answer(true)}
              className="mt-5 w-full rounded-xl bg-green-800 py-3.5 text-sm font-semibold text-white active:scale-95 transition-transform"
            >
              Allow
            </button>
            <button
              onClick={() => answer(false)}
              className="mt-3 w-full rounded-xl border border-slate-200 py-3 text-sm font-semibold text-slate-700"
            >
              Not now
            </button>
          </div>
        </div>
      )}
    </AiConsentContext.Provider>
  );
}
