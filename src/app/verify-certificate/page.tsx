"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  ShieldCheck,
  Search,
  CheckCircle2,
  XCircle,
  Award,
  ArrowRight,
  ExternalLink,
  Printer,
  Calendar,
  Building2,
  User,
  GraduationCap,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CertificateViewer } from "@/components/learning/CertificateViewer";

function VerifyCertificateContent() {
  const searchParams = useSearchParams();
  const initialId = searchParams.get("id") || "";

  const [queryId, setQueryId] = useState(initialId);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [certData, setCertData] = useState<any | null>(null);
  const [showFullCertificate, setShowFullCertificate] = useState(false);

  useEffect(() => {
    if (initialId) {
      handleVerify(initialId);
    }
  }, [initialId]);

  const handleVerify = async (idToVerify: string) => {
    const trimmed = idToVerify.trim();
    if (!trimmed) return;

    setLoading(true);
    setSearched(true);
    setCertData(null);

    try {
      const res = await fetch(`/api/learning?action=verify-certificate&id=${encodeURIComponent(trimmed)}`);
      const data = await res.json();
      if (data && data.success && data.certificate) {
        setCertData(data.certificate);
      } else {
        setCertData(null);
      }
    } catch (err) {
      console.error("Verification query error:", err);
      setCertData(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 text-slate-100 py-12 px-4 sm:px-6 lg:px-8">
      {/* Brand Header */}
      <div className="max-w-4xl mx-auto flex items-center justify-between border-b border-white/10 pb-6 mb-10">
        <Link href="/" className="inline-flex items-center gap-3 group">
          {/* Official 3x3 Hexagon Matrix Logo with High-Contrast Container */}
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/95 p-1.5 shadow-md border border-slate-200/90 transition group-hover:scale-105">
            <div className="relative h-full w-full">
              <Image
                src="/rox-tech-logo.png"
                alt="Rox Tech Logo"
                fill
                className="object-contain"
                priority
              />
            </div>
          </div>
          <div>
            <div className="text-base font-extrabold tracking-wider text-white">
              ROX TECH
            </div>
            <div className="text-xs font-bold tracking-wider text-sky-400 uppercase">
              Credential Verification Desk
            </div>
          </div>
        </Link>

        <Link href="/workspace">
          <Button variant="outline" size="sm" className="rounded-xl border-white/20 text-xs text-white hover:bg-white/10">
            Member Workspace <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </Button>
        </Link>
      </div>

      <div className="max-w-3xl mx-auto space-y-8">
        {/* Title */}
        <div className="text-center space-y-3">
          <Badge className="bg-sky-500/20 text-sky-300 border-sky-400/30 px-3 py-1 text-xs">
            <ShieldCheck className="mr-1.5 h-3.5 w-3.5 text-sky-400" />
            Official Public Registry
          </Badge>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
            Verify Academy Credential
          </h1>
          <p className="text-sm sm:text-base text-slate-400 max-w-xl mx-auto">
            Validate the authentic issuance of Rox Technologies & Techperty Academy certifications, diplomas, and technical specializations.
          </p>
        </div>

        {/* Search Bar */}
        <Card className="border-white/10 bg-white/5 backdrop-blur-md shadow-2xl">
          <CardContent className="p-4 sm:p-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleVerify(queryId);
              }}
              className="flex flex-col sm:flex-row gap-3"
            >
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <Input
                  value={queryId}
                  onChange={(e) => setQueryId(e.target.value)}
                  placeholder="Enter Certificate ID (e.g. ROX-CERT-2026-AI01)"
                  className="pl-10 h-11 bg-white/10 border-white/20 text-white placeholder:text-slate-400 rounded-xl font-mono text-sm focus-visible:ring-sky-400"
                />
              </div>
              <Button
                type="submit"
                disabled={loading || !queryId.trim()}
                className="h-11 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white font-semibold px-6 shadow-md shadow-sky-500/20"
              >
                {loading ? "Verifying..." : "Verify Credential"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Results Box */}
        {searched && (
          <div>
            {certData ? (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
                <div className="rounded-3xl border border-emerald-500/40 bg-gradient-to-br from-emerald-950/40 via-slate-900 to-slate-900 p-6 sm:p-8 shadow-2xl">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-emerald-500/20 pb-6">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-400/30">
                        <CheckCircle2 className="h-6 w-6" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-lg font-bold text-white">Valid & Authentic Credential</span>
                          <Badge className="bg-emerald-500 text-slate-950 font-bold text-xs px-2 py-0.5">
                            VERIFIED REGISTRY
                          </Badge>
                        </div>
                        <div className="text-xs text-slate-400 font-mono mt-0.5">
                          Certificate ID: {certData.certificateId}
                        </div>
                      </div>
                    </div>

                    <Button
                      onClick={() => setShowFullCertificate(!showFullCertificate)}
                      className="rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                    >
                      {showFullCertificate ? "Hide Certificate" : "View Full Certificate"}
                    </Button>
                  </div>

                  <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    <div className="rounded-2xl border border-white/5 bg-white/5 p-4 space-y-1">
                      <div className="text-xs text-slate-400 flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 text-sky-400" /> Conferred Recipient
                      </div>
                      <div className="text-lg font-bold text-white">{certData.memberName}</div>
                    </div>

                    <div className="rounded-2xl border border-white/5 bg-white/5 p-4 space-y-1">
                      <div className="text-xs text-slate-400 flex items-center gap-1.5">
                        <GraduationCap className="h-3.5 w-3.5 text-amber-400" /> Certified Curriculum
                      </div>
                      <div className="text-base font-bold text-white">{certData.courseName}</div>
                    </div>

                    <div className="rounded-2xl border border-white/5 bg-white/5 p-4 space-y-1">
                      <div className="text-xs text-slate-400 flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-emerald-400" /> Completion Date
                      </div>
                      <div className="text-sm font-semibold text-slate-200">{certData.completionDate}</div>
                    </div>

                    <div className="rounded-2xl border border-white/5 bg-white/5 p-4 space-y-1">
                      <div className="text-xs text-slate-400 flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-blue-400" /> Issuing Authority
                      </div>
                      <div className="text-sm font-semibold text-slate-200">{certData.issuingOrganisation}</div>
                    </div>
                  </div>

                  {certData.gradeOrHonor && (
                    <div className="mt-4 flex items-center gap-2 rounded-xl bg-amber-500/10 border border-amber-500/20 px-4 py-2.5 text-xs text-amber-300">
                      <Sparkles className="h-4 w-4 text-amber-400 shrink-0" />
                      <span>{certData.gradeOrHonor}</span>
                    </div>
                  )}
                </div>

                {/* Optional Full Certificate Embed */}
                {showFullCertificate && (
                  <div className="rounded-3xl border border-white/10 bg-slate-900/90 p-4 sm:p-6 shadow-2xl">
                    <CertificateViewer certificate={certData} />
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-3xl border border-rose-500/30 bg-rose-950/20 p-8 text-center space-y-4">
                <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30">
                  <XCircle className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-white">Certificate Record Not Found</h3>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    We could not locate an active credential with the ID <code className="text-rose-300 font-mono">{queryId}</code> in our cryptographic registry. Please check the spelling or contact academic governance.
                  </p>
                </div>
                <Button
                  variant="outline"
                  onClick={() => setQueryId("")}
                  className="rounded-xl border-white/20 text-white hover:bg-white/10 text-xs"
                >
                  Try Another ID
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Security & Audit Guarantee */}
        <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-5 text-center text-xs text-slate-500 space-y-1">
          <div className="font-semibold text-slate-400">Rox Technologies Cryptographic Registry Standard</div>
          <div>All certificates are verified against immutable completion logs and curriculum capstones.</div>
        </div>
      </div>
    </div>
  );
}

export default function VerifyCertificatePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400">
          Loading verification portal...
        </div>
      }
    >
      <VerifyCertificateContent />
    </Suspense>
  );
}
