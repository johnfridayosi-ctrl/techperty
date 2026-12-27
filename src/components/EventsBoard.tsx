"use client";

import { useEffect, useRef, useState } from "react";
import { trpc } from "@/lib/trpc";
import { EventFlyer, INITIAL_EVENT_FLYERS, MAX_EVENTS_BOARD } from "@/types/events";
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  MapPin,
  Pause,
  Play,
} from "lucide-react";
import { Link } from "wouter";
import { useLanguage } from "@/contexts/LanguageContext";

function isSafeHref(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function EventsBoard({
  className = "",
  onNavigate,
}: {
  className?: string;
  onNavigate?: (tab: string) => void;
}) {
  const { tr } = useLanguage();
  const eventsQuery = trpc.events.list.useQuery();
  const clickMutation = trpc.events.click.useMutation();

  const rawEvents = eventsQuery.data as EventFlyer[] | undefined;
  const events = (
    rawEvents !== undefined ? rawEvents : INITIAL_EVENT_FLYERS
  ).slice(0, MAX_EVENTS_BOARD);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const stripRef = useRef<HTMLDivElement>(null);

  const total = events.length;
  const safeIndex = total > 0 ? activeIndex % total : 0;
  const current = total > 0 ? events[safeIndex] : null;

  // Automatic scrolling every 4.5 seconds unless paused or single event
  useEffect(() => {
    if (isPaused || total <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % total);
    }, 4500);
    return () => clearInterval(timer);
  }, [isPaused, total]);

  // Keep bottom thumbnail strip centered on the active event automatically
  useEffect(() => {
    const container = stripRef.current;
    if (!container) return;
    const activeChild = container.children[safeIndex] as HTMLElement | undefined;
    if (activeChild) {
      const targetLeft =
        activeChild.offsetLeft - container.clientWidth / 2 + activeChild.clientWidth / 2;
      container.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
    }
  }, [safeIndex]);

  const handleNext = () => {
    if (total === 0) return;
    setActiveIndex((prev) => (prev + 1) % total);
  };

  const handlePrev = () => {
    if (total === 0) return;
    setActiveIndex((prev) => (prev - 1 + total) % total);
  };

  const handleClick = (item: EventFlyer, e?: React.MouseEvent) => {
    clickMutation.mutate({ id: item.id });
    if (onNavigate && item.linkUrl?.startsWith("/workspace?tab=")) {
      const targetTab = new URL(item.linkUrl, "https://techperty.roxtech.org").searchParams.get("tab");
      if (targetTab) {
        e?.preventDefault();
        onNavigate(targetTab);
      }
    }
  };

  if (!current) {
    return (
      <div
        className={`rounded-2xl border border-slate-200/80 bg-white p-6 text-center ${className}`}
      >
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          {tr("Events Board")}
        </div>
        <p className="mt-2 text-sm text-slate-500">
          {tr("No active event flyers at the moment. Check back soon.")}
        </p>
      </div>
    );
  }

  const destination = isSafeHref(current.linkUrl) ? current.linkUrl.trim() : "/workspace?tab=classes";
  const isInternal = destination.startsWith("/");

  const renderFlyerMedia = (
    <div className="group relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100">
      <img
        src={current.flyerUrl}
        alt={current.title}
        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
      />
      <div className="pointer-events-none absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-slate-950/75 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
        <span>{tr("Open link")}</span>
        {isInternal ? <ArrowRight className="h-3 w-3" /> : <ExternalLink className="h-3 w-3" />}
      </div>
    </div>
  );

  return (
    <div
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className={`rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden ${className}`}
    >
      {/* Top Minimal Control Strip */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="relative flex h-2 w-2 shrink-0">
            {!isPaused && total > 1 && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75" />
            )}
            <span className="relative inline-flex rounded-full h-2 w-2 bg-purple-600" />
          </span>
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-700 truncate">
            {tr("Events Board")}
          </span>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 tabular-nums shrink-0">
            {safeIndex + 1} / {total}
          </span>
        </div>

        {total > 1 && (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              aria-label={isPaused ? "Resume auto-scroll" : "Pause auto-scroll"}
              title={isPaused ? "Resume auto-scroll" : "Pause auto-scroll"}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:border-purple-300 hover:text-purple-700 transition cursor-pointer"
            >
              {isPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
            </button>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous event"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:border-purple-300 hover:text-purple-700 transition cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next event"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:border-purple-300 hover:text-purple-700 transition cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Main Active Event Flyer & Details */}
      <div className="grid gap-5 p-5 sm:p-6 md:grid-cols-[1.18fr_1fr] md:items-center">
        {isInternal ? (
          <Link href={destination} onClick={(e: any) => handleClick(current, e)}>
            {renderFlyerMedia}
          </Link>
        ) : (
          <a
            href={destination}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => handleClick(current)}
            className="block"
          >
            {renderFlyerMedia}
          </a>
        )}

        <div className="flex flex-col items-center text-center md:items-start md:text-left justify-between space-y-4 min-w-0">
          <div className="space-y-2.5">
            {(current.eventDate || current.location) && (
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 text-[11px] font-medium">
                {current.eventDate && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 border border-purple-100 px-2.5 py-0.5 text-purple-800">
                    <CalendarDays className="h-3 w-3 shrink-0" />
                    <span>{current.eventDate}</span>
                  </span>
                )}
                {current.location && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-50 border border-slate-200/70 px-2.5 py-0.5 text-slate-600">
                    <MapPin className="h-3 w-3 shrink-0" />
                    <span>{current.location}</span>
                  </span>
                )}
              </div>
            )}

            <h2 className="text-lg sm:text-[21px] font-semibold tracking-[-0.02em] text-slate-950 leading-snug">
              {current.title}
            </h2>

            {current.subtitle && (
              <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                {current.subtitle}
              </p>
            )}
          </div>

          <div className="pt-1 flex flex-col sm:flex-row flex-wrap items-center justify-center sm:justify-between gap-3 w-full">
            {isInternal ? (
              <Link href={destination} onClick={(e: any) => handleClick(current, e)}>
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#160731] hover:bg-purple-900 px-5 py-2 text-xs font-semibold text-white transition cursor-pointer"
                >
                  <span>{current.ctaText || "Open Event"}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </Link>
            ) : (
              <a
                href={destination}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleClick(current)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#160731] hover:bg-purple-900 px-5 py-2 text-xs font-semibold text-white transition cursor-pointer"
              >
                <span>{current.ctaText || "Visit Website"}</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}

            {total > 1 && (
              <div className="flex items-center gap-1">
                {events.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={`Jump to event ${idx + 1}`}
                    onClick={() => setActiveIndex(idx)}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === safeIndex ? "w-5 bg-purple-600" : "w-1.5 bg-slate-200 hover:bg-slate-300"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Auto-Scrolling Event Thumbnails Strip (up to 10 events) */}
      {total > 1 && (
        <div
          ref={stripRef}
          className="flex items-center gap-2 overflow-x-auto border-t border-slate-100 bg-slate-50/60 px-5 py-3 scrollbar-none"
        >
          {events.map((item, idx) => {
            const isSelected = idx === safeIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`flex items-center gap-2.5 rounded-xl border px-2.5 py-1.5 text-left transition shrink-0 cursor-pointer ${
                  isSelected
                    ? "border-purple-300 bg-white ring-2 ring-purple-500/10 text-slate-950"
                    : "border-transparent bg-white/60 text-slate-600 hover:border-slate-200 hover:bg-white"
                }`}
              >
                <img
                  src={item.flyerUrl}
                  alt={item.title}
                  className="h-8 w-12 rounded-lg object-cover border border-slate-200/70 shrink-0"
                />
                <div className="max-w-[140px] min-w-0">
                  <div className="text-xs font-medium truncate">{item.title}</div>
                  {item.eventDate && (
                    <div className="text-[11px] text-slate-400 truncate">{item.eventDate}</div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
