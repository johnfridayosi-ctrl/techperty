import { Badge } from "@/components/ui/badge";
import { Check, Crown, ShieldCheck, Sparkles, User } from "lucide-react";

export type TierType = "free" | "standard" | "pro" | "core" | "lifetime" | string;

export function getTierDetails(tier?: string | null) {
  const normalized = (tier || "free").toLowerCase();

  if (normalized === "lifetime") {
    return {
      label: "Lifetime",
      name: "Lifetime Member",
      badgeClass:
        "border border-amber-300/60 bg-gradient-to-r from-purple-700 via-violet-700 to-amber-500 text-white font-bold tracking-wide shadow-lg shadow-purple-700/30 px-2.5 py-0.5",
      pillClass: "bg-gradient-to-r from-purple-700 to-amber-500 text-white font-semibold border border-amber-300/40",
      cardBorder: "border-purple-600 ring-2 ring-amber-400/40 shadow-2xl",
      cardHeader: "bg-gradient-to-r from-[#1e0b3b] via-purple-900 to-amber-900 text-white border-b border-amber-300/30",
      bannerBg: "border-purple-500/40 bg-gradient-to-r from-[#1e0b3b] via-[#2b1055] to-[#17092e] text-white shadow-xl",
      textColor: "text-purple-700 dark:text-amber-300",
      accentBg: "bg-purple-950",
      buttonClass: "bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-500 hover:to-yellow-600 text-slate-950 font-extrabold shadow-xl",
      Icon: Sparkles,
      colorName: "royal gold",
    };
  }

  if (normalized === "standard") {
    return {
      label: "Standard",
      name: "Standard Member",
      badgeClass:
        "border-0 bg-emerald-500 hover:bg-emerald-600 text-white font-bold tracking-wide shadow-md shadow-emerald-500/25 px-2.5 py-0.5",
      pillClass: "bg-emerald-500 text-white font-semibold",
      cardBorder: "border-emerald-500 ring-2 ring-emerald-500/20",
      cardHeader: "bg-gradient-to-r from-emerald-500 to-green-600 text-white",
      bannerBg: "border-emerald-300 bg-gradient-to-r from-emerald-50 via-white to-emerald-50/40",
      textColor: "text-emerald-700",
      accentBg: "bg-emerald-50",
      buttonClass: "bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-md shadow-emerald-600/30",
      Icon: ShieldCheck,
      colorName: "bright green",
    };
  }

  if (normalized === "pro" || normalized === "core") {
    return {
      label: "Pro",
      name: "Pro Member",
      badgeClass:
        "border border-amber-400/40 bg-slate-950 hover:bg-black text-amber-300 font-bold tracking-wide shadow-lg shadow-black/40 ring-1 ring-amber-400/20 px-2.5 py-0.5",
      pillClass: "bg-slate-950 text-amber-300 font-semibold border border-amber-400/30",
      cardBorder: "border-slate-900 ring-2 ring-slate-900/30 shadow-xl",
      cardHeader: "bg-gradient-to-r from-slate-950 via-slate-900 to-black text-white border-b border-amber-400/20",
      bannerBg: "border-slate-800 bg-gradient-to-r from-slate-950 via-slate-900 to-black text-white shadow-xl",
      textColor: "text-slate-950 dark:text-amber-300",
      accentBg: "bg-slate-950",
      buttonClass: "bg-slate-950 hover:bg-black text-amber-300 border border-amber-400/30 font-semibold shadow-xl",
      Icon: Crown,
      colorName: "regal black",
    };
  }

  // Free Tier
  return {
    label: "Free",
    name: "Free Member",
    badgeClass: "border border-slate-200 bg-slate-100 text-slate-700 font-medium px-2.5 py-0.5",
    pillClass: "bg-slate-100 text-slate-700",
    cardBorder: "border-slate-200/80",
    cardHeader: "bg-slate-50 text-slate-900",
    bannerBg: "border-slate-200 bg-white",
    textColor: "text-slate-600",
    accentBg: "bg-slate-50",
    buttonClass: "bg-slate-100 text-slate-600 hover:bg-slate-200",
    Icon: User,
    colorName: "neutral slate",
  };
}

export function MembershipTierBadge({
  tier,
  className = "",
  showIcon = true,
}: {
  tier?: string | null;
  className?: string;
  showIcon?: boolean;
}) {
  const details = getTierDetails(tier);
  const IconComponent = details.Icon;

  return (
    <Badge className={`${details.badgeClass} ${className} inline-flex items-center gap-1.5 transition-all`}>
      {showIcon && <IconComponent className="h-3.5 w-3.5 shrink-0" />}
      <span>{details.label}</span>
    </Badge>
  );
}
