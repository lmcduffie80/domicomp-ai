import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandMark } from "@/components/brand";

export function AdminHeader({ backHref = "/app", backLabel = "Back to app" }: { backHref?: string; backLabel?: string }) {
  return (
    <header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
        <BrandMark />
        <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">Admin</span>
        <Link href={backHref} className="ml-auto flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> {backLabel}
        </Link>
      </div>
    </header>
  );
}

export function SectionTitle({ children, link }: { children: React.ReactNode; link?: { href: string; label: string } }) {
  const title = <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">{children}</h2>;
  return (
    <div className="mb-3 flex items-baseline justify-between gap-4">
      {title}
      {link && (
        <Link href={link.href} className="text-sm font-medium text-primary hover:underline">
          {link.label}
        </Link>
      )}
    </div>
  );
}
