"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  CreditCard,
  MapPin,
  Phone,
  Truck,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  X,
  Wifi,
  QrCode,
  Loader2,
  AlertCircle,
  Package,
  Building2,
} from "lucide-react";
import { toast } from "sonner";
import { CARD_PRICE_NAIRA, type CardFulfillmentMethod } from "@/types/card-orders";

export const NIGERIAN_STATES = [
  "Lagos",
  "FCT - Abuja",
  "Rivers",
  "Oyo",
  "Ogun",
  "Kano",
  "Delta",
  "Enugu",
  "Anambra",
  "Abia",
  "Adamawa",
  "Akwa Ibom",
  "Bauchi",
  "Bayelsa",
  "Benue",
  "Borno",
  "Cross River",
  "Ebonyi",
  "Edo",
  "Ekiti",
  "Gombe",
  "Imo",
  "Jigawa",
  "Kaduna",
  "Katsina",
  "Kebbi",
  "Kogi",
  "Kwara",
  "Nasarawa",
  "Niger",
  "Ondo",
  "Osun",
  "Plateau",
  "Sokoto",
  "Taraba",
  "Yobe",
  "Zamfara",
];

interface MembershipCardOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  user?: any;
  onSuccess?: () => void;
}

export function MembershipCardOrderModal({
  isOpen,
  onClose,
  user,
  onSuccess,
}: MembershipCardOrderModalProps) {
  const [recipientName, setRecipientName] = useState(user?.name || "");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [fulfillmentMethod, setFulfillmentMethod] = useState<CardFulfillmentMethod>("office_pickup");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("Lagos");
  const [landmark, setLandmark] = useState("");
  const [notes, setNotes] = useState("");
  const [isSuccessModal, setIsSuccessModal] = useState(false);
  const [createdOrderRef, setCreatedOrderRef] = useState<string | null>(null);

  const utils = trpc.useUtils();

  const initOrderMutation = trpc.cardOrders.initialize.useMutation({
    onSuccess: (data) => {
      if (!data.success) {
        toast.error(data.error || "Failed to place order.");
        return;
      }

      utils.cardOrders.myOrders.invalidate();
      utils.cardOrders.adminOrders.invalidate();

      if (data.mock) {
        toast.success(`🎉 Physical smart membership card order confirmed! (₦${CARD_PRICE_NAIRA.toLocaleString()})`);
        setCreatedOrderRef(data.reference || "confirmed");
        setIsSuccessModal(true);
        if (onSuccess) onSuccess();
      } else if (data.authorization_url) {
        toast.loading("Redirecting to Paystack secure checkout...");
        window.location.assign(data.authorization_url);
      }
    },
    onError: (err) => {
      toast.error(err.message || "An error occurred while creating order.");
    },
  });

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!recipientName.trim()) {
      toast.error("Please enter recipient's full name.");
      return;
    }
    if (!recipientPhone.trim() || recipientPhone.length < 9) {
      toast.error("Please enter a valid phone number for contact.");
      return;
    }
    if (!deliveryAddress.trim()) {
      toast.error("Please enter your physical address or pick-up desk.");
      return;
    }
    if (!city.trim()) {
      toast.error("Please enter city or town.");
      return;
    }

    const callbackUrl = typeof window !== "undefined" ? window.location.href : "/workspace";

    initOrderMutation.mutate({
      recipientName: recipientName.trim(),
      recipientPhone: recipientPhone.trim(),
      fulfillmentMethod,
      deliveryAddress: deliveryAddress.trim(),
      city: city.trim(),
      state,
      landmark: landmark.trim() || undefined,
      notes: notes.trim() || undefined,
      callbackUrl,
    });
  };

  const memberTier = (user?.membershipTier || "standard").toUpperCase();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl max-h-[92vh] flex flex-col rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        {/* Modal Header */}
        <div className="relative overflow-hidden bg-gradient-to-r from-[#14062a] via-[#240b4c] to-[#4c1d95] px-6 py-5 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-purple-600 to-violet-600 text-white shadow-lg shadow-purple-500/30">
                <CreditCard className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold tracking-tight text-white">
                    Order Physical Smart Membership Card
                  </h2>
                  <Badge className="bg-purple-500/20 text-purple-200 border-purple-500/40 text-xs font-semibold px-2 py-0.5">
                    NFC Enabled
                  </Badge>
                </div>
                <p className="text-xs text-purple-200 mt-0.5">
                  Physical smart membership card · Free office pick up, physical delivery can be arranged
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-2 text-slate-400 hover:bg-white/10 hover:text-white transition"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {isSuccessModal ? (
          /* Order Confirmation View */
          <div className="p-8 text-center space-y-6 overflow-y-auto">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/50">
              <CheckCircle2 className="h-10 w-10" />
            </div>
            <div>
              <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 mb-2 font-semibold">
                Order Confirmed · ₦{CARD_PRICE_NAIRA.toLocaleString()} Paid
              </Badge>
              <h3 className="text-2xl font-bold text-slate-950">
                Your Physical Smart Membership Card is In Production!
              </h3>
              <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                Thank you! Your official physical smart membership card order has been recorded. It is being prepared and will be available for free office pick up or arranged physical delivery.
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-5 text-left text-sm space-y-3 max-w-md mx-auto">
              <div className="flex justify-between items-center text-xs text-slate-500 pb-2 border-b border-slate-200">
                <span>Recipient:</span>
                <span className="font-semibold text-slate-900">{recipientName}</span>
              </div>
              <div className="flex justify-between items-center text-xs text-slate-500 pb-2 border-b border-slate-200">
                <span>Contact Phone:</span>
                <span className="font-semibold text-slate-900">{recipientPhone}</span>
              </div>
              <div className="flex justify-between items-center text-xs text-slate-500 pb-2 border-b border-slate-200">
                <span>Fulfillment Method:</span>
                <span className="font-semibold text-orange-600">
                  {fulfillmentMethod === "office_pickup"
                    ? "Free Office Pick-Up"
                    : "Physical Delivery (Arranged)"}
                </span>
              </div>
              <div className="flex justify-between items-start text-xs text-slate-500 pb-2 border-b border-slate-200">
                <span>Address / Location:</span>
                <span className="font-semibold text-slate-900 text-right max-w-[240px]">
                  {deliveryAddress}, {city}, {state}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs text-slate-500">
                <span>Status:</span>
                <span className="inline-flex items-center gap-1 font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                  <Package className="h-3 w-3" /> Processing / In Production
                </span>
              </div>
            </div>

            <Button
              onClick={() => {
                setIsSuccessModal(false);
                onClose();
              }}
              className="w-full max-w-md mx-auto rounded-full bg-gradient-to-r from-purple-600 to-violet-600 text-white font-medium hover:from-purple-700 hover:to-violet-700 shadow-md shadow-purple-500/20"
            >
              Back to Member Dashboard
            </Button>
          </div>
        ) : (
          /* Order Form View */
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Live Interactive Card Mockup */}
            <div className="relative mx-auto w-full max-w-md rounded-2xl p-5 bg-gradient-to-br from-[#14062a] via-[#240b4c] to-[#3b1778] text-white shadow-xl shadow-purple-950/20 border border-purple-200/30 overflow-hidden">
              {/* Card Background Accents */}
              <div className="pointer-events-none absolute -right-12 -bottom-12 h-44 w-44 rounded-full bg-purple-500/20 blur-2xl" />
              <div className="pointer-events-none absolute -left-8 -top-8 h-32 w-32 rounded-full bg-violet-500/20 blur-xl" />

              <div className="relative z-10 flex flex-col justify-between h-[180px]">
                {/* Card Top Row */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="h-7.5 w-7.5 rounded-lg bg-white/95 p-1 flex items-center justify-center border border-slate-200/90 shadow-sm">
                      <img
                        src="/rox-tech-logo.png"
                        alt="Rox Tech"
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div>
                      <span className="text-xs font-bold tracking-widest uppercase text-white">
                        ROX TECH
                      </span>
                      <span className="block text-xs text-purple-200 font-medium tracking-wider">
                        SMART MEMBERSHIP CARD
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Wifi className="h-4 w-4 text-white/70 rotate-90" />
                    <Badge className="bg-purple-500/30 text-purple-200 border-purple-400/40 text-xs uppercase font-bold tracking-wider px-2 py-0.5">
                      {memberTier}
                    </Badge>
                  </div>
                </div>

                {/* EMV Chip and NFC indicator */}
                <div className="flex items-center gap-3 my-auto">
                  <div className="h-8 w-11 rounded bg-gradient-to-tr from-amber-400 via-yellow-200 to-amber-500 border border-amber-300/60 shadow-inner flex items-center justify-center opacity-90">
                    <div className="grid grid-cols-2 gap-1 w-7 h-5 opacity-40 border border-amber-800/40 rounded-sm" />
                  </div>
                  <span className="text-xs font-mono tracking-widest text-slate-300">
                    NFC · EMV SMART CARD
                  </span>
                </div>

                {/* Card Bottom Row */}
                <div className="flex items-end justify-between">
                  <div>
                    <div className="text-xs uppercase tracking-wider text-purple-200 font-semibold">
                      CARDHOLDER NAME
                    </div>
                    <div className="text-sm font-semibold tracking-wide text-white uppercase truncate max-w-[230px]">
                      {recipientName.trim() || user?.name || "YOUR NAME HERE"}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs uppercase tracking-wider text-purple-200 font-semibold">
                      FULFILLMENT
                    </div>
                    <div className="text-xs font-semibold text-orange-400">
                      {fulfillmentMethod === "office_pickup" ? "Office Pick-Up" : "Delivery"}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Price Banner */}
            <div className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-purple-50 via-violet-50 to-purple-100/70 p-4 border border-purple-200/80">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-600 text-white shadow-sm">
                  <CreditCard className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-600">Physical Smart Membership Card</div>
                  <div className="text-xl font-bold text-slate-900 tracking-tight">
                    ₦{CARD_PRICE_NAIRA.toLocaleString()}{" "}
                    <span className="text-xs font-normal text-slate-600">Naira</span>
                  </div>
                </div>
              </div>
              <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 text-xs px-3 py-1 font-medium">
                <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Free Office Pick Up
              </Badge>
            </div>

            {/* Fulfillment Choice: Free Office Pick Up vs Physical Delivery */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Fulfillment Preference *
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setFulfillmentMethod("office_pickup")}
                  className={`flex items-start gap-3 p-3.5 rounded-2xl border text-left transition ${
                    fulfillmentMethod === "office_pickup"
                      ? "border-purple-600 bg-purple-50/70 ring-2 ring-purple-500/20"
                      : "border-slate-200 bg-slate-50/50 hover:bg-purple-50/30"
                  }`}
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                      fulfillmentMethod === "office_pickup"
                        ? "bg-purple-600 text-white"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    <Building2 className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-900">Free Office Pick Up</span>
                      <Badge className="bg-emerald-100 text-emerald-800 border-0 text-xs py-0.5 px-2 font-bold">
                        Free
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                      Collect at our Techperty Community Hub desk once produced.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setFulfillmentMethod("delivery")}
                  className={`flex items-start gap-3 p-3.5 rounded-2xl border text-left transition ${
                    fulfillmentMethod === "delivery"
                      ? "border-purple-600 bg-purple-50/70 ring-2 ring-purple-500/20"
                      : "border-slate-200 bg-slate-50/50 hover:bg-purple-50/30"
                  }`}
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                      fulfillmentMethod === "delivery"
                        ? "bg-purple-600 text-white"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    <Truck className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-900">Physical Delivery</span>
                      <Badge className="bg-purple-100 text-purple-800 border-0 text-xs py-0.5 px-2 font-bold">
                        Arranged
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                      Physical delivery can be arranged to your physical address across Nigeria.
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* Recipient & Contact Details */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                <MapPin className="h-3.5 w-3.5 text-orange-600" />
                <span>
                  {fulfillmentMethod === "office_pickup"
                    ? "Cardholder Information & Hub Location"
                    : "Physical Delivery Destination"}
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Cardholder / Recipient Name *
                  </label>
                  <Input
                    required
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="e.g. Adebayo Ogunlesi"
                    className="rounded-xl border-slate-300"
                  />
                  <span className="text-xs text-slate-500 mt-0.5 block">
                    This exact name will appear on your physical smart membership card.
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Contact Phone Number *
                  </label>
                  <Input
                    required
                    type="tel"
                    value={recipientPhone}
                    onChange={(e) => setRecipientPhone(e.target.value)}
                    placeholder="e.g. 0803 123 4567"
                    className="rounded-xl border-slate-300"
                  />
                  <span className="text-xs text-slate-500 mt-0.5 block">
                    For notifications and pick-up/courier coordination.
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {fulfillmentMethod === "office_pickup"
                    ? "Preferred Pick-Up Hub Desk / Your Physical Address *"
                    : "Street Address (Home or Office) *"}
                </label>
                <Input
                  required
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder={
                    fulfillmentMethod === "office_pickup"
                      ? "e.g. Techperty Hub Victoria Island / Lagos Desk or your home address"
                      : "e.g. Plot 24, Admiralty Way, Lekki Phase 1"
                  }
                  className="rounded-xl border-slate-300"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    City / Town / Area *
                  </label>
                  <Input
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Lekki, Ikeja, Garki, Port Harcourt"
                    className="rounded-xl border-slate-300"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">State *</label>
                  <select
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 text-slate-900"
                  >
                    {NIGERIAN_STATES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nearest Landmark / Hub Note (Optional)
                </label>
                <Input
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="e.g. Beside Mega Plaza / Near Central Mosque"
                  className="rounded-xl border-slate-300"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Special Notes / Delivery Arrangement Details (Optional)
                </label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Physical delivery can be arranged; call me when ready or notify via WhatsApp."
                  rows={2}
                  className="rounded-xl border-slate-300 text-xs"
                />
              </div>
            </div>

            {/* Price breakdown and security info */}
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1.5 text-xs text-slate-600">
              <div className="flex justify-between font-medium">
                <span>Physical Smart Membership Card</span>
                <span>₦{CARD_PRICE_NAIRA.toLocaleString()}</span>
              </div>
              <div className="flex justify-between font-medium text-emerald-700">
                <span>Office Pick-Up</span>
                <span>Free</span>
              </div>
              <div className="flex justify-between font-medium text-blue-700">
                <span>Physical Delivery</span>
                <span>Can be arranged</span>
              </div>
              <div className="flex justify-between font-bold text-slate-900 pt-1.5 border-t border-slate-200 text-sm">
                <span>Total Amount Due</span>
                <span className="text-purple-700">₦{CARD_PRICE_NAIRA.toLocaleString()}</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 pt-1">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                <span>
                  Processed securely via Paystack. Free office pick up; physical delivery can be arranged.
                </span>
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex items-center gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="flex-1 rounded-full border-slate-300 hover:bg-purple-50 hover:text-purple-700"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={initOrderMutation.isPending}
                className="flex-[2] rounded-full bg-gradient-to-r from-purple-600 via-violet-600 to-purple-700 text-white font-bold hover:from-purple-700 hover:to-violet-700 shadow-md shadow-purple-500/20 text-sm py-5"
              >
                {initOrderMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Connecting to Paystack...
                  </>
                ) : (
                  <>
                    <CreditCard className="mr-2 h-4 w-4" />
                    Pay ₦{CARD_PRICE_NAIRA.toLocaleString()} & Order Card
                  </>
                )}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
