"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function PartnerRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/partners");
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#e2d1f4]">
      <div className="text-center">
        <p className="text-sm font-semibold text-slate-700">Redirecting to Rox Tech Partner Portal...</p>
        <a href="/partners" className="mt-2 inline-block text-xs text-purple-700 underline font-bold">
          Click here if not redirected automatically
        </a>
      </div>
    </div>
  );
}
