import { createContext, useContext } from "react";

/** Resolves true once the user has allowed sending deal data to the AI provider. */
export const AiConsentContext = createContext<() => Promise<boolean>>(async () => false);

export const useAiConsent = () => useContext(AiConsentContext);
