"use client";

import { useState, useMemo, useEffect } from "react";
import QRCode from "qrcode";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  Award,
  Building,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Copy,
  CreditCard,
  Dumbbell,
  ExternalLink,
  Gift,
  Globe,
  Headphones,
  Laptop,
  MapPin,
  QrCode,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Tag,
  Wifi,
  X,
  Zap,
} from "lucide-react";

export interface PartnerBenefit {
  id: string;
  partnerName: string;
  category: "tech" | "coworking" | "finance" | "gym" | "internet" | "legal";
  categoryLabel: string;
  industry: string;
  location: string;
  locationCategory: "lagos" | "abuja" | "ph" | "remote";
  logoIcon: any;
  perkTitle: string;
  perkSummary: string;
  discountValue: string;
  eligibilityTier: "All Members" | "Standard & Pro" | "Pro Exclusive";
  description: string;
  redemptionInstructions: string;
  websiteUrl?: string;
  verificationStatus: "Verified Partner" | "Official Ecosystem Sponsor";
}

const PARTNER_DIRECTORY: PartnerBenefit[] = [
  {
    id: "ptn_apex_cloud",
    partnerName: "Apex Cloud Infrastructure",
    category: "tech",
    categoryLabel: "Technology & Cloud",
    industry: "Cloud Computing & Server Hosting",
    location: "Global / Remote",
    locationCategory: "remote",
    logoIcon: Laptop,
    perkTitle: "$1,500 Cloud Compute & Database Credits",
    perkSummary: "High-performance NVMe cloud VPS servers and managed PostgreSQL databases for community builders.",
    discountValue: "$1,500 Credit",
    eligibilityTier: "Standard & Pro",
    description: "Apex Cloud provides scalable cloud instances, object storage, and managed databases across African and European regions with zero latency bottlenecks.",
    redemptionInstructions: "Apply voucher code upon account creation on the Apex Cloud console. Verified instantly for active Techperty members.",
    websiteUrl: "https://example.com/apex-cloud",
    verificationStatus: "Verified Partner",
  },
  {
    id: "ptn_lagos_hub",
    partnerName: "Lagos Innovators Co-Working Hub",
    category: "coworking",
    categoryLabel: "Co-Working & Spaces",
    industry: "Flexible Workspaces & Meeting Suites",
    location: "Victoria Island & Yaba, Lagos",
    locationCategory: "lagos",
    logoIcon: Building2,
    perkTitle: "25% Off Monthly Desk Pass & Meeting Rooms",
    perkSummary: "Dedicated fiber internet, backup generator power, private podcast booth, and executive lounge access.",
    discountValue: "25% Monthly Discount",
    eligibilityTier: "All Members",
    description: "Premium co-working and enterprise workspace with 24/7 power, enterprise uncapped fiber, soundproof meeting rooms, and coffee bar.",
    redemptionInstructions: "Present your Techperty Identity Passport or generated perk voucher code at the reception desk in Victoria Island or Yaba.",
    websiteUrl: "https://example.com/lagos-hub",
    verificationStatus: "Official Ecosystem Sponsor",
  },
  {
    id: "ptn_founders_credit",
    partnerName: "Founder Capital & Equipment Financing Desk",
    category: "finance",
    categoryLabel: "Financial Services",
    industry: "SME & Utility Equipment Lending",
    location: "Lagos & Abuja (Nationwide)",
    locationCategory: "remote",
    logoIcon: CreditCard,
    perkTitle: "Zero Processing Fees on Utility Equipment Financing",
    perkSummary: "Fast-tracked loan assessments for manufacturing machinery and technology expansion.",
    discountValue: "₦150k Fee Waiver",
    eligibilityTier: "Pro Exclusive",
    description: "Structured credit desk for established businesses seeking to finance machinery, hardware utility devices, and factory automation.",
    redemptionInstructions: "Schedule an advisory review via the community desk using your voucher code.",
    websiteUrl: "https://example.com/capital",
    verificationStatus: "Verified Partner",
  },
  {
    id: "ptn_elite_gym",
    partnerName: "Elite Performance Gym & Wellness Centre",
    category: "gym",
    categoryLabel: "Fitness & Wellness",
    industry: "Health, Gym & Personal Training",
    location: "Lekki Phase 1, Lagos & Wuse 2, Abuja",
    locationCategory: "lagos",
    logoIcon: Dumbbell,
    perkTitle: "20% Off Annual Gym Membership + Free Trainer Consult",
    perkSummary: "Olympic weights, cardio theatre, steam room, and corporate wellness plans for tech founders.",
    discountValue: "20% Discount",
    eligibilityTier: "All Members",
    description: "Top-tier fitness center offering high-end equipment, swimming pool, recovery sauna, and custom fitness regimes for founders and sedentary desk workers.",
    redemptionInstructions: "Show your voucher card or active passport pass at the front counter.",
    websiteUrl: "https://example.com/elite-gym",
    verificationStatus: "Verified Partner",
  },
  {
    id: "ptn_fiber_net",
    partnerName: "Swiftlink Enterprise Fiber ISP",
    category: "internet",
    categoryLabel: "Internet & ISP",
    industry: "High-Speed Commercial Fiber",
    location: "Lagos, Abuja & Port Harcourt",
    locationCategory: "lagos",
    logoIcon: Wifi,
    perkTitle: "Free Home Fiber Installation + 15% Off 100Mbps Plan",
    perkSummary: "Unlimited symmetrical uncapped high-speed optical fiber for home offices and tech teams.",
    discountValue: "₦45,000 Install Waiver",
    eligibilityTier: "Standard & Pro",
    description: "Reliable fiber internet with 99.8% uptime SLA, low latency ping to global AWS/GCP servers, and dedicated 24/7 technical dispatch.",
    redemptionInstructions: "Enter voucher code during ISP coverage check on the Swiftlink portal.",
    websiteUrl: "https://example.com/swiftlink",
    verificationStatus: "Verified Partner",
  },
  {
    id: "ptn_legal_advisory",
    partnerName: "LexCor Corporate & CAC Legal Partners",
    category: "legal",
    categoryLabel: "Professional Services",
    industry: "Corporate Law, IP & Trademark Filing",
    location: "Abuja & Lagos (Nationwide)",
    locationCategory: "abuja",
    logoIcon: ShieldCheck,
    perkTitle: "Free 45-Min Trademark & IP Structuring Consultation",
    perkSummary: "Corporate CAC registration review, founder vesting agreements, and tech patent protections.",
    discountValue: "Free ₦75k Consultation",
    eligibilityTier: "All Members",
    description: "Technology-focused commercial legal practitioners helping founders safeguard intellectual property, register corporate entities, and structure co-founder equity.",
    redemptionInstructions: "Book a consultation calendar slot using your voucher reference number.",
    websiteUrl: "https://example.com/lexcor",
    verificationStatus: "Verified Partner",
  },
];

