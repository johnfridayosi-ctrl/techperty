"use client";

import React, { useRef } from "react";
import Image from "next/image";
import {
  Award,
  CheckCircle2,
  Download,
  Printer,
  ShieldCheck,
  Share2,
  ExternalLink,
  Sparkles,
  QrCode,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LmsCertificate } from "@/lib/learning-constants";
import { toast } from "sonner";

interface CertificateViewerProps {
  certificate: LmsCertificate;
  onClose?: () => void;
}

export function CertificateViewer({ certificate, onClose }: CertificateViewerProps) {
  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    window.print();
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator
        .share({
          title: `${certificate.memberName} - ${certificate.courseName} Certificate`,
          text: `Verified Certificate of Completion awarded to ${certificate.memberName} for ${certificate.courseName} by Rox Technologies & Techperty Academy.`,
          url: certificate.verificationUrl,
        })
        .catch(() => {});
    } else {
      navigator.clipboard.writeText(certificate.verificationUrl);
      toast.success("Verification link copied to clipboard!");
    }
  };

  return (
    <div className="space-y-6">
      {/* Top action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs print:hidden">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-slate-900">Official Accredited Credential</span>
              <Badge className="bg-emerald-600 text-white text-xs px-2 py-0.5">Verified & Registered</Badge>
            </div>
            <div className="text-xs text-slate-500 font-mono mt-0.5">
              ID: {certificate.certificateId}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleShare}
            className="rounded-xl border-slate-200 hover:bg-slate-50 text-xs"
          >
            <Share2 className="mr-1.5 h-3.5 w-3.5" /> Share
          </Button>
          <Button
            onClick={handlePrint}
            size="sm"
            className="rounded-xl bg-[#071b42] hover:bg-[#0b2554] text-white text-xs shadow-sm"
          >
            <Printer className="mr-1.5 h-3.5 w-3.5" /> Print / Save PDF
          </Button>
          {onClose && (
            <Button variant="ghost" size="icon" onClick={onClose} className="rounded-xl">
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Printable Certificate Frame */}
      <div
        ref={printRef}
        className="relative mx-auto w-full max-w-4xl overflow-hidden rounded-3xl border-8 border-double border-amber-600/30 bg-gradient-to-br from-amber-50/20 via-white to-sky-50/20 p-8 sm:p-14 shadow-2xl print:border-none print:shadow-none print:p-8"
        style={{
          boxShadow: "0 25px 50px -12px rgba(7, 27, 66, 0.15)",
        }}
      >
        {/* Subtle decorative security guilloche background */}
        <div className="pointer-events-none absolute inset-0 opacity-[0.035] bg-[radial-gradient(#0091ff_1px,transparent_1px)] [background-size:16px_16px]" />
        
        {/* Corner Ornaments */}
        <div className="pointer-events-none absolute top-4 left-4 h-12 w-12 border-t-2 border-l-2 border-amber-500/50 rounded-tl-xl" />
        <div className="pointer-events-none absolute top-4 right-4 h-12 w-12 border-t-2 border-r-2 border-amber-500/50 rounded-tr-xl" />
        <div className="pointer-events-none absolute bottom-4 left-4 h-12 w-12 border-b-2 border-l-2 border-amber-500/50 rounded-bl-xl" />
        <div className="pointer-events-none absolute bottom-4 right-4 h-12 w-12 border-b-2 border-r-2 border-amber-500/50 rounded-br-xl" />

        {/* Certificate Header */}
        <div className="relative text-center space-y-4">
          {/* Official 3x3 Hexagon Matrix Logo Container */}
          <div className="flex justify-center">
            <div className="inline-flex items-center gap-3 rounded-2xl border border-slate-200/90 bg-white/95 px-5 py-2.5 shadow-sm">
              <div className="relative h-10 w-10 shrink-0">
                <Image
                  src="/rox-tech-logo.png"
                  alt="Rox Tech Logo"
                  fill
                  className="object-contain"
                  priority
                />
              </div>
              <div className="text-left">
                <div className="text-sm font-extrabold tracking-widest text-[#071b42]">
                  ROX TECH
                </div>
                <div className="text-xs font-bold tracking-wider text-sky-600 uppercase">
                  Academy of Advanced Technology
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-xs font-bold tracking-[0.25em] text-amber-700 uppercase">
              Official Credential of Completion
            </div>
            <h1 className="text-2xl sm:text-4xl font-serif font-bold text-slate-900 tracking-tight">
              Certificate of Academic Mastery
            </h1>
            <p className="text-xs text-slate-500 max-w-lg mx-auto">
              This credential certifies that the undersigned candidate has satisfied all curriculum requirements, technical assessments, and practical capstones.
            </p>
          </div>
        </div>

        {/* Recipient Details */}
        <div className="relative my-8 sm:my-10 text-center space-y-3">
          <div className="text-xs font-medium text-slate-400 uppercase tracking-widest">
            Proudly Conferred Upon
          </div>
          <div className="text-3xl sm:text-5xl font-serif font-black tracking-tight text-[#071b42] border-b-2 border-slate-300 pb-3 max-w-xl mx-auto">
            {certificate.memberName}
          </div>
          {certificate.gradeOrHonor && (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100/80 px-3 py-1 text-xs font-semibold text-amber-900 border border-amber-300">
              <Sparkles className="h-3.5 w-3.5 text-amber-600" />
              {certificate.gradeOrHonor}
            </div>
          )}
        </div>

        {/* Course Details */}
        <div className="relative my-6 text-center space-y-2 max-w-2xl mx-auto">
          <p className="text-xs sm:text-sm leading-relaxed text-slate-600">
            For successfully demonstrating professional competence and rigorous practical mastery in the certified curriculum:
          </p>
          <div className="text-xl sm:text-2xl font-bold text-slate-900 font-serif leading-snug">
            "{certificate.courseName}"
          </div>
          <div className="text-xs font-medium text-slate-500">
            Conferred on {certificate.completionDate} · Under Academic Supervision
          </div>
        </div>

        {/* Signatures & Seal Section */}
        <div className="relative mt-12 sm:mt-16 pt-8 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-6 items-end text-center">
          {/* Signatory 1 */}
          <div className="space-y-1">
            <div className="h-10 flex items-center justify-center font-serif italic text-lg text-slate-800">
              Osii Friday
            </div>
            <div className="h-px w-36 mx-auto bg-slate-300" />
            <div className="text-xs font-bold text-slate-900">{certificate.instructorName || "Engr. Osii Friday"}</div>
            <div className="text-xs text-slate-500 uppercase tracking-wider">Chief Systems Architect & Founder</div>
          </div>

          {/* Central Gold Seal & 3x3 Hexagon Hologram */}
          <div className="flex flex-col items-center justify-center order-first sm:order-none mb-4 sm:mb-0">
            <div className="relative flex h-28 w-28 items-center justify-center rounded-full border-4 border-amber-400 bg-gradient-to-tr from-amber-500 via-yellow-400 to-amber-600 text-slate-950 shadow-xl">
              <div className="absolute inset-1 rounded-full border border-dashed border-amber-200/80" />
              <div className="flex flex-col items-center text-center px-2">
                <Award className="h-7 w-7 text-slate-950" />
                <span className="text-xs font-black tracking-wider uppercase mt-0.5 leading-tight">OFFICIAL SEAL</span>
                <span className="text-xs font-bold text-slate-900 leading-tight">ROX TECH</span>
              </div>
            </div>
          </div>

          {/* Signatory 2 */}
          <div className="space-y-1">
            <div className="h-10 flex items-center justify-center font-serif italic text-lg text-slate-800">
              Academic Council
            </div>
            <div className="h-px w-36 mx-auto bg-slate-300" />
            <div className="text-xs font-bold text-slate-900">Dr. Evelyn Adebayo</div>
            <div className="text-xs text-slate-500 uppercase tracking-wider">Dean of Learning & Research</div>
          </div>
        </div>

        {/* Footer & Cryptographic Verification Bar */}
        <div className="relative mt-10 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>Issuing Body: {certificate.issuingOrganisation}</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-700">
              {certificate.certificateId}
            </span>
            <a
              href={certificate.verificationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sky-600 hover:text-sky-700 font-medium"
            >
              Verify Credential <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
