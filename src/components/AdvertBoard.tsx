"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Advert, INITIAL_ADVERTS } from "@/types/adverts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ArrowRight,
  X,
  Search,
} from "lucide-react";
import { Link } from "wouter";

interface AdvertBoardProps {
  mode?: "dashboard" | "community" | "compact";
  className?: string;
  onOpenPage?: () => void;
}

const MINIMAL_CARD_STYLE = {
  border: "border-slate-200/90 hover:border-purple-300",
  bg: "bg-white",
  badgeBg: "bg-slate-100 text-slate-700",
  btnBg: "bg-slate-900 hover:bg-purple-700 text-white",
};

export function AdvertBoard({ mode = "dashboard", className = "", onOpenPage }: AdvertBoardProps) {
  const advertsQuery = trpc.adverts.list.useQuery();
  const clickMutation = trpc.adverts.click.useMutation();

  // Robust fallback: if loading, empty, or error, seamlessly display INITIAL_ADVERTS
  const adverts =
    advertsQuery.data && advertsQuery.data.length > 0 ? advertsQuery.data : INITIAL_ADVERTS;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAllModal, setShowAllModal] = useState(false);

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

  // --------------------------------------------------------------------------
  // COMMUNITY MODE: Minimalistic compact right-sidebar widget
  // --------------------------------------------------------------------------
  if (mode === "community") {
    const ad = adverts[currentIndex % total];

    return (
      <>
        <div
          className={`relative overflow-hidden rounded-2xl border bg-white p-5 transition-colors ${MINIMAL_CARD_STYLE.border} ${className}`}
        >
          {/* Header Bar */}
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <button
              type="button"
              onClick={() => (onOpenPage ? onOpenPage() : setShowAllModal(true))}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-900 transition hover:border-purple-300 hover:bg-purple-50/50 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-purple-600" />
              <span className="uppercase tracking-wider">TOOLS UPDATE</span>
              <span className="rounded-full bg-white border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                {total}
              </span>
            </button>

            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <span className="text-xs font-medium text-slate-500">
                {currentIndex + 1}/{total}
              </span>
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous advert"
                className="flex h-6 w-6 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next advert"
                className="flex h-6 w-6 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Ad Content */}
          <div className="pt-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge className={`border-0 text-xs font-semibold py-0.5 px-2 ${MINIMAL_CARD_STYLE.badgeBg}`}>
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
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${MINIMAL_CARD_STYLE.btnBg}`}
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
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${MINIMAL_CARD_STYLE.btnBg}`}
                >
                  <span>{ad.ctaText}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}

              <button
                type="button"
                onClick={() => (onOpenPage ? onOpenPage() : setShowAllModal(true))}
                className="text-xs font-semibold text-slate-500 hover:text-purple-700 transition cursor-pointer"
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
  // DASHBOARD MODE: Minimalistic multi-card carousel
  // --------------------------------------------------------------------------
  const visibleCardsCount = 3;
  const displayAdverts = Array.from({ length: Math.min(visibleCardsCount, total) }).map(
    (_, offset) => adverts[(currentIndex + offset) % total]
  );

  return (
    <>
      <div
        className={`relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 ${className}`}
      >
        {/* Top Control Bar */}
        <div className="flex flex-col items-center text-center sm:flex-row sm:items-center sm:text-left justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <button
                type="button"
                onClick={() => setShowAllModal(true)}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-900 transition hover:border-purple-300 hover:bg-purple-50/50 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5 text-purple-600" />
                <span className="uppercase tracking-wider">TOOLS UPDATE</span>
                <span className="rounded-full bg-white border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  {total} live
                </span>
              </button>
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              Official ecosystem deals, partner perks &amp; utility opportunities (Capacity: up to 21)
            </p>
          </div>

          <div className="flex items-center justify-center gap-2 self-center sm:self-auto">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAllModal(true)}
              className="h-8 rounded-full border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:border-purple-300 hover:text-purple-700 hover:bg-purple-50/40"
            >
              View all ({total})
            </Button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous adverts"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-purple-700 hover:border-purple-300 transition"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next adverts"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-purple-700 hover:border-purple-300 transition"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Adverts Grid / Carousel */}
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {displayAdverts.map((ad, idx) => (
            <div
              key={`${ad.id}-${idx}`}
              className={`group relative flex flex-col justify-between text-center sm:text-left rounded-2xl border bg-slate-50/40 p-5 transition-colors ${MINIMAL_CARD_STYLE.border}`}
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2">
                  <Badge className={`border-0 text-xs font-semibold py-0.5 px-2.5 ${MINIMAL_CARD_STYLE.badgeBg}`}>
                    {ad.badge}
                  </Badge>
                  <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                    {ad.category}
                  </span>
                </div>

                <div>
                  <div className="text-xs font-medium text-slate-500">{ad.sponsorName}</div>
                  <h3 className="mt-1 text-base font-bold text-slate-950 tracking-tight leading-snug group-hover:text-purple-800 transition-colors line-clamp-1">
                    {ad.title}
                  </h3>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                  {ad.tagline || ad.description}
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-200/70 flex flex-col sm:flex-row items-center justify-center sm:justify-between gap-2">
                <span className="text-xs font-medium text-slate-400">Verified Perk</span>
                {ad.linkUrl.startsWith("/") ? (
                  <Link href={ad.linkUrl}>
                    <button
                      type="button"
                      onClick={() => handleAdvertClick(ad)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${MINIMAL_CARD_STYLE.btnBg}`}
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
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${MINIMAL_CARD_STYLE.btnBg}`}
                  >
                    <span>{ad.ctaText}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          ))}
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
                  currentIndex % Math.min(total, 7) === i ? "w-6 bg-purple-600" : "w-1.5 bg-slate-300"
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
 * Dedicated full-page view for TOOLS UPDATE (accessible under Opportunity Radar)
 */
export function ToolsUpdatePage({
  embedded = false,
  className = "",
}: {
  embedded?: boolean;
  className?: string;
}) {
  const advertsQuery = trpc.adverts.list.useQuery();
  const clickMutation = trpc.adverts.click.useMutation();

  const adverts =
    advertsQuery.data && advertsQuery.data.length > 0 ? advertsQuery.data : INITIAL_ADVERTS;

  const handleAdvertClick = (advert: Advert) => {
    clickMutation.mutate({ id: advert.id });
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {!embedded && (
        <div className="rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-purple-200 bg-purple-50 text-purple-700">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-purple-700">
                    Opportunity Radar
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                    {adverts.length} live
                  </span>
                </div>
                <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 uppercase">
                  TOOLS UPDATE
                </h1>
                <p className="mt-1 text-sm text-slate-500 max-w-2xl">
                  Official ecosystem deals, partner perks, software tools &amp; utility opportunities curated under Opportunity Radar.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-7">
        {embedded && (
          <div className="mb-5 pb-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-slate-950 uppercase">
                TOOLS UPDATE
              </h2>
              <p className="text-xs text-slate-500">
                Official ecosystem deals, partner perks, software tools &amp; utility opportunities ({adverts.length} live).
              </p>
            </div>
          </div>
        )}
        <AdvertCatalogueContent adverts={adverts} onAdvertClick={handleAdvertClick} />
      </div>
    </div>
  );
}

/**
 * Shared filterable & searchable catalogue grid for Tools Update page and modal
 */
function AdvertCatalogueContent({
  adverts,
  onAdvertClick,
  onItemNavigate,
}: {
  adverts: Advert[];
  onAdvertClick: (ad: Advert) => void;
  onItemNavigate?: () => void;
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
    <>
      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {allCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                category === cat
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:border-purple-300 hover:text-purple-700"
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
            placeholder="Search tools & deals..."
            className="h-9 pl-8 text-xs rounded-xl border-slate-200"
          />
        </div>
      </div>

      {/* Advert Cards Grid */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((ad) => (
          <div
            key={ad.id}
            className={`flex flex-col justify-between rounded-2xl border bg-slate-50/40 p-5 transition-colors ${MINIMAL_CARD_STYLE.border}`}
          >
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge className={`border-0 text-xs font-semibold py-0.5 px-2 ${MINIMAL_CARD_STYLE.badgeBg}`}>
                  {ad.badge}
                </Badge>
                <span className="text-xs font-medium text-slate-400 uppercase">
                  {ad.category}
                </span>
              </div>

              <div>
                <div className="text-xs font-medium text-slate-500">{ad.sponsorName}</div>
                <h3 className="mt-1 text-sm font-bold text-slate-950 leading-snug">
                  {ad.title}
                </h3>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                {ad.description}
              </p>
            </div>

            <div className="mt-5 pt-3 border-t border-slate-200/70 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-400">{ad.clicks || 0} visits</span>
              {ad.linkUrl.startsWith("/") ? (
                <Link href={ad.linkUrl}>
                  <button
                    type="button"
                    onClick={() => {
                      onAdvertClick(ad);
                      onItemNavigate?.();
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${MINIMAL_CARD_STYLE.btnBg}`}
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
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${MINIMAL_CARD_STYLE.btnBg}`}
                >
                  <span>{ad.ctaText}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="py-12 text-center text-xs text-slate-400">
          No items matched your search or category filter.
        </div>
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
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-5 mb-5">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-purple-200 bg-purple-50 text-purple-700">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950 uppercase">
                  TOOLS UPDATE
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                  Ecosystem Perks &amp; Deals
                </span>
              </div>
              <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
                Browse verified partner perks, founder deals, software tools &amp; machine opportunities (Capacity: up to 21).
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

        <AdvertCatalogueContent
          adverts={adverts}
          onAdvertClick={onAdvertClick}
          onItemNavigate={onClose}
        />
      </div>
    </div>
  );
}
