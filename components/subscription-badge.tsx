import { Badge } from "@/components/ui/badge";
import type { SubscriptionStatus } from "@/lib/subscription-status";

const STATUS: Record<SubscriptionStatus, { label: string; className: string }> = {
  pro: { label: "Pro", className: "bg-blue-500/10 text-blue-700 border-blue-200" },
  team: { label: "Team", className: "bg-violet-500/10 text-violet-700 border-violet-200" },
  founder: { label: "Founder", className: "bg-emerald-500/10 text-emerald-700 border-emerald-200" },
  trial: { label: "Trial", className: "bg-amber-500/10 text-amber-700 border-amber-200" },
  past_due: { label: "Past due", className: "bg-red-500/10 text-red-700 border-red-200" },
  canceled: { label: "Canceled", className: "bg-slate-500/10 text-slate-600 border-slate-200" },
  expired: { label: "Trial expired", className: "bg-slate-500/10 text-slate-600 border-slate-200" },
};

export function SubscriptionBadge({ status }: { status: SubscriptionStatus }) {
  return (
    <Badge variant="outline" className={STATUS[status].className}>
      {STATUS[status].label}
    </Badge>
  );
}
