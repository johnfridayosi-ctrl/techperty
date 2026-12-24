"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  CreditCard,
  Truck,
  Wifi,
  CheckCircle2,
  Package,
  MapPin,
  Clock,
  Sparkles,
  ArrowRight,
  Copy,
  ExternalLink,
  ShieldCheck,
  ChevronRight,
  Building2,
  IdCard,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { MembershipCardOrderModal } from "./MembershipCardOrderModal";
import { TechpertyPassport } from "./TechpertyPassport";
import { RoxIdEmblem } from "./RoxIdBadge";
import { CARD_PRICE_NAIRA, type MembershipCardOrder } from "@/types/card-orders";

interface PhysicalMembershipCardWidgetProps {
  user?: any;
  demoMode?: boolean;
  onOpenPassport?: () => void;
}

export function PhysicalMembershipCardWidget({
  user,
  demoMode = false,
  onOpenPassport,
}: PhysicalMembershipCardWidgetProps) {
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [isPassportModalOpen, setIsPassportModalOpen] = useState(false);

  const handleOpenPassport = () => {
    if (onOpenPassport) {
      onOpenPassport();
    } else {
      setIsPassportModalOpen(true);
    }
  };
  const myOrdersQuery = trpc.cardOrders.myOrders.useQuery(undefined, {
    enabled: true,
  });

  const ordersData = myOrdersQuery.data;
  const latestOrder: MembershipCardOrder | null = ordersData?.latestOrder || null;
  const hasOrdered = Boolean(ordersData?.hasOrdered && latestOrder);

  const copyTracking = (tracking: string) => {
    navigator.clipboard.writeText(tracking);
    toast.success(`Copied tracking number: ${tracking}`);
  };

  const memberTier = (user?.membershipTier || "standard").toUpperCase();
  const displayName = user?.name || "Techperty Member";

  return (
    <>
      <div className="relative overflow-hidden rounded-3xl border border-purple-200/80 bg-gradient-to-br from-[#120726] via-[#1f0d42] to-[#2d125e] text-white shadow-xl shadow-purple-950/20 p-6 sm:p-7">
        {/* Background glow effects */}
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-purple-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -left-20 -bottom-20 h-64 w-64 rounded-full bg-violet-500/20 blur-3xl" />

        <div className="relative z-10 grid gap-7 lg:grid-cols-[1.1fr_.9fr] items-center">
          {/* Left Column: Details & Ordering / Tracking */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-gradient-to-r from-purple-500 to-violet-500 text-white border-0 text-xs px-3 py-1 font-semibold shadow-xs">
                <Sparkles className="mr-1.5 h-3.5 w-3.5" /> Official Hardware
              </Badge>
              <Badge className="bg-cyan-500/20 text-cyan-200 border-cyan-500/40 text-xs">
                <IdCard className="mr-1.5 h-3.5 w-3.5" /> Digital Passport Included
              </Badge>
              <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/40 text-xs">
                Free Office Pick-Up
              </Badge>
              <Badge className="bg-white/10 text-purple-200 border-white/20 text-xs">
                Physical Delivery Can Be Arranged
              </Badge>
              {hasOrdered && latestOrder && (
                <Badge
                  className={`text-xs ${
                    latestOrder.deliveryStatus === "delivered"
                      ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                      : latestOrder.deliveryStatus === "in_transit"
                      ? "bg-sky-500/20 text-sky-300 border-sky-500/40"
                      : "bg-amber-500/20 text-amber-300 border-amber-500/40"
                  }`}
                >
                  {latestOrder.deliveryStatus === "delivered" ? (
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" /> Delivered / Picked Up
                    </span>
                  ) : latestOrder.deliveryStatus === "in_transit" ? (
                    <span className="inline-flex items-center gap-1">
                      <Truck className="h-3 w-3" /> In Transit / Dispatched
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1">
                      <Package className="h-3 w-3" /> In Production
                    </span>
                  )}
                </Badge>
              )}
            </div>

            <div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Physical Smart Membership Card
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300 max-w-xl">
                Get your physical smart membership card with NFC tap access. Tap to check in at partner co-working spaces, flash-access mastermind events, and carry your builder identity everywhere. Every card includes your official portable <strong>Digital Identity Passport</strong> with QR verification.
                Free office pick up, physical delivery can be arranged.
              </p>
            </div>

            {!hasOrdered ? (
              /* Not yet ordered state */
              <div className="space-y-4 pt-1">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs text-slate-200">
                  <div className="flex items-center gap-2 rounded-xl bg-white/5 border border-white/10 p-2.5">
                    <Wifi className="h-4 w-4 text-orange-400 shrink-0 rotate-90" />
                    <span>NFC Tap Chip</span>
                  </div>
                  <div className="flex items-center gap-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 p-2.5 text-cyan-200">
                    <IdCard className="h-4 w-4 text-cyan-400 shrink-0" />
                    <span>Passport Included</span>
                  </div>
                  <div className="flex items-center gap-2 rounded-xl bg-white/5 border border-white/10 p-2.5">
                    <Building2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    <span>Office Pick-Up</span>
                  </div>
                  <div className="flex items-center gap-2 rounded-xl bg-white/5 border border-white/10 p-2.5">
                    <Truck className="h-4 w-4 text-amber-400 shrink-0" />
                    <span>Delivery Arranged</span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2">
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-extrabold text-white tracking-tight">
                      ₦{CARD_PRICE_NAIRA.toLocaleString()}
                    </span>
                    <span className="text-xs text-purple-300 font-medium">
                      (Free office pick up · Delivery arranged)
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <Button
                      onClick={() => setIsOrderModalOpen(true)}
                      className="h-11 rounded-full bg-gradient-to-r from-purple-600 via-violet-600 to-purple-700 px-6 font-bold text-white shadow-lg shadow-purple-500/25 hover:from-purple-700 hover:to-violet-700 cursor-pointer text-xs sm:text-sm"
                    >
                      <CreditCard className="mr-2 h-4 w-4" /> Order Smart Card{" "}
                      <ArrowRight className="ml-1.5 h-4 w-4" />
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleOpenPassport}
                      className="h-11 rounded-full border-cyan-400/40 bg-cyan-500/10 px-5 font-semibold text-cyan-200 hover:bg-cyan-500/20 hover:text-white cursor-pointer text-xs sm:text-sm"
                    >
                      <IdCard className="mr-2 h-4 w-4 text-cyan-300" />
                      View Included Passport
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              /* Already ordered: Tracking Card View */
              <div className="rounded-2xl bg-white/10 border border-white/15 p-5 space-y-4 backdrop-blur-md">
                <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-white/10 text-xs">
                  <div className="flex items-center gap-2">
                    <Package className="h-4 w-4 text-orange-400" />
                    <span className="font-semibold text-white">
                      Order #{latestOrder.id.replace("card_ord_", "")}
                    </span>
                    <span className="text-slate-400">· Paid ₦{latestOrder.amount.toLocaleString()}</span>
                  </div>
                  <span className="text-slate-400">
                    {new Date(latestOrder.createdAt).toLocaleDateString("en-NG", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </div>

                {/* Progress tracker steps */}
                <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1">
                  <div className="space-y-1">
                    <div className="mx-auto flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white font-bold text-xs">
                      <Check className="h-3.5 w-3.5" />
                    </div>
                    <span className="block text-xs font-medium text-emerald-300">
                      Payment Verified
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div
                      className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full font-bold text-xs ${
                        latestOrder.deliveryStatus === "in_transit" ||
                        latestOrder.deliveryStatus === "delivered"
                          ? "bg-emerald-500 text-white"
                          : "bg-amber-500 text-white animate-pulse"
                      }`}
                    >
                      {latestOrder.deliveryStatus === "in_transit" ||
                      latestOrder.deliveryStatus === "delivered"
                        ? <Check className="h-3.5 w-3.5" />
                        : "2"}
                    </div>
                    <span
                      className={`block text-xs font-medium ${
                        latestOrder.deliveryStatus === "processing"
                          ? "text-amber-300 font-semibold"
                          : "text-slate-300"
                      }`}
                    >
                      Production & Prep
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div
                      className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full font-bold text-xs ${
                        latestOrder.deliveryStatus === "delivered"
                          ? "bg-emerald-500 text-white"
                          : latestOrder.deliveryStatus === "in_transit"
                          ? "bg-sky-500 text-white animate-pulse"
                          : "bg-white/20 text-slate-400"
                      }`}
                    >
                      {latestOrder.deliveryStatus === "delivered"
                        ? <Check className="h-3.5 w-3.5" />
                        : latestOrder.deliveryStatus === "in_transit"
                        ? <Truck className="h-3.5 w-3.5" />
                        : "3"}
                    </div>
                    <span
                      className={`block text-xs font-medium ${
                        latestOrder.deliveryStatus === "delivered"
                          ? "text-emerald-300 font-semibold"
                          : latestOrder.deliveryStatus === "in_transit"
                          ? "text-sky-300 font-semibold"
                          : "text-slate-400"
                      }`}
                    >
                      Pick-Up / Delivery
                    </span>
                  </div>
                </div>

                {/* Linked Digital Identity Passport Box */}
                <div className="rounded-xl bg-purple-950/70 border border-purple-400/30 p-3.5 flex items-center justify-between gap-3 shadow-inner">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-800/80 text-cyan-300">
                      <IdCard className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-1.5">
                        Verified Digital Identity Passport
                        <Badge className="bg-emerald-500/20 text-emerald-300 text-xs font-semibold px-2 py-0.5 border-0">
                          Active Feature
                        </Badge>
                      </div>
                      <p className="text-xs text-purple-200/90">
                        Included with your paid smart card. Tap physical card or present your digital QR pass.
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    type="button"
                    onClick={handleOpenPassport}
                    className="shrink-0 rounded-full border-cyan-400/40 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20 hover:text-white text-xs h-8 cursor-pointer"
                  >
                    View Passport
                  </Button>
                </div>

                {/* Delivery Address & Tracking info */}
                <div className="rounded-xl bg-black/30 p-3 text-xs space-y-2 border border-white/5">
                  <div className="flex items-start gap-2 text-slate-300">
                    <MapPin className="h-3.5 w-3.5 text-orange-400 mt-0.5 shrink-0" />
                    <span>
                      <strong className="text-white">
                        {latestOrder.fulfillmentMethod === "office_pickup"
                          ? "Pick-Up Location / Recipient:"
                          : "Delivery Address:"}
                      </strong>{" "}
                      {latestOrder.recipientName} · {latestOrder.deliveryAddress}, {latestOrder.city},{" "}
                      {latestOrder.state} ({latestOrder.recipientPhone})
                    </span>
                  </div>

                  {latestOrder.trackingNumber && (
                    <div className="flex items-center justify-between bg-white/5 px-2.5 py-1.5 rounded-lg">
                      <span className="text-slate-400">
                        {latestOrder.courierPartner || "Reference"} Tracking:{" "}
                        <strong className="text-white font-mono">{latestOrder.trackingNumber}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => copyTracking(latestOrder.trackingNumber!)}
                        className="text-orange-400 hover:text-orange-300 inline-flex items-center gap-1 font-medium"
                      >
                        <Copy className="h-3 w-3" /> Copy
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-slate-400">
                    {latestOrder.deliveryStatus === "delivered"
                      ? "Card has been collected / delivered."
                      : "Free office pick up; physical delivery can be arranged."}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setIsOrderModalOpen(true)}
                    className="rounded-full border-white/20 text-white hover:bg-white/10 text-xs h-8"
                  >
                    Order Another Card
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Visual Realistic Physical Card Preview */}
          <div className="relative mx-auto w-full max-w-sm">
            <div className="group relative rounded-2xl bg-gradient-to-tr from-[#120726] via-[#210c49] to-[#381673] p-5 text-white shadow-2xl border border-purple-300/30 transition-all duration-300 hover:scale-[1.02] hover:shadow-purple-500/25">
              {/* Metallic Card Sheen */}
              <div className="pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-tr from-white/0 via-white/5 to-white/10 opacity-70" />

              <div className="relative z-10 flex flex-col justify-between h-[190px]">
                {/* Top header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="h-8.5 w-8.5 rounded-xl bg-white/95 p-1 shadow-sm border border-slate-200/90 flex items-center justify-center">
                      <img
                        src="/rox-tech-logo.png"
                        alt="Rox Tech logo"
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div>
                      <span className="block text-xs font-black tracking-widest uppercase text-white">
                        ROX TECH
                      </span>
                      <span className="block text-xs font-medium text-purple-200 tracking-wider">
                        SMART MEMBERSHIP CARD
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Badge className="bg-purple-600 text-white border-0 text-xs font-bold tracking-wider uppercase px-2.5 py-0.5 shadow-sm">
                      {memberTier}
                    </Badge>
                  </div>
                </div>

                {/* Center: Chip and holographic security stamp */}
                <div className="flex items-center justify-between my-auto">
                  <div className="h-9 w-12 rounded-md bg-gradient-to-tr from-amber-300 via-yellow-100 to-amber-400 border border-amber-400/80 shadow-inner flex items-center justify-center">
                    <div className="grid grid-cols-2 gap-1 w-8 h-6 border border-amber-900/40 rounded-xs opacity-50" />
                  </div>
                  <div className="flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs text-slate-200 border border-white/15">
                    <Wifi className="h-3 w-3 text-orange-400 rotate-90" />
                    <span>NFC TAP & CONNECT</span>
                  </div>
                </div>

                {/* Bottom: Member Name and Card Details */}
                <div className="flex items-end justify-between">
                  <div className="min-w-0 pr-2">
                    <div className="text-xs tracking-wider uppercase text-cyan-300 font-mono font-bold">
                      ROX ID: {user?.id ? `ROX-${1000 + (Number(user.id) % 9000)}` : "ROX-1001"}
                    </div>
                    <div className="text-sm font-bold tracking-wide text-white uppercase truncate">
                      {latestOrder?.recipientName || displayName}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs tracking-wider uppercase text-purple-200 font-semibold">
                      PRICE
                    </div>
                    <div className="text-xs font-mono font-bold text-orange-400">
                      ₦{CARD_PRICE_NAIRA.toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleOpenPassport}
              className="mt-3 w-full flex items-center justify-center gap-2 rounded-xl bg-purple-900/40 hover:bg-purple-800/60 border border-purple-400/30 py-2.5 px-3 text-xs font-semibold text-purple-200 hover:text-white transition shadow-sm cursor-pointer"
            >
              <IdCard className="h-4 w-4 text-cyan-400" />
              <span>View Included Digital Identity Passport</span>
              <ChevronRight className="h-3.5 w-3.5 opacity-70" />
            </button>

            <div className="mt-3 flex items-center justify-center gap-2 text-center text-xs text-slate-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Free office pick up · Physical delivery can be arranged</span>
            </div>
          </div>
        </div>
      </div>

      {/* Modal for Ordering */}
      <MembershipCardOrderModal
        isOpen={isOrderModalOpen}
        onClose={() => setIsOrderModalOpen(false)}
        user={user}
        onSuccess={() => {
          myOrdersQuery.refetch();
        }}
      />

      {/* Self-contained Passport Modal if not controlled by parent */}
      {!onOpenPassport && (
        <TechpertyPassport
          isOpen={isPassportModalOpen}
          onClose={() => setIsPassportModalOpen(false)}
          user={user}
          demoMode={demoMode}
        />
      )}
    </>
  );
}
