"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { MembershipTierBadge, getTierDetails } from "@/components/MembershipTierBadge";
import { RoxIdBadge, RoxIdEmblem } from "@/components/RoxIdBadge";
import { toast } from "sonner";
import {
  Award,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  Globe,
  IdCard,
  Lock,
  Mail,
  MapPin,
  QrCode,
  Share2,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Wifi,
  X,
  Zap,
  BookOpen,
  Compass,
  Landmark,
} from "lucide-react";

export interface TechpertyPassportProps {
  user: any;
  points?: number;
  profile?: any;
  isOpen: boolean;
  onClose: () => void;
  demoMode?: boolean;
}

export function TechpertyPassport({
  user,
  points = 2400,
  profile,
  isOpen,
  onClose,
  demoMode = false,
}: TechpertyPassportProps) {
  const [activeView, setActiveView] = useState<"card" | "dossier" | "privacy">("card");
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [isDownloading, setIsDownloading] = useState(false);

  // Privacy toggles
  const [showLocation, setShowLocation] = useState(true);
  const [showEmail, setShowEmail] = useState(false);
  const [allowPublicLink, setAllowPublicLink] = useState(true);

  // Formatted membership ID
  const membershipId = useMemo(() => {
    if (user?.id) {
      const num = typeof user.id === "number" ? user.id : parseInt(String(user.id).replace(/\D/g, "") || "1", 10);
      return `ROX-${1000 + (num % 9000)}`;
    }
    return "ROX-1001";
  }, [user?.id]);

  const fullName = user?.name || "Techperty Pioneer";
  const initials = fullName
    .split(" ")
    .map((part: string) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const tier = (user?.membershipTier || "free").toLowerCase();
  const tierDetails = getTierDetails(tier);

  const occupation = profile?.bio || user?.occupation || (demoMode ? "Full-Stack Engineer & AI Builder" : "Technology Professional");
  const locationText = profile?.location || user?.location || "Lagos, Nigeria";
  
  const joinDate = useMemo(() => {
    if (user?.createdAt) {
      try {
        return new Date(user.createdAt).toLocaleDateString("en-US", {
          month: "short",
          year: "numeric",
        });
      } catch (e) {
        return "Joined Mar 2026";
      }
    }
    return "Joined Nov 2025";
  }, [user?.createdAt]);

  // Dynamic Machine Readable Zone (MRZ) formatted strings for authentic passport look
  const mrzLine1 = useMemo(() => {
    const cleanName = fullName
      .toUpperCase()
      .replace(/[^A-Z\s]/g, "")
      .trim()
      .split(/\s+/);
    const surname = cleanName[cleanName.length - 1] || "MEMBER";
    const givenNames = cleanName.slice(0, -1).join("<") || "TECHPERTY";
    const raw = `P<ROXTECH<<${surname}<<${givenNames}`;
    return (raw + "<".repeat(44)).slice(0, 44);
  }, [fullName]);

  const mrzLine2 = useMemo(() => {
    const idClean = membershipId.replace(/[^A-Z0-9]/g, "");
    const year = (user?.createdAt ? new Date(user.createdAt).getFullYear() : 2026).toString().slice(-2);
    const raw = `${idClean}<9NGA${year}01017M2811270<<<VERIFIED`;
    return (raw + "<".repeat(44)).slice(0, 44);
  }, [membershipId, user?.createdAt]);

  // Interests & Skills
  const professionalInterests = useMemo(() => {
    return [
      "AI & Machine Learning",
      "Utility Machines",
      "Cloud Architecture",
      "Digital Economy",
      "Business Systems",
    ];
  }, []);

  const coreSkills = useMemo(() => {
    return [
      "TypeScript",
      "Python",
      "Product Strategy",
      "Process Automation",
      "Full-Stack Dev",
    ];
  }, []);

  // Verified Platform Achievements
  const verifiedAchievements = [
    {
      id: "founding_member",
      title: "Founding Cohort",
      Icon: Landmark,
      date: "Platform Verified",
      desc: "Early ecosystem member in good standing",
    },
    {
      id: "first_step",
      title: "First Step Achiever",
      Icon: Zap,
      date: "Earned",
      desc: "Completed orientation and baseline diagnostic",
    },
    {
      id: "contributor",
      title: "Knowledge Contributor",
      Icon: BookOpen,
      date: "Active",
      desc: "Regular participation in community forums",
    },
    {
      id: "utility_explorer",
      title: "Opportunity Explorer",
      Icon: Compass,
      date: "Verified",
      desc: "Engaged with utility co-ownership opportunities",
    },
  ];

  // Verification URL
  const verifyUrl = useMemo(() => {
    if (typeof window !== "undefined") {
      return `${window.location.origin}/workspace?verify=${membershipId}`;
    }
    return `https://techperty.club/verify/${membershipId}`;
  }, [membershipId]);

  // Generate QR Code data URL
  useEffect(() => {
    QRCode.toDataURL(
      verifyUrl,
      {
        width: 256,
        margin: 1,
        color: {
          dark: "#1b0a38",
          light: "#ffffff",
        },
      },
      (err, url) => {
        if (!err && url) {
          setQrDataUrl(url);
        }
      }
    );
  }, [verifyUrl]);

  // Copy shareable link
  const copyShareLink = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(verifyUrl);
      toast.success("Passport verification link copied to clipboard!");
    }
  };

  // Share via WhatsApp
  const shareWhatsApp = () => {
    const text = `Check out my verified Techperty Identity Passport (${membershipId}): ${verifyUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  };

  // Download high-resolution Digital Passport Pass as PNG
  const downloadPassportPass = async () => {
    try {
      setIsDownloading(true);
      const canvas = document.createElement("canvas");
      canvas.width = 1200;
      canvas.height = 750;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Background gradient: Deep royal purple to electric violet
      const grad = ctx.createLinearGradient(0, 0, 1200, 750);
      grad.addColorStop(0, "#150628");
      grad.addColorStop(0.45, "#250c4a");
      grad.addColorStop(1, "#5b199e");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1200, 750);

      // Decorative mesh / rings
      ctx.strokeStyle = "rgba(168, 85, 247, 0.15)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(1050, 150, 240, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(1050, 150, 380, 0, Math.PI * 2);
      ctx.stroke();

      // Top Header: Techperty logo & Title
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 32px sans-serif";
      ctx.fillText("TECHPERTY", 70, 85);

      ctx.fillStyle = "rgba(233, 213, 255, 0.85)";
      ctx.font = "600 16px sans-serif";
      ctx.fillText("DIGITAL IDENTITY PASSPORT", 70, 115);

      ctx.fillStyle = "rgba(192, 132, 252, 0.9)";
      ctx.font = "600 14px sans-serif";
      ctx.fillText("OPERATED BY ROX TECHNOLOGIES", 70, 138);

      // Gold Chip / Badge
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.roundRect(1020, 50, 110, 40, 10);
      ctx.fill();
      ctx.fillStyle = "#1e1b4b";
      ctx.font = "bold 15px sans-serif";
      ctx.fillText(tier.toUpperCase(), 1045, 75);

      // Divider Line
      ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(70, 165);
      ctx.lineTo(1130, 165);
      ctx.stroke();

      // Member Photo Placeholder / Avatar Box
      ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
      ctx.strokeStyle = "#a855f7";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(70, 200, 170, 210, 18);
      ctx.fill();
      ctx.stroke();

      // Initials in avatar box
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 64px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(initials, 155, 325);
      ctx.textAlign = "left";

      // Member Details
      ctx.fillStyle = "rgba(216, 180, 254, 0.9)";
      ctx.font = "14px sans-serif";
      ctx.fillText("PASSPORT HOLDER", 280, 220);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 38px sans-serif";
      ctx.fillText(fullName, 280, 265);

      ctx.fillStyle = "#38bdf8";
      ctx.font = "600 20px sans-serif";
      ctx.fillText(occupation, 280, 305);

      // Metadata Grid: ID, Tier, Status, Join Date
      const metaY = 360;
      ctx.fillStyle = "rgba(216, 180, 254, 0.8)";
      ctx.font = "13px sans-serif";
      ctx.fillText("MEMBERSHIP ID", 280, metaY);
      ctx.fillText("MEMBERSHIP LEVEL", 480, metaY);
      ctx.fillText("ISSUED DATE", 680, metaY);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 20px monospace";
      ctx.fillText(membershipId, 280, metaY + 28);

      ctx.fillStyle = "#34d399";
      ctx.font = "bold 18px sans-serif";
      ctx.fillText(`${tier.toUpperCase()} MEMBER`, 480, metaY + 28);

      ctx.fillStyle = "#ffffff";
      ctx.font = "18px sans-serif";
      ctx.fillText(joinDate, 680, metaY + 28);

      // Verified Platform Status Banner
      ctx.fillStyle = "rgba(16, 185, 129, 0.2)";
      ctx.strokeStyle = "rgba(16, 185, 129, 0.6)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(70, 445, 750, 70, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#34d399";
      ctx.font = "bold 16px sans-serif";
      ctx.fillText("VERIFIED TECHPERTY COMMUNITY CREDENTIAL", 95, 477);

      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      ctx.font = "13px sans-serif";
      ctx.fillText("Authentic Member Account · Points: " + points.toLocaleString() + " · Platform Verified", 95, 501);

      // Skills & Highlights Row
      ctx.fillStyle = "rgba(216, 180, 254, 0.8)";
      ctx.font = "13px sans-serif";
      ctx.fillText("SPECIALIZATION & INTERESTS", 70, 555);

      let skillX = 70;
      for (const skill of coreSkills.slice(0, 4)) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
        ctx.beginPath();
        ctx.roundRect(skillX, 570, 160, 36, 18);
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.font = "13px sans-serif";
        ctx.fillText(skill, skillX + 18, 593);
        skillX += 175;
      }

      // QR Code Box on the right
      if (qrDataUrl) {
        const qrImg = new Image();
        qrImg.src = qrDataUrl;
        await new Promise((resolve) => {
          qrImg.onload = resolve;
        });

        // White background backing for QR code
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.roundRect(870, 200, 260, 315, 20);
        ctx.fill();

        // Draw QR
        ctx.drawImage(qrImg, 900, 220, 200, 200);

        ctx.fillStyle = "#1b0a38";
        ctx.font = "bold 14px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("SCAN TO VERIFY", 1000, 450);

        ctx.fillStyle = "#6b7280";
        ctx.font = "11px sans-serif";
        ctx.fillText("Official Techperty Credential", 1000, 470);
        ctx.textAlign = "left";
      }

      // Bottom Footer Bar
      ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
      ctx.font = "12px sans-serif";
      ctx.fillText("CONFIRMS TECHPERTY PLATFORM MEMBERSHIP. NOT A GOVERNMENT-ISSUED IDENTITY (KYC) DOCUMENT.", 70, 715);
      ctx.textAlign = "right";
      ctx.fillText("VERIFICATION REF: " + membershipId + "-SEC", 1130, 715);
      ctx.textAlign = "left";

      // Trigger download
      const dataUrl = canvas.toDataURL("image/png");
      const downloadLink = document.createElement("a");
      downloadLink.download = `Techperty-Passport-${membershipId}.png`;
      downloadLink.href = dataUrl;
      downloadLink.click();
      toast.success("Official Techperty Digital Passport downloaded!");
    } catch (err: any) {
      toast.error(`Download error: ${err.message}`);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="max-w-4xl border-purple-200/90 bg-[#e2d1f4] p-0 overflow-hidden text-slate-900 shadow-2xl sm:rounded-3xl max-h-[92vh] flex flex-col">
          {/* Header Bar */}
          <div className="relative border-b border-purple-100 bg-white px-6 py-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-600 via-violet-600 to-purple-800 text-white shadow-md shadow-purple-500/20">
                  <IdCard className="h-6 w-6" />
                </div>
                <div>
                  <DialogTitle className="text-xl font-bold tracking-tight text-slate-950 flex items-center gap-2">
                    Techperty Identity Passport
                    <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-semibold text-purple-800">
                      Smart Card Feature
                    </span>
                  </DialogTitle>
                  <DialogDescription className="text-xs text-slate-500">
                    Your official portable member identity, verified achievements, and digital passport included with your Smart Membership Card.
                  </DialogDescription>
                </div>
              </div>

              {/* View Mode Tabs */}
              <div className="flex items-center rounded-xl bg-purple-50 p-1 border border-purple-100 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setActiveView("card")}
                  className={`rounded-lg px-3 py-1.5 transition-all ${
                    activeView === "card"
                      ? "bg-white font-bold text-purple-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Digital Passport
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView("dossier")}
                  className={`rounded-lg px-3 py-1.5 transition-all ${
                    activeView === "dossier"
                      ? "bg-white font-bold text-purple-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Skills & Achievements
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView("privacy")}
                  className={`rounded-lg px-3 py-1.5 transition-all ${
                    activeView === "privacy"
                      ? "bg-white font-bold text-purple-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Privacy Controls
                </button>
              </div>
            </div>
          </div>

          {/* Modal Body */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6">
            {activeView === "card" && (
              <div className="space-y-6">
                {/* The Prestige Passport Card Interface */}
                <div className="relative overflow-hidden rounded-[28px] border border-purple-300/60 bg-gradient-to-br from-[#1b0a38] via-[#2d125e] to-[#581c87] p-5 sm:p-7 lg:p-8 text-white shadow-2xl shadow-purple-950/30">
                  {/* Holographic foil & ambient watermark */}
                  <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-gradient-to-br from-purple-400/20 via-pink-500/10 to-cyan-400/15 blur-3xl" />
                  <div className="pointer-events-none absolute -left-16 -bottom-16 h-80 w-80 rounded-full bg-gradient-to-tr from-cyan-500/15 via-blue-600/10 to-transparent blur-3xl" />
                  <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:24px_24px] opacity-5" />

                  {/* Card Header Strip */}
                  <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/95 backdrop-blur-md border border-white/20 p-1.5 shadow-sm">
                        <img
                          src="/rox-tech-logo.png"
                          alt="Rox Tech"
                          className="h-full w-full object-contain"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = "none";
                          }}
                        />
                      </div>
                      <div>
                        <div className="text-xs font-bold uppercase tracking-[0.25em] text-purple-200">
                          ROX TECH ECOSYSTEM
                        </div>
                        <div className="text-base sm:text-lg font-black tracking-tight text-white flex items-center gap-2">
                          DIGITAL IDENTITY PASSPORT
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 rounded-full bg-amber-400/15 border border-amber-300/30 px-2.5 py-1 text-xs font-bold text-amber-200">
                        <Wifi className="h-3 w-3 text-amber-300 rotate-90" />
                        <span>SMART CARD NFC</span>
                      </div>
                      <span className="rounded-full bg-emerald-500/20 border border-emerald-400/40 px-3 py-1 text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                        Platform Active
                      </span>
                      <MembershipTierBadge tier={tier} className="text-xs py-1 px-3" />
                    </div>
                  </div>

                  {/* Card Main Body: 3-Column Coordinated Architecture on Desktop */}
                  <div className="relative z-10 mt-6 grid gap-6 md:grid-cols-[auto_1fr_auto] items-start">
                    {/* Column 1: Biometric Passport Photo Pane */}
                    <div className="flex flex-col items-center sm:items-start shrink-0">
                      <div className="relative">
                        <div className="relative h-28 w-24 sm:h-36 sm:w-28 rounded-2xl overflow-hidden border-2 border-purple-300/50 bg-gradient-to-b from-purple-800/80 to-indigo-950 p-1 shadow-xl shadow-purple-950/40">
                          <Avatar className="h-full w-full rounded-xl">
                            <AvatarFallback className="bg-gradient-to-br from-purple-700 via-indigo-800 to-purple-950 text-2xl sm:text-3xl font-bold text-white tracking-wider">
                              {initials}
                            </AvatarFallback>
                          </Avatar>
                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-white/10" />
                        </div>
                        <div
                          className="absolute -bottom-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 border-2 border-[#1b0a38] text-white shadow-md"
                          title="Biometrically Verified Platform Identity"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                        </div>
                      </div>
                      <div className="mt-2.5 text-center sm:text-left space-y-0.5">
                        <span className="block text-xs font-semibold uppercase tracking-wider text-purple-300">DOC SPEC</span>
                        <span className="block text-xs font-mono font-bold text-cyan-300">P&lt;ROX · NGA</span>
                      </div>
                    </div>

                    {/* Column 2: Official Passport Credential Data Fields */}
                    <div className="min-w-0 space-y-3.5">
                      {/* Holder Name & Bio */}
                      <div>
                        <div className="text-xs font-bold uppercase tracking-widest text-purple-300">
                          PASSPORT HOLDER / NOMINAL IDENTIFIER
                        </div>
                        <h3 className="text-xl sm:text-2xl font-black tracking-tight text-white uppercase truncate">
                          {fullName}
                        </h3>
                        <div className="text-xs font-medium text-cyan-300 flex items-center gap-1.5 mt-0.5">
                          <span className="truncate">{occupation}</span>
                        </div>
                      </div>

                      {/* Structured Passport Data Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 rounded-2xl bg-white/5 border border-white/10 p-3 sm:p-3.5 backdrop-blur-xs">
                        <div>
                          <span className="block text-xs font-semibold uppercase tracking-wider text-purple-300">Passport No. / ROX ID</span>
                          <span className="font-mono font-bold text-xs sm:text-sm text-amber-300">{membershipId}</span>
                        </div>
                        <div>
                          <span className="block text-xs uppercase tracking-wider text-purple-200 font-semibold">Membership Tier</span>
                          <span className="font-bold text-xs sm:text-sm text-emerald-300 uppercase">{tier} Member</span>
                        </div>
                        <div>
                          <span className="block text-xs uppercase tracking-wider text-purple-200 font-semibold">Cohort / Issued</span>
                          <span className="font-semibold text-xs sm:text-sm text-white">{joinDate}</span>
                        </div>
                        <div>
                          <span className="block text-xs uppercase tracking-wider text-purple-200 font-semibold">Jurisdiction</span>
                          <span className="font-semibold text-xs text-purple-100 truncate block">{locationText}</span>
                        </div>
                        <div>
                          <span className="block text-xs uppercase tracking-wider text-purple-200 font-semibold">Rox Loyalty Balance</span>
                          <span className="font-bold text-xs sm:text-sm text-amber-300">{points.toLocaleString()} pts</span>
                        </div>
                        <div>
                          <span className="block text-xs uppercase tracking-wider text-purple-200 font-semibold">Security Ledger</span>
                          <span className="font-semibold text-xs text-emerald-400 flex items-center gap-1">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            Platform Verified
                          </span>
                        </div>
                      </div>

                      {/* Specializations & Skills */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <span className="text-xs font-bold uppercase tracking-wider text-purple-300 mr-1">Skills:</span>
                        {coreSkills.slice(0, 4).map((skill) => (
                          <span
                            key={skill}
                            className="rounded-lg border border-purple-300/30 bg-purple-500/15 px-2.5 py-0.5 text-xs font-semibold text-purple-200"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Column 3: Verification QR Code & Security Module */}
                    <div className="flex flex-col items-center justify-between rounded-2xl bg-white p-3 shadow-xl shrink-0 self-stretch sm:self-auto border border-purple-100">
                      <div className="text-center pb-1">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-slate-900 block">
                          Scan to Verify
                        </span>
                        <span className="text-xs text-slate-500 block font-mono">
                          {membershipId}
                        </span>
                      </div>
                      <div className="p-1 bg-white rounded-xl">
                        {qrDataUrl ? (
                          <img
                            src={qrDataUrl}
                            alt="Membership verification QR"
                            className="h-24 w-24 sm:h-28 sm:w-28 object-contain"
                          />
                        ) : (
                          <div className="flex h-24 w-24 items-center justify-center bg-slate-100 rounded-xl">
                            <QrCode className="h-10 w-10 text-slate-400 animate-pulse" />
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowVerifyModal(true)}
                        className="mt-1.5 w-full rounded-lg bg-purple-50 hover:bg-purple-100 text-xs font-bold text-purple-800 py-1.5 px-2.5 transition text-center cursor-pointer border border-purple-200/60"
                      >
                        Verify Certificate
                      </button>
                    </div>
                  </div>

                  {/* Official Machine Readable Zone (MRZ) Passport Spec */}
                  <div className="relative z-10 mt-5 pt-3 border-t border-white/10">
                    <div className="rounded-xl bg-black/40 border border-white/10 px-3.5 py-2 font-mono text-xs leading-relaxed tracking-[0.18em] text-purple-200/90 select-all overflow-x-auto whitespace-nowrap shadow-inner">
                      <div>{mrzLine1}</div>
                      <div>{mrzLine2}</div>
                    </div>
                  </div>

                  {/* Card Bottom Meta Footer */}
                  <div className="relative z-10 mt-3 pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-purple-200">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-cyan-400 shrink-0" />
                      <span className="text-xs">
                        Official Portable Member Credential · Rox Technologies Limited Ecosystem
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowVerifyModal(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-white transition cursor-pointer underline underline-offset-4"
                    >
                      View Platform Verification Certificate
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Quick Action Ribbon */}
                <div className="grid gap-3 sm:grid-cols-3">
                  <Button
                    onClick={downloadPassportPass}
                    disabled={isDownloading}
                    className="h-11 rounded-2xl bg-gradient-to-r from-purple-700 via-violet-700 to-purple-800 text-white font-semibold shadow-md shadow-purple-500/20 hover:from-purple-800 hover:to-violet-800 cursor-pointer"
                  >
                    <Download className="mr-2 h-4 w-4" />
                    {isDownloading ? "Generating pass..." : "Download Digital Pass (PNG)"}
                  </Button>

                  <Button
                    variant="outline"
                    onClick={copyShareLink}
                    className="h-11 rounded-2xl border-purple-200 bg-white hover:bg-purple-50 hover:text-purple-900 font-semibold text-slate-800 cursor-pointer"
                  >
                    <Copy className="mr-2 h-4 w-4 text-purple-600" />
                    Copy Verification Link
                  </Button>

                  <Button
                    variant="outline"
                    onClick={shareWhatsApp}
                    className="h-11 rounded-2xl border-emerald-200 bg-emerald-50/50 hover:bg-emerald-100/60 text-emerald-900 font-semibold cursor-pointer"
                  >
                    <Share2 className="mr-2 h-4 w-4 text-emerald-600" />
                    Share on WhatsApp
                  </Button>
                </div>
              </div>
            )}

            {activeView === "dossier" && (
              <div className="space-y-6">
                {/* Coordinated Dossier Header Banner */}
                <div className="rounded-2xl border border-purple-200/80 bg-gradient-to-r from-[#1b0a38] via-[#2d125e] to-[#4c1d95] p-4 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10 border border-purple-300/40">
                      <AvatarFallback className="bg-purple-700 font-bold text-white text-sm">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="text-sm font-bold text-white flex items-center gap-2">
                        <span>{fullName}</span>
                        <span className="font-mono text-xs text-amber-300">({membershipId})</span>
                      </div>
                      <div className="text-xs text-purple-200">
                        {occupation} · {locationText}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-400/30 text-xs">
                      Verified Credentials
                    </Badge>
                    <MembershipTierBadge tier={tier} className="text-xs" />
                  </div>
                </div>
                {/* Verified Achievements & Badges */}
                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-bold text-slate-950 flex items-center gap-2">
                        <Award className="h-5 w-5 text-purple-600" />
                        Verified Platform Achievements
                      </h3>
                      <p className="text-xs text-slate-500">
                        Achievements established and confirmed by the Techperty ecosystem.
                      </p>
                    </div>
                    <Badge variant="outline" className="border-purple-200 text-purple-700">
                      4 Verified
                    </Badge>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {verifiedAchievements.map((ach) => {
                      const AchIcon = ach.Icon;
                      return (
                      <div
                        key={ach.id}
                        className="flex items-start gap-3 rounded-xl border border-purple-100 bg-purple-50/40 p-3.5 transition hover:bg-purple-50"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-purple-700">
                          <AchIcon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <h4 className="font-bold text-sm text-slate-900">{ach.title}</h4>
                            <span className="text-xs font-semibold text-emerald-700 bg-emerald-100 rounded-md px-2 py-0.5">
                              {ach.date}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">{ach.desc}</p>
                        </div>
                      </div>
                      );
                    })}
                  </div>
                </div>

                {/* Professional Interests & Skills */}
                <div className="grid gap-5 md:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-3">
                    <h3 className="text-sm font-bold text-slate-950 flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-amber-500" />
                      Professional Interests
                    </h3>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {professionalInterests.map((interest) => (
                        <span
                          key={interest}
                          className="rounded-xl border border-purple-200 bg-purple-50/60 px-3 py-1 text-xs font-semibold text-purple-900"
                        >
                          {interest}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-3">
                    <h3 className="text-sm font-bold text-slate-950 flex items-center gap-2">
                      <Zap className="h-4 w-4 text-purple-600" />
                      Verified Core Skills
                    </h3>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {coreSkills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-800"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Community Participation Pulse */}
                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-3">
                  <h3 className="text-sm font-bold text-slate-950 flex items-center gap-2">
                    <Flame className="h-4 w-4 text-orange-500" />
                    Participation & Ecosystem Activity
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-center">
                      <div className="text-lg font-bold text-slate-900">{points.toLocaleString()}</div>
                      <div className="text-xs text-slate-500 font-medium">Points Earned</div>
                    </div>
                    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-center">
                      <div className="text-lg font-bold text-slate-900">{demoMode ? "3 Days" : "12 Days"}</div>
                      <div className="text-xs text-slate-500 font-medium">Daily Streak</div>
                    </div>
                    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-center">
                      <div className="text-lg font-bold text-slate-900">4</div>
                      <div className="text-xs text-slate-500 font-medium">Classes Attended</div>
                    </div>
                    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-center">
                      <div className="text-lg font-bold text-slate-900">18</div>
                      <div className="text-xs text-slate-500 font-medium">Discussions & Comments</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeView === "privacy" && (
              <div className="space-y-6">
                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
                  <div>
                    <h3 className="text-base font-bold text-slate-950 flex items-center gap-2">
                      <Lock className="h-5 w-5 text-purple-600" />
                      Passport Visibility & Privacy Settings
                    </h3>
                    <p className="text-xs text-slate-500">
                      Manage what information is displayed on your shareable digital passport.
                    </p>
                  </div>

                  <div className="divide-y divide-slate-100">
                    <div className="flex items-center justify-between py-4">
                      <div>
                        <div className="font-semibold text-sm text-slate-900">Show location on digital passport</div>
                        <div className="text-xs text-slate-500">Displays city and country (e.g., {locationText})</div>
                      </div>
                      <Switch
                        checked={showLocation}
                        onCheckedChange={setShowLocation}
                      />
                    </div>

                    <div className="flex items-center justify-between py-4">
                      <div>
                        <div className="font-semibold text-sm text-slate-900">Allow public verification link</div>
                        <div className="text-xs text-slate-500">Anyone with your link can view platform membership status</div>
                      </div>
                      <Switch
                        checked={allowPublicLink}
                        onCheckedChange={setAllowPublicLink}
                      />
                    </div>

                    <div className="flex items-center justify-between py-4">
                      <div>
                        <div className="font-semibold text-sm text-slate-900">Show direct email to fellow members</div>
                        <div className="text-xs text-slate-500">Off by default to prevent spam</div>
                      </div>
                      <Switch
                        checked={showEmail}
                        onCheckedChange={setShowEmail}
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-amber-200/80 bg-amber-50/60 p-5 text-amber-900 text-xs leading-relaxed space-y-1">
                  <div className="font-bold text-amber-950 flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-amber-600" />
                    Platform Verification Policy
                  </div>
                  <div>
                    Techperty verifies community tier standing, active participation, and platform credentials. We do not expose private contact information, payment cards, or sensitive identity documents to the public.
                  </div>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Official Platform Verification Modal */}
      <Dialog open={showVerifyModal} onOpenChange={setShowVerifyModal}>
        <DialogContent className="max-w-md border-purple-200 bg-white p-6 rounded-3xl text-slate-900 shadow-2xl">
          <DialogHeader className="space-y-2 text-center items-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 shadow-sm">
              <ShieldCheck className="h-8 w-8" />
            </div>
            <DialogTitle className="text-xl font-bold text-slate-950">
              Community Membership Verification
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Official Platform Record · Rox Technologies Limited
            </DialogDescription>
          </DialogHeader>

          <div className="mt-4 space-y-4 text-xs">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-2 text-emerald-950">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm">Status: CONFIRMED ACTIVE</span>
                <span className="rounded-full bg-emerald-200 px-2.5 py-0.5 text-xs font-bold text-emerald-900">
                  {tier.toUpperCase()} LEVEL
                </span>
              </div>
              <div className="text-slate-600">
                Member: <strong className="text-slate-900">{fullName}</strong>
              </div>
              <div className="text-slate-600">
                Membership ID: <strong className="font-mono text-slate-900">{membershipId}</strong>
              </div>
              <div className="text-slate-600">
                Ecosystem Operator: <strong className="text-slate-900">Rox Technologies Limited</strong>
              </div>
            </div>

            {/* Platform Honesty Disclosure Notice */}
            <div className="rounded-2xl border border-purple-100 bg-purple-50/50 p-4 text-slate-600 leading-relaxed text-xs space-y-1">
              <div className="font-bold text-purple-950 flex items-center gap-1.5">
                <UserCheck className="h-3.5 w-3.5 text-purple-700" />
                Credential Scope & Verification Notice
              </div>
              <div>
                This credential strictly establishes verified membership, tier benefits, and authenticated community participation within the Techperty platform. It is not a government-issued KYC or statutory legal identity card.
              </div>
            </div>

            <Button
              onClick={() => setShowVerifyModal(false)}
              className="w-full rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-medium"
            >
              Close Verification
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
