import { Download } from "lucide-react";

export function UpdateRequiredScreen({ storeUrl }: { storeUrl: string }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-[#0d1f17] px-6">
      <div className="w-full max-w-sm text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">DomiComp AI</p>
        <h1 className="mt-3 text-2xl font-bold text-white">Update required</h1>
        <p className="mt-3 text-sm leading-relaxed text-emerald-100/80">
          A new version of DomiComp AI is available with important fixes. Please update to keep using the app.
          Your deals, photos, and team are safe.
        </p>
        <a
          href={storeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3.5 text-sm font-semibold text-[#0d1f17] active:scale-95 transition-transform"
        >
          <Download className="size-4" /> Update on the App Store
        </a>
      </div>
    </div>
  );
}