interface PartnerAccessNetworkProps {
  user: any;
  demoMode?: boolean;
}

export function PartnerAccessNetwork({ user, demoMode = false }: PartnerAccessNetworkProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedLocation, setSelectedLocation] = useState<string>("all");
  const [activePartner, setActivePartner] = useState<PartnerBenefit | null>(null);
  const [voucherModal, setVoucherModal] = useState<PartnerBenefit | null>(null);
  const [voucherQr, setVoucherQr] = useState<string>("");

  const membershipId = useMemo(() => {
    if (user?.id) {
      const num = typeof user.id === "number" ? user.id : parseInt(String(user.id).replace(/\D/g, "") || "1", 10);
      return `ROX-${1000 + (num % 9000)}`;
    }
    return "ROX-1001";
  }, [user?.id]);

  const userTier = (user?.membershipTier || "free").toLowerCase();

  // Filtered partners
  const filtered = useMemo(() => {
    return PARTNER_DIRECTORY.filter((ptn) => {
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = ptn.partnerName.toLowerCase().includes(q);
        const matchTitle = ptn.perkTitle.toLowerCase().includes(q);
        const matchSummary = ptn.perkSummary.toLowerCase().includes(q);
        const matchIndustry = ptn.industry.toLowerCase().includes(q);
        if (!matchName && !matchTitle && !matchSummary && !matchIndustry) return false;
      }

      // Category
      if (selectedCategory !== "all" && ptn.category !== selectedCategory) {
        return false;
      }

      // Location
      if (selectedLocation !== "all") {
        if (selectedLocation === "lagos" && ptn.locationCategory !== "lagos" && ptn.locationCategory !== "remote") return false;
        if (selectedLocation === "abuja" && ptn.locationCategory !== "abuja" && ptn.locationCategory !== "remote") return false;
        if (selectedLocation === "remote" && ptn.locationCategory !== "remote") return false;
      }

      return true;
    });
  }, [searchQuery, selectedCategory, selectedLocation]);

  // Generate QR for voucher redemption
  const handleOpenVoucher = (ptn: PartnerBenefit) => {
    setVoucherModal(ptn);
    const voucherRef = `ROX-PERK-${ptn.id.toUpperCase()}-${membershipId}`;
    QRCode.toDataURL(
      `https://techperty.club/redeem?ref=${voucherRef}`,
      { width: 220, margin: 1, color: { dark: "#1b0a38", light: "#ffffff" } },
      (err, url) => {
        if (!err && url) setVoucherQr(url);
      }
    );
  };

  const copyVoucherCode = (code: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(code);
      toast.success("Voucher redemption code copied to clipboard!");
    }
  };

  const categories = [
    { id: "all", label: "All Perks" },
    { id: "tech", label: "Cloud & Dev", icon: Laptop },
    { id: "coworking", label: "Co-Working", icon: Building2 },
    { id: "finance", label: "Lending & Finance", icon: CreditCard },
    { id: "gym", label: "Fitness & Gym", icon: Dumbbell },
    { id: "internet", label: "Fiber Internet", icon: Wifi },
    { id: "legal", label: "Legal & CAC", icon: ShieldCheck },
  ];

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="relative overflow-hidden rounded-3xl border border-purple-200/80 bg-white p-6 sm:p-8 shadow-xs">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-gradient-to-br from-emerald-400/10 via-purple-500/10 to-transparent blur-3xl" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-purple-200 bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-900">
              <Gift className="h-3.5 w-3.5 text-purple-600" />
              <span>Techperty Partner Access Network</span>
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              Exclusive Member Benefits & Partner Ecosystem
            </h1>
            <p className="text-sm leading-relaxed text-slate-600">
              Save thousands on essential founder services: cloud infrastructure credits, co-working suites, equipment financing fee waivers, enterprise fiber, and wellness perks.
            </p>
          </div>

          {/* Near Me Location Filter */}
          <div className="flex flex-col sm:flex-row items-center gap-2 rounded-2xl border border-purple-100 bg-purple-50/70 p-2 sm:px-4 shrink-0">
            <div className="flex items-center gap-1.5 text-xs font-bold text-purple-950">
              <MapPin className="h-4 w-4 text-purple-600" />
              <span>Benefits Near Me:</span>
            </div>
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="h-8 rounded-xl border border-purple-200 bg-white px-2.5 text-xs font-semibold text-purple-900 outline-none focus:border-purple-400"
            >
              <option value="all">All Service Areas</option>
              <option value="lagos">Lagos (VI, Yaba, Lekki)</option>
              <option value="abuja">Abuja (Wuse, Maitama)</option>
              <option value="remote">Global / Remote Only</option>
            </select>
          </div>
        </div>
      </div>

      {/* Search & Category Filter Toolbar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search partners, cloud credits, co-working spaces, gym discounts, fiber ISP..."
            className="pl-10 rounded-xl border-purple-100 focus:border-purple-300"
          />
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {categories.map((cat) => {
            const Icon = cat.icon;
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? "bg-purple-700 text-white shadow-xs"
                    : "border border-purple-100/90 bg-purple-50/40 text-slate-600 hover:bg-purple-100/60 hover:text-purple-900"
                }`}
              >
                {Icon && <Icon className="h-3.5 w-3.5" />}
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Directory Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>Showing <strong>{filtered.length}</strong> verified partner privileges</span>
          <span>Redeemable with official Techperty Passport ID</span>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((ptn) => {
            const Icon = ptn.logoIcon;
            return (
              <Card
                key={ptn.id}
                className="group relative border-slate-200/80 bg-white shadow-xs transition-all hover:border-purple-300 hover:shadow-md flex flex-col justify-between"
              >
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-100 to-violet-100 text-purple-700 font-bold border border-purple-200/60 shadow-xs">
                        <Icon className="h-6 w-6" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-950 text-sm group-hover:text-purple-800 transition-colors">
                          {ptn.partnerName}
                        </h3>
                        <div className="text-[11px] text-slate-500 font-medium">
                          {ptn.industry}
                        </div>
                      </div>
                    </div>

                    <Badge
                      variant="outline"
                      className={`text-[10px] font-semibold shrink-0 ${
                        ptn.eligibilityTier === "Pro Exclusive"
                          ? "border-amber-300 bg-amber-50 text-amber-900"
                          : ptn.eligibilityTier === "Standard & Pro"
                          ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                          : "border-slate-200 bg-slate-50 text-slate-700"
                      }`}
                    >
                      {ptn.eligibilityTier}
                    </Badge>
                  </div>

                  {/* Main Perk Offer */}
                  <div className="rounded-2xl border border-purple-100 bg-purple-50/60 p-4 space-y-1">
                    <div className="text-xs font-bold text-emerald-700 uppercase tracking-wide">
                      {ptn.discountValue}
                    </div>
                    <div className="text-sm font-extrabold text-slate-950 leading-snug">
                      {ptn.perkTitle}
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-600 line-clamp-2">
                    {ptn.perkSummary}
                  </p>

                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5 text-purple-600 shrink-0" />
                    <span className="truncate">{ptn.location}</span>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {ptn.verificationStatus}
                    </span>

                    <Button
                      size="sm"
                      onClick={() => handleOpenVoucher(ptn)}
                      className="rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-semibold text-xs shadow-xs"
                    >
                      Access Perk
                      <ChevronRight className="ml-1 h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Redemption Voucher Dialog */}
      {voucherModal && (
        <Dialog open={Boolean(voucherModal)} onOpenChange={(open) => !open && setVoucherModal(null)}>
          <DialogContent className="max-w-md border-purple-200 bg-white p-6 rounded-3xl text-slate-900 shadow-2xl space-y-4">
            <DialogHeader className="text-center items-center space-y-2">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-100 text-purple-700 shadow-xs">
                <Gift className="h-6 w-6" />
              </div>
              <DialogTitle className="text-xl font-bold text-slate-950">
                Official Benefit Redemption Voucher
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                {voucherModal.partnerName} · {voucherModal.discountValue}
              </DialogDescription>
            </DialogHeader>

            {/* Voucher Card Pass */}
            <div className="rounded-2xl border border-purple-200 bg-gradient-to-br from-purple-900 via-purple-950 to-indigo-950 p-5 text-white text-center space-y-3 shadow-lg">
              <div className="flex items-center justify-between text-[11px] text-purple-300 border-b border-white/10 pb-2">
                <span>TECHPERTY PRIVILEGE PASS</span>
                <span className="font-bold uppercase text-emerald-400">AUTHENTICATED</span>
              </div>

              <div>
                <div className="text-xs text-purple-200 uppercase font-semibold">Benefit Voucher Code</div>
                <div className="text-xl font-mono font-bold tracking-wider text-amber-300 mt-1 select-all">
                  ROX-{voucherModal.id.toUpperCase().slice(4, 10)}-{membershipId}
                </div>
              </div>

              {/* Scannable Verification QR */}
              {voucherQr && (
                <div className="mx-auto w-fit rounded-xl bg-white p-2 shadow-sm">
                  <img src={voucherQr} alt="Voucher QR" className="h-28 w-28 object-contain" />
                </div>
              )}

              <div className="text-[11px] text-purple-200">
                Holder: <strong>{user?.name || "Techperty Member"}</strong> ({membershipId})
              </div>
            </div>

            {/* Redemption Instructions */}
            <div className="rounded-2xl border border-purple-100 bg-purple-50/50 p-4 text-xs text-slate-600 space-y-1.5 leading-relaxed">
              <div className="font-bold text-purple-950 flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-purple-700" />
                Redemption Instructions
              </div>
              <div>{voucherModal.redemptionInstructions}</div>
            </div>

            <div className="flex gap-2">
              <Button
                onClick={() => copyVoucherCode(`ROX-${voucherModal.id.toUpperCase().slice(4, 10)}-${membershipId}`)}
                className="flex-1 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-semibold"
              >
                <Copy className="mr-2 h-4 w-4" />
                Copy Voucher Code
              </Button>
              <Button
                variant="outline"
                onClick={() => setVoucherModal(null)}
                className="rounded-xl border-slate-200"
              >
                Close
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
