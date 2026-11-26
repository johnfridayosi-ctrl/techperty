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
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full drop-shadow-xs"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="roxShieldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#a855f7" />
            <stop offset="45%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#06b6d4" />
          </linearGradient>
          <linearGradient id="roxCoreGrad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#c7d2fe" />
          </linearGradient>
          <filter id="roxGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="0.8" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Outer Hex-Shield Precision Frame with chamfered geometry */}
        <path
          d="M16 2.5 L27 8.5 V18.5 L16 29.5 L5 18.5 V8.5 Z"
          fill="#140728"
          stroke="url(#roxShieldGrad)"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />

        {/* Inner Security Circuit Matrix */}
        <path
          d="M16 6 L24 10.5 V17 L16 25 L8 17 V10.5 Z"
          fill="rgba(99, 102, 241, 0.18)"
          stroke="rgba(167, 139, 250, 0.45)"
          strokeWidth="0.8"
          strokeDasharray="1.5 1.5"
        />

        {/* Futuristic Interlocking Stylized 'R' Monogram */}
        <path
          d="M11 11 H16.5 C18.5 11 19.5 12 19.5 13.5 C19.5 15 18.5 16 16.5 16 H13 M13 11 V21 M15.5 16 L19.5 21"
          stroke="url(#roxCoreGrad)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Cryptographic Verification Sparkle / Node */}
        <circle cx="21" cy="9" r="1.5" fill="#38bdf8" filter="url(#roxGlow)" />
        <circle cx="11" cy="21" r="1.2" fill="#a855f7" />
      </svg>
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
