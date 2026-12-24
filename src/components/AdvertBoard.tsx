"use client";

import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Advert, INITIAL_ADVERTS } from "@/types/adverts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Megaphone,
  ArrowRight,
  ShieldCheck,
  Tag,
  X,
  Search,
  Filter,
  Zap,
} from "lucide-react";
import { Link } from "wouter";

interface AdvertBoardProps {
  mode?: "dashboard" | "community" | "compact";
  className?: string;
}

const ACCENT_STYLES: Record<
  string,
  {
    border: string;
    bg: string;
    badgeBg: string;
    badgeText: string;
    btnBg: string;
    glow: string;
  }
> = {
  emerald: {
    border: "border-emerald-200/90 hover:border-emerald-300",
    bg: "from-emerald-50/60 via-white to-teal-50/40",
    badgeBg: "bg-emerald-100 text-emerald-800",
    badgeText: "text-emerald-700",
    btnBg: "bg-emerald-600 hover:bg-emerald-700 text-white",
    glow: "shadow-emerald-500/10",
  },
  blue: {
    border: "border-blue-200/90 hover:border-blue-300",
    bg: "from-blue-50/60 via-white to-sky-50/40",
    badgeBg: "bg-blue-100 text-blue-800",
    badgeText: "text-blue-700",
    btnBg: "bg-blue-600 hover:bg-blue-700 text-white",
    glow: "shadow-blue-500/10",
  },
  amber: {
    border: "border-amber-200/90 hover:border-amber-300",
    bg: "from-amber-50/60 via-white to-orange-50/40",
    badgeBg: "bg-amber-100 text-amber-800",
    badgeText: "text-amber-700",
    btnBg: "bg-amber-600 hover:bg-amber-700 text-white",
    glow: "shadow-amber-500/10",
  },
  purple: {
    border: "border-purple-200/90 hover:border-purple-300",
    bg: "from-purple-50/60 via-white to-indigo-50/40",
    badgeBg: "bg-purple-100 text-purple-800",
    badgeText: "text-purple-700",
    btnBg: "bg-purple-600 hover:bg-purple-700 text-white",
    glow: "shadow-purple-500/10",
  },
  indigo: {
    border: "border-indigo-200/90 hover:border-indigo-300",
    bg: "from-indigo-50/60 via-white to-blue-50/40",
    badgeBg: "bg-indigo-100 text-indigo-800",
    badgeText: "text-indigo-700",
    btnBg: "bg-indigo-600 hover:bg-indigo-700 text-white",
    glow: "shadow-indigo-500/10",
  },
  orange: {
    border: "border-orange-200/90 hover:border-orange-300",
    bg: "from-orange-50/60 via-white to-amber-50/40",
    badgeBg: "bg-orange-100 text-orange-800",
    badgeText: "text-orange-700",
    btnBg: "bg-orange-600 hover:bg-orange-700 text-white",
    glow: "shadow-orange-500/10",
  },
};

