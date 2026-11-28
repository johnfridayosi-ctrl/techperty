"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";

export function RoxIdEmblem({
  className = "h-5 w-5",
  glowing = false,
}: {
  className?: string;
  glowing?: boolean;
}) {
  return (
    <div className={`relative flex items-center justify-center shrink-0 ${className}`}>
      {glowing && (
        <span className="absolute inset-0 rounded-full bg-gradient-to-r from-purple-500/40 via-cyan-400/40 to-violet-600/40 blur-xs animate-pulse" />
      )}
      <img
        src="/rox-tech-logo.png"
        alt="Rox Tech Emblem"
        className="h-full w-full object-contain relative z-10 drop-shadow-xs"
      />
    </div>
  );
}

interface RoxIdBadgeProps {
  membershipId: string;
  variant?: "compact" | "status" | "hero";
  className?: string;
  showCopy?: boolean;
}

export function RoxIdBadge({
  membershipId,
  variant = "compact",
  className = "",
  showCopy = true,
}: RoxIdBadgeProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(membershipId);
    setCopied(true);
    toast.success(`Copied Rox ID: ${membershipId}`);
    setTimeout(() => setCopied(false), 2000);
  };

  // 1. Status Variant for Membership & Billing current status card
  if (variant === "status") {
    return (
      <button
        type="button"
        onClick={handleCopy}
        title="Click to copy unique Rox Member ID"
        className={`group relative inline-flex items-center gap-2.5 rounded-xl border border-purple-300/80 bg-gradient-to-r from-[#17082e] via-[#240e49] to-[#341366] px-3.5 py-1.5 text-white shadow-xs transition-all duration-200 hover:scale-[1.02] hover:border-cyan-400 hover:shadow-md hover:shadow-purple-950/20 active:scale-[0.98] cursor-pointer ${className}`}
      >
        <div className="pointer-events-none absolute inset-0 rounded-xl bg-gradient-to-r from-cyan-500/10 via-purple-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
        <RoxIdEmblem className="h-4.5 w-4.5" glowing />
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300">
            ROX ID
          </span>
          <span className="h-3 w-px bg-white/20" />
          <span className="font-mono font-black tracking-widest text-white text-xs sm:text-sm">
            {membershipId}
          </span>
        </div>
        {showCopy && (
          <div className="ml-1 text-purple-300/70 group-hover:text-cyan-300 transition-colors">
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3 w-3 opacity-60 group-hover:opacity-100" />
            )}
          </div>
        )}
      </button>
    );
  }

  // 2. Compact Variant for Welcome Centre & Header Meta Strips
  return (
    <button
      type="button"
      onClick={handleCopy}
      title="Click to copy unique Rox Member ID"
      className={`group relative inline-flex items-center gap-2 rounded-xl border border-purple-300/80 bg-gradient-to-r from-[#16072b] via-[#200d3f] to-[#2d1257] px-3 py-1.5 text-white shadow-xs transition-all duration-200 hover:scale-[1.02] hover:border-cyan-400/80 hover:shadow-md hover:shadow-purple-950/25 active:scale-[0.98] cursor-pointer ${className}`}
    >
      <div className="pointer-events-none absolute inset-0 rounded-xl bg-gradient-to-r from-cyan-500/10 via-purple-500/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

      {/* Unique Custom Rox Emblem */}
      <RoxIdEmblem className="h-4 w-4" glowing />

      {/* Typography */}
      <div className="flex items-center gap-1.5">
        <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-cyan-300/90">
          ROX ID
        </span>
        <span className="h-2.5 w-px bg-white/25" />
        <span className="font-mono font-black tracking-wider text-white text-xs">
          {membershipId}
        </span>
      </div>

      {/* Interactive copy feedback */}
      {showCopy && (
        <div className="ml-0.5 text-purple-300/70 group-hover:text-cyan-300 transition-colors">
          {copied ? (
            <Check className="h-3 w-3 text-emerald-400" />
          ) : (
            <Copy className="h-3 w-3 opacity-50 group-hover:opacity-100" />
          )}
        </div>
      )}
    </button>
  );
}
