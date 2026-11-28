"use client";

import { useAuth } from "@/_core/hooks/useAuth";
import { PartnerPortal } from "@/components/PartnerPortal";
import ErrorBoundary from "@/components/ErrorBoundary";
import { ArrowLeft, ExternalLink } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useState, useEffect } from "react";

function PartnersContent() {
  const { user } = useAuth();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="min-h-screen bg-[#ede3f8] text-slate-900 pb-20">
      {/* Top Header */}
      <header className="sticky top-0 z-40 border-b border-purple-200/80 bg-white/85 backdrop-blur-md px-5 py-3.5 lg:px-8 shadow-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/workspace"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-900 hover:text-purple-700 transition"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Back to Member Workspace</span>
              <span className="sm:hidden">Workspace</span>
            </Link>
            <div className="h-4 w-px bg-slate-200 hidden sm:block" />
            
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white p-1 border border-slate-200 shadow-xs">
                {/* Official Rox Tech Logo */}
                <Image
                  src="/rox-tech-logo.png"
                  alt="Rox Tech"
                  width={28}
                  height={28}
                  className="object-contain"
                />
              </div>
              <div>
                <span className="font-extrabold text-sm tracking-tight text-slate-900 block leading-tight">ROX TECH</span>
                <span className="text-[10px] font-bold text-purple-700 uppercase tracking-widest block leading-none">
                  Partner Portal
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/workspace?tab=partners"
              className="hidden md:inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-purple-700 transition px-3 py-1.5 rounded-lg border border-slate-200 bg-white"
            >
              <span>Explore Partner Directory</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>

            {mounted && user && (
              <div className="text-right hidden sm:block pl-2 border-l border-slate-200">
                <span className="block text-xs font-bold text-slate-900">{user.name || "Partner Manager"}</span>
                <span className="block text-[10px] text-slate-500">{user.email}</span>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl p-5 lg:p-8">
        <PartnerPortal user={user} demoMode={false} />
      </main>
    </div>
  );
}

export default function PartnersPage() {
  return (
    <ErrorBoundary>
      <PartnersContent />
    </ErrorBoundary>
  );
}