export function AdvertBoard({ mode = "dashboard", className = "" }: AdvertBoardProps) {
  const advertsQuery = trpc.adverts.list.useQuery();
  const clickMutation = trpc.adverts.click.useMutation();

  // Robust fallback: if loading, empty, or error, seamlessly display INITIAL_ADVERTS
  const adverts =
    advertsQuery.data && advertsQuery.data.length > 0 ? advertsQuery.data : INITIAL_ADVERTS;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAllModal, setShowAllModal] = useState(false);
  const [modalCategory, setModalCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  const total = adverts.length;

  const handleNext = () => {
    if (total === 0) return;
    setCurrentIndex((prev) => (prev + 1) % total);
  };

  const handlePrev = () => {
    if (total === 0) return;
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  };

  const handleAdvertClick = (advert: Advert) => {
    clickMutation.mutate({ id: advert.id });
  };

  // Categories for the modal
  const allCategories = ["All", ...Array.from(new Set(adverts.map((a) => a.category)))];

  const filteredAdverts = adverts.filter((ad) => {
    const matchesCat = modalCategory === "All" || ad.category === modalCategory;
    const matchesSearch =
      searchQuery.trim() === "" ||
      ad.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ad.tagline.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ad.sponsorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ad.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  // --------------------------------------------------------------------------
  // COMMUNITY MODE: Compact, right-sidebar or feed widget
  // --------------------------------------------------------------------------
  if (mode === "community") {
    const ad = adverts[currentIndex % total];
    const styling = ACCENT_STYLES[ad.accentColor || "orange"] || ACCENT_STYLES.orange;

    return (
      <>
        <div
          className={`relative overflow-hidden rounded-2xl border bg-gradient-to-br ${styling.bg} p-5 shadow-sm transition-all hover:shadow-md ${styling.border} ${styling.glow} ${className}`}
        >
          {/* Header Bar */}
          <div className="flex items-center justify-between gap-2 border-b border-slate-200/60 pb-3">
            <div className="relative inline-flex items-center">
              <div className="absolute -inset-0.5 rounded-full bg-gradient-to-r from-amber-500 via-purple-600 to-indigo-500 opacity-60 blur-xs transition duration-300 group-hover:opacity-100 group-hover:blur-sm animate-pulse" />
              <button
                type="button"
                onClick={() => setShowAllModal(true)}
                className="group relative inline-flex items-center gap-2 overflow-hidden rounded-full border border-purple-300/40 bg-gradient-to-r from-[#16062d] via-[#280c4f] to-[#120426] px-3.5 py-1.5 text-xs font-bold text-white shadow-lg shadow-purple-950/30 transition-all duration-300 hover:scale-[1.03] hover:border-amber-400/70 hover:shadow-xl hover:shadow-purple-500/25 active:scale-[0.98] cursor-pointer"
              >
                <div className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-1000 group-hover:translate-x-full" />
                <span className="relative flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-tr from-amber-400 via-orange-500 to-purple-600 text-white shadow-xs shadow-amber-500/30 transition-transform duration-300 group-hover:rotate-12">
                  <Sparkles className="h-3 w-3 text-amber-100 fill-amber-200/50" />
                </span>
                <span className="font-black uppercase tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-white to-purple-200">
                  TOOLS UPDATE
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/25 border border-emerald-400/40 px-2 py-0.5 text-xs font-bold text-emerald-300">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-80" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  </span>
                  Live
                </span>
              </button>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <span className="text-xs font-medium text-slate-500">
                {currentIndex + 1}/{total}
              </span>
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous advert"
                className="flex h-6 w-6 items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next advert"
                className="flex h-6 w-6 items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Ad Content */}
          <div className="pt-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge className={`border-0 text-xs font-semibold py-0.5 px-2 ${styling.badgeBg}`}>
                {ad.badge}
              </Badge>
              <span className="text-xs font-medium text-slate-500">· {ad.sponsorName}</span>
            </div>

            <h4 className="text-sm font-bold text-slate-950 leading-snug tracking-tight">
              {ad.title}
            </h4>

            <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
              {ad.tagline || ad.description}
            </p>

            <div className="pt-2 flex items-center justify-between gap-2">
              {ad.linkUrl.startsWith("/") ? (
                <Link href={ad.linkUrl}>
                  <button
                    type="button"
                    onClick={() => handleAdvertClick(ad)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition shadow-xs hover:scale-[1.02] cursor-pointer ${styling.btnBg}`}
                  >
                    <span>{ad.ctaText}</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </Link>
              ) : (
                <a
                  href={ad.linkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleAdvertClick(ad)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition shadow-xs hover:scale-[1.02] cursor-pointer ${styling.btnBg}`}
                >
                  <span>{ad.ctaText}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}

              <button
                type="button"
                onClick={() => setShowAllModal(true)}
                className="text-xs font-semibold text-slate-500 hover:text-orange-700 transition"
              >
                View all ({total})
              </button>
            </div>
          </div>
        </div>

        {/* Modal for viewing all adverts */}
        {showAllModal && (
          <AllAdvertsModal
            adverts={adverts}
            onClose={() => setShowAllModal(false)}
            onAdvertClick={handleAdvertClick}
          />
        )}
      </>
    );
  }

  // --------------------------------------------------------------------------
  // DASHBOARD MODE: High-visibility multi-card carousel & billboard
  // --------------------------------------------------------------------------
  const visibleCardsCount = 3;
  // Get slice of cards to display side-by-side on desktop
  const displayAdverts = Array.from({ length: Math.min(visibleCardsCount, total) }).map(
    (_, offset) => adverts[(currentIndex + offset) % total]
  );

  return (
    <>
      <div
        className={`relative overflow-hidden rounded-3xl border border-slate-200/90 bg-gradient-to-r from-orange-50/40 via-white to-amber-50/30 p-5 sm:p-6 shadow-sm ${className}`}
      >
        {/* Top Control Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/70 pb-4">
          <div className="flex items-center gap-2.5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative inline-flex items-center">
                  {/* Ambient pulsating neon-aura ring */}
                  <div className="absolute -inset-0.5 rounded-full bg-gradient-to-r from-amber-500 via-purple-600 to-indigo-500 opacity-70 blur-xs transition duration-500 group-hover:opacity-100 group-hover:blur-sm animate-pulse" />
                  
                  <button
                    type="button"
                    onClick={() => setShowAllModal(true)}
                    className="group relative inline-flex items-center gap-2.5 overflow-hidden rounded-full border border-purple-300/40 bg-gradient-to-r from-[#16062d] via-[#280c4f] to-[#120426] px-4 py-2 text-xs font-bold text-white shadow-xl shadow-purple-950/30 transition-all duration-300 hover:scale-[1.04] hover:border-amber-400/70 hover:shadow-2xl hover:shadow-purple-500/30 active:scale-[0.98] cursor-pointer"
                  >
                    {/* Continuous light sheen animation sweep on hover */}
                    <div className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-1000 group-hover:translate-x-full" />
                    
                    {/* Special 3D Medallion with spinning Sparkle & Megaphone */}
                    <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-tr from-amber-400 via-orange-500 to-purple-600 text-white shadow-md shadow-amber-500/40 transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110">
                      <Sparkles className="h-3.5 w-3.5 text-amber-100 fill-amber-200/50" />
                    </span>

                    {/* Gradient Shimmer Text */}
                    <span className="flex items-center gap-1.5 font-black uppercase tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-white to-purple-200 group-hover:from-white group-hover:to-amber-200 transition-colors">
                      TOOLS UPDATE
                    </span>

                    {/* High-tech Live Pulse Badge */}
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/25 border border-emerald-400/40 px-2.5 py-0.5 text-xs font-bold text-emerald-300 backdrop-blur-xs">
                      <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-80" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400 shadow-xs shadow-emerald-300" />
                      </span>
                      <span>{total} LIVE</span>
                    </span>

                    {/* Micro-callout chip */}
                    <span className="hidden items-center gap-1 text-xs font-medium text-purple-200/80 transition-colors group-hover:text-amber-200 sm:inline-flex pl-1">
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-300">
                        <Zap className="h-3 w-3 fill-current" /> Perks
                      </span>
                      <ChevronRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5 text-amber-300" />
                    </span>
                  </button>
                </div>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Official ecosystem deals, partner perks & utility opportunities (Capacity: up to 21)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAllModal(true)}
              className="h-8 rounded-full border-purple-200 bg-white text-xs font-semibold hover:border-purple-300 hover:text-purple-700 hover:bg-purple-50"
            >
              <Sparkles className="mr-1.5 h-3.5 w-3.5 text-purple-600" />
              View all ({total})
            </Button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous adverts"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-purple-200 bg-white text-slate-600 hover:bg-purple-50 hover:text-purple-700 hover:border-purple-300 transition shadow-xs"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next adverts"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-purple-200 bg-white text-slate-600 hover:bg-purple-50 hover:text-purple-700 hover:border-purple-300 transition shadow-xs"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Adverts Grid / Carousel */}
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {displayAdverts.map((ad, idx) => {
            const styling = ACCENT_STYLES[ad.accentColor || "orange"] || ACCENT_STYLES.orange;
            return (
              <div
                key={`${ad.id}-${idx}`}
                className={`group relative flex flex-col justify-between rounded-2xl border bg-gradient-to-b ${styling.bg} p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-md ${styling.border} ${styling.glow}`}
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge className={`border-0 text-xs font-bold py-0.5 px-2.5 ${styling.badgeBg}`}>
                      {ad.badge}
                    </Badge>
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                      {ad.category}
                    </span>
                  </div>

                  <div>
                    <div className="text-xs font-semibold text-slate-500">{ad.sponsorName}</div>
                    <h3 className="mt-1 text-base font-bold text-slate-950 tracking-tight leading-snug group-hover:text-orange-700 transition-colors line-clamp-1">
                      {ad.title}
                    </h3>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                    {ad.tagline || ad.description}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-200/60 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-400">Verified Perk</span>
                  {ad.linkUrl.startsWith("/") ? (
                    <Link href={ad.linkUrl}>
                      <button
                        type="button"
                        onClick={() => handleAdvertClick(ad)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition shadow-xs hover:scale-105 cursor-pointer ${styling.btnBg}`}
                      >
                        <span>{ad.ctaText}</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </Link>
                  ) : (
                    <a
                      href={ad.linkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => handleAdvertClick(ad)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition shadow-xs hover:scale-105 cursor-pointer ${styling.btnBg}`}
                    >
                      <span>{ad.ctaText}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Carousel indicator dots */}
        {total > 1 && (
          <div className="mt-4 flex items-center justify-center gap-1.5">
            {Array.from({ length: Math.min(total, 7) }).map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setCurrentIndex(i)}
                aria-label={`Jump to advert ${i + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  currentIndex % Math.min(total, 7) === i ? "w-6 bg-orange-600" : "w-1.5 bg-slate-300"
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Modal for viewing all adverts */}
      {showAllModal && (
        <AllAdvertsModal
          adverts={adverts}
          onClose={() => setShowAllModal(false)}
          onAdvertClick={handleAdvertClick}
        />
      )}
    </>
  );
}

/**
 * Modal to display and filter all adverts (up to 21 capacity)
 */
function AllAdvertsModal({
  adverts,
  onClose,
  onAdvertClick,
}: {
  adverts: Advert[];
  onClose: () => void;
  onAdvertClick: (ad: Advert) => void;
}) {
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");

  const allCategories = ["All", ...Array.from(new Set(adverts.map((a) => a.category)))];

  const filtered = adverts.filter((ad) => {
    const matchesCat = category === "All" || ad.category === category;
    const matchesSearch =
      search.trim() === "" ||
      ad.title.toLowerCase().includes(search.toLowerCase()) ||
      ad.tagline.toLowerCase().includes(search.toLowerCase()) ||
      ad.sponsorName.toLowerCase().includes(search.toLowerCase()) ||
      ad.description.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl p-6 sm:p-8">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="flex items-center gap-3.5">
            <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-400 via-orange-500 to-purple-600 text-white shadow-lg shadow-purple-500/25">
              <Sparkles className="h-6 w-6 text-amber-100 fill-amber-200/50" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-black tracking-tight text-slate-950 uppercase">
                  TOOLS UPDATE
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 px-2.5 py-0.5 text-xs font-bold text-white shadow-xs">
                  <Sparkles className="h-3 w-3 text-amber-300" />
                  Ecosystem Perks & Deals
                </span>
              </div>
              <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
                Browse verified partner perks, founder deals, software tools & machine opportunities (Capacity: up to 21).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-900 transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {allCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold transition ${
                  category === cat
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-orange-200 hover:text-orange-700"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search adverts..."
              className="h-9 pl-8 text-xs rounded-xl border-slate-200"
            />
          </div>
        </div>

        {/* Advert Cards Grid */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((ad) => {
            const styling = ACCENT_STYLES[ad.accentColor || "orange"] || ACCENT_STYLES.orange;
            return (
              <div
                key={ad.id}
                className={`flex flex-col justify-between rounded-2xl border bg-gradient-to-b ${styling.bg} p-5 transition-all hover:shadow-md ${styling.border}`}
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge className={`border-0 text-xs font-bold py-0.5 px-2 ${styling.badgeBg}`}>
                      {ad.badge}
                    </Badge>
                    <span className="text-xs font-semibold text-slate-400 uppercase">
                      {ad.category}
                    </span>
                  </div>

                  <div>
                    <div className="text-xs font-semibold text-slate-500">{ad.sponsorName}</div>
                    <h3 className="mt-1 text-sm font-bold text-slate-950 leading-snug">
                      {ad.title}
                    </h3>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                    {ad.description}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-200/60 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-400">{ad.clicks || 0} visits</span>
                  {ad.linkUrl.startsWith("/") ? (
                    <Link href={ad.linkUrl}>
                      <button
                        type="button"
                        onClick={() => {
                          onAdvertClick(ad);
                          onClose();
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition shadow-xs hover:scale-105 cursor-pointer ${styling.btnBg}`}
                      >
                        <span>{ad.ctaText}</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </Link>
                  ) : (
                    <a
                      href={ad.linkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => onAdvertClick(ad)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition shadow-xs hover:scale-105 cursor-pointer ${styling.btnBg}`}
                    >
                      <span>{ad.ctaText}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div className="py-12 text-center text-xs text-slate-400">
            No adverts matched your search or category filter.
          </div>
        )}
      </div>
    </div>
  );
}
