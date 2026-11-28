"use client";

import { useAuth } from "@/_core/hooks/useAuth";
import { PartnerPortal } from "@/components/PartnerPortal";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Building2, ShieldCheck } from "lucide-react";
import Link from "next/link";

export default function PartnerPage() {
  const { user, loading } = useAuth();

  return (
    <div className="min-h-screen bg-[#ede3f8] text-slate-900 pb-20">
      {/* Top Header */}
      <header className="sticky top-0 z-40 border-b border-purple-200/80 bg-white/80 backdrop-blur-md px-5 py-3.5 lg:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/workspace"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-900 hover:text-purple-700 transition"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Member Workspace</span>
            </Link>
            <div className="h-4 w-px bg-slate-200 hidden sm:block" />
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-700 text-white shadow-sm">
                <Building2 className="h-4 w-4 text-cyan-300" />
              </div>
              <span className="font-bold text-sm text-slate-900">Rox Tech Partner Terminal</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user && (
              <div className="text-right hidden sm:block">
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
