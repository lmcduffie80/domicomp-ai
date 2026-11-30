import { useState } from "react";
import { useClerk } from "@clerk/react";
import { AuthShell } from "@/components/AuthShell";
import { errorMessage, inputClass, primaryButtonClass, type ClerkError } from "@/lib/authUi";

const PRIVACY_URL = "https://domicomp-ai.com/privacy";
const MIN_PASSWORD_LENGTH = 15;

type SignUpResult = {
  status: string | null;
  createdSessionId: string | null;
  missingFields?: string[];
  unverifiedFields?: string[];
};

// Minimal type for the sign-up client resource
type ClerkSignUp = SignUpResult & {
  create: (p: { emailAddress: string; password: string; firstName?: string; lastName?: string }) => Promise<ClerkSignUp>;
  prepareEmailAddressVerification: (p: { strategy: "email_code" }) => Promise<ClerkSignUp>;
  attemptEmailAddressVerification: (p: { code: string }) => Promise<ClerkSignUp>;
};

export function SignUpScreen({ initialEmail = "", onSignIn }: {
  initialEmail?: string;
  onSignIn: (email: string) => void;
}) {
  const clerk = useClerk();
  const [step, setStep] = useState<"details" | "code">("details");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [accountExists, setAccountExists] = useState(false);

  function getSignUp(): ClerkSignUp | null {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (clerk as any).client?.signUp ?? null;
  }

  async function handleCreate() {
    const su = getSignUp();
    if (!su || !email.trim() || !password) return;
    setLoading(true); setError(null); setAccountExists(false);
    try {
      const created = await su.create({
        emailAddress: email.trim(),
        password,
        firstName: firstName.trim() || undefined,
        lastName: lastName.trim() || undefined,
      });
      await created.prepareEmailAddressVerification({ strategy: "email_code" });
      setStep("code");
    } catch (e) {
      if ((e as ClerkError).errors?.[0]?.code === "form_identifier_exists") {
        setAccountExists(true);
        setError("An account with this email already exists.");
      } else {
        setError(errorMessage(e, "Could not create your account"));
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify() {
    const su = getSignUp();
    if (!su || code.length < 6) return;
    setLoading(true); setError(null);
    try {
      const result = await su.attemptEmailAddressVerification({ code: code.trim() });
      if (result.status === "complete" && result.createdSessionId) {
        await clerk.setActive({ session: result.createdSessionId });
      } else {
        const missing = [...(result.missingFields ?? []), ...(result.unverifiedFields ?? [])];
        setError(`Your account needs more information${missing.length ? `: ${missing.join(", ")}` : ""}. Please contact support@domicomp-ai.com.`);
      }
    } catch (e) {
      setError(errorMessage(e, "Invalid code"));
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    const su = getSignUp();
    if (!su) return;
    setLoading(true); setError(null);
    try {
      await su.prepareEmailAddressVerification({ strategy: "email_code" });
    } catch (e) {
      setError(errorMessage(e, "Could not resend the code"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      footer={
        <p className="mt-6 text-sm text-emerald-200">
          Already have an account?{" "}
          <button onClick={() => onSignIn(email.trim())} className="font-semibold text-white underline">
            Sign in
          </button>
        </p>
      }
    >
      {step === "details" ? (
        <>
          <h2 className="text-lg font-bold text-gray-900 mb-1">Create your account</h2>
          <p className="text-sm text-gray-500 mb-6">Start with a 7-day free trial. No card needed.</p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">First name</label>
              <input
                autoComplete="given-name"
                value={firstName}
                onChange={e => setFirstName(e.target.value)}
                onClick={e => (e.target as HTMLInputElement).focus()}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Last name</label>
              <input
                autoComplete="family-name"
                value={lastName}
                onChange={e => setLastName(e.target.value)}
                onClick={e => (e.target as HTMLInputElement).focus()}
                className={inputClass}
              />
            </div>
          </div>

          <label className="mt-4 block text-xs font-semibold text-gray-600 mb-1.5">Email address</label>
          <input
            type="email"
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            onClick={e => (e.target as HTMLInputElement).focus()}
            placeholder="you@example.com"
            className={inputClass}
          />

          <label className="mt-4 block text-xs font-semibold text-gray-600 mb-1.5">Password</label>
          <input
            type="password"
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="new-password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleCreate()}
            onClick={e => (e.target as HTMLInputElement).focus()}
            className={inputClass}
          />
          <p className="mt-1.5 text-xs text-gray-400">At least {MIN_PASSWORD_LENGTH} characters</p>

          {error && <p className="mt-3 text-xs text-red-500">{error}</p>}
          {accountExists && (
            <button onClick={() => onSignIn(email.trim())} className="mt-2 text-xs font-semibold text-green-800 underline">
              Sign in instead
            </button>
          )}

          <button
            onClick={handleCreate}
            disabled={loading || !email.trim() || password.length < MIN_PASSWORD_LENGTH}
            className={primaryButtonClass}
          >
            {loading ? "Creating account…" : "Create account →"}
          </button>

          <p className="mt-4 text-center text-xs leading-relaxed text-gray-400">
            By creating an account you agree to our{" "}
            <a href={PRIVACY_URL} target="_blank" rel="noreferrer" className="underline">Privacy Policy</a>.
          </p>
        </>
      ) : (
        <>
          <button
            onClick={() => { setStep("details"); setCode(""); setError(null); }}
            className="mb-5 text-xs text-gray-400 flex items-center gap-1"
          >
            ← Back
          </button>
          <h2 className="text-lg font-bold text-gray-900 mb-1">Verify your email</h2>
          <p className="text-sm text-gray-500 mb-6">
            We sent a 6-digit code to <span className="font-medium text-gray-700">{email}</span>
          </p>

          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Verification code</label>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={e => setCode(e.target.value.replace(/\D/g, ""))}
            onKeyDown={e => e.key === "Enter" && handleVerify()}
            placeholder="000000"
            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-center text-2xl font-bold tracking-[0.4em] focus:outline-none focus:ring-2 focus:ring-green-700 focus:border-transparent"
          />

          {error && <p className="mt-3 text-xs text-red-500">{error}</p>}

          <button onClick={handleVerify} disabled={loading || code.length < 6} className={primaryButtonClass}>
            {loading ? "Verifying…" : "Verify and continue →"}
          </button>

          <button onClick={handleResend} disabled={loading} className="mt-3 w-full text-xs text-gray-400 py-2">
            Resend code
          </button>
        </>
      )}
    </AuthShell>
  );
}
