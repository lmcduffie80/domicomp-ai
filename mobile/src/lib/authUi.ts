export type ClerkError = { errors?: { message: string; longMessage?: string; code?: string }[]; message?: string };

export function errorMessage(e: unknown, fallback: string) {
  const err = e as ClerkError;
  return err.errors?.[0]?.longMessage ?? err.errors?.[0]?.message ?? err.message ?? fallback;
}

export const inputClass =
  "w-full rounded-xl border border-gray-200 px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-green-700 focus:border-transparent";
export const primaryButtonClass =
  "mt-5 w-full rounded-xl bg-green-800 py-3.5 text-sm font-semibold text-white disabled:opacity-50 active:scale-95 transition-transform";
