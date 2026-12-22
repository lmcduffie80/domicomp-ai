import { useState } from "react";
import { useAuth, useOrganization } from "@clerk/react";
import { SignInScreen } from "@/screens/SignInScreen";
import { SignUpScreen } from "@/screens/SignUpScreen";
import { OrgPickerScreen } from "@/screens/OrgPickerScreen";
import { DealScreen } from "@/screens/DealScreen";
import { AiConsentProvider } from "@/components/AiConsentProvider";
import { IdleSignOut } from "@/components/IdleSignOut";
import { UpdateRequiredScreen } from "@/screens/UpdateRequiredScreen";
import { useRequiredUpdate } from "@/lib/appUpdate";

export default function App() {
  // Clerk forces organization selection, so a new account's session stays "pending" until it
  // creates or picks a company; treat that as signed in so OrgPickerScreen can finish the task.
  const { isLoaded, isSignedIn } = useAuth({ treatPendingAsSignedOut: false });
  const { organization } = useOrganization();
  const [authScreen, setAuthScreen] = useState<{ mode: "signIn" | "signUp"; email: string }>({ mode: "signIn", email: "" });
  const [wasSignedIn, setWasSignedIn] = useState(isSignedIn);
  const updateUrl = useRequiredUpdate();
  if (isSignedIn !== wasSignedIn) {
    setWasSignedIn(isSignedIn);
    if (isSignedIn) setAuthScreen({ mode: "signIn", email: "" });
  }

  if (updateUrl) return <UpdateRequiredScreen storeUrl={updateUrl} />;

  if (!isLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0d1f17]">
        <div className="size-10 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
      </div>
    );
  }

  if (!isSignedIn) {
    return authScreen.mode === "signUp" ? (
      <SignUpScreen key="signUp" initialEmail={authScreen.email} onSignIn={email => setAuthScreen({ mode: "signIn", email })} />
    ) : (
      <SignInScreen key="signIn" initialEmail={authScreen.email} onCreateAccount={email => setAuthScreen({ mode: "signUp", email })} />
    );
  }
  return (
    <>
      <IdleSignOut />
      {organization ? (
        <AiConsentProvider>
          <DealScreen />
        </AiConsentProvider>
      ) : (
        <OrgPickerScreen />
      )}
    </>
  );
}
