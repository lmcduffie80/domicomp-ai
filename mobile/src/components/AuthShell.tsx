import type { ReactNode } from "react";

/** Brand header, white card and footer shared by the sign-in and sign-up screens. */
export function AuthShell({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0d1f17] px-6 py-10">
      <div className="mb-10 text-center">
        <div className="mx-auto mb-4 grid size-16 place-items-center rounded-2xl bg-emerald-700 shadow-lg">
          <svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/>
            <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/>
            <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/>
            <path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>
          </svg>
        </div>
        <h1 className="text-3xl font-bold text-white">DomiComp AI</h1>
        <p className="mt-1 text-sm text-emerald-300">Powered by Agrovus</p>
      </div>

      <div className="w-full max-w-sm rounded-3xl bg-white p-7 shadow-xl">{children}</div>

      {footer}
      <p className="mt-6 text-xs text-emerald-700">Secured by Clerk</p>
    </div>
  );
}
