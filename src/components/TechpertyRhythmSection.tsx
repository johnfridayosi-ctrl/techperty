"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Compass,
  Layers,
  MessageCircle,
  RefreshCw,
} from "lucide-react";
import { Link } from "wouter";
import { useLanguage } from "@/contexts/LanguageContext";

interface RhythmStep {
  number: string;
  title: string;
  description: string;
  platformFeature: string;
  platformDetail: string;
  href: string;
  icon: any;
  coords: { x: number; y: number };
}

const RHYTHM_STEPS: RhythmStep[] = [
  {
    number: "01",
    title: "Spot",
    description:
      "Identify real-world friction. What is the actual problem your business, your customers, or your community is facing right now?",
    platformFeature: "Opportunity Radar",
    platformDetail: "Market signals, member briefs & daily pain-point audits",
    href: "/workspace?tab=opportunities",
    icon: Compass,
    coords: { x: 180, y: 40 }, // Top (12 o'clock)
  },
  {
    number: "02",
    title: "Solve",
    description:
      "Build or source the fix. Use our AI learning library, templates, and partner perks to deploy a practical, tech-powered solution.",
    platformFeature: "Academy & Partner Perks",
    platformDetail: "AI courses, templates, tools update & verified discounts",
    href: "/workspace?tab=learn",
    icon: BookOpen,
    coords: { x: 320, y: 180 }, // Right (3 o'clock)
  },
  {
    number: "03",
    title: "Share",
    description:
      "Build in public. Post your wins, ask better questions, and get rapid feedback from a network of thoughtful operators doing the same work.",
    platformFeature: "Community & Collaborators",
    platformDetail: "Operator forum, peer feedback & co-builder matching",
    href: "/workspace?tab=community",
    icon: MessageCircle,
    coords: { x: 180, y: 320 }, // Bottom (6 o'clock)
  },
  {
    number: "04",
    title: "Scale",
    description:
      "Automate the workflow, expand your reach, or pool resources with the community to co-own income-generating assets.",
    platformFeature: "Utility Machines & Assets",
    platformDetail: "Workflow automation & asset-backed co-ownership",
    href: "/workspace?tab=machines",
    icon: Layers,
    coords: { x: 40, y: 180 }, // Left (9 o'clock)
  },
];

export function TechpertyRhythmSection() {
  const { tr } = useLanguage();
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % RHYTHM_STEPS.length);
    }, 3800);
    return () => clearInterval(timer);
  }, [paused]);

  const activeStep = RHYTHM_STEPS[activeIndex];

  return (
    <section
      id="how-it-works"
      className="border-y border-purple-100/80 bg-white/80"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="mx-auto max-w-7xl px-5 py-16 sm:py-20 lg:px-8">
        {/* Section Heading */}
        <div className="mx-auto lg:mx-0 max-w-3xl text-center lg:text-left">
          <div className="mb-3 flex items-center justify-center lg:justify-start gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-purple-700">
            <span className="h-1.5 w-1.5 rounded-full bg-purple-600" />
            <span>{tr("The Techperty Rhythm")}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.035em] text-slate-950 leading-tight">
            {tr("You don’t have to build alone.")}{" "}
            <span className="text-slate-500 font-normal">
              {tr("Follow the cycle that turns scattered ideas into compounding systems.")}
            </span>
          </h2>
        </div>

        {/* Visual Circular Loop + 4 Platform-Tied Step Cards */}
        <div className="mt-12 grid items-center gap-10 lg:grid-cols-[0.95fr_1.15fr] lg:gap-12">
          {/* Circular Infinite-Loop Flywheel */}
          <div className="mx-auto w-full max-w-[360px]">
            <div className="relative aspect-square w-full select-none">
              <svg
                viewBox="0 0 360 360"
                className="h-full w-full overflow-visible"
                aria-label="The Techperty Rhythm Flywheel: Spot, Solve, Share, Scale"
              >
                <defs>
                  <marker
                    id="rhythm-arrow"
                    viewBox="0 0 10 10"
                    refX="6"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#7c3aed" />
                  </marker>
                  <marker
                    id="rhythm-arrow-muted"
                    viewBox="0 0 10 10"
                    refX="6"
                    refY="5"
                    markerWidth="5"
                    markerHeight="5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#cbd5e1" />
                  </marker>
                </defs>

                {/* Outer subtle track */}
                <circle
                  cx="180"
                  cy="180"
                  r="140"
                  fill="none"
                  stroke="#ede9fe"
                  strokeWidth="2"
                />

                {/* 4 Directional Clockwise Arcs reinforcing continuous loop */}
                {[
                  { d: "M 222 46 A 140 140 0 0 1 314 138", step: 0 }, // 01 -> 02
                  { d: "M 314 222 A 140 140 0 0 1 222 314", step: 1 }, // 02 -> 03
                  { d: "M 138 314 A 140 140 0 0 1 46 222", step: 2 },  // 03 -> 04
                  { d: "M 46 138 A 140 140 0 0 1 138 46", step: 3 },   // 04 -> 01
                ].map((arc) => {
                  const isActiveArc = activeIndex === arc.step;
                  return (
                    <path
                      key={arc.step}
                      d={arc.d}
                      fill="none"
                      stroke={isActiveArc ? "#7c3aed" : "#cbd5e1"}
                      strokeWidth={isActiveArc ? "3" : "2"}
                      strokeDasharray={isActiveArc ? undefined : "5 5"}
                      strokeLinecap="round"
                      markerEnd={
                        isActiveArc ? "url(#rhythm-arrow)" : "url(#rhythm-arrow-muted)"
                      }
                      className="transition-all duration-300"
                    />
                  );
                })}

                {/* Inner subtle ring */}
                <circle
                  cx="180"
                  cy="180"
                  r="78"
                  fill="#faf8ff"
                  stroke="#e9d5ff"
                  strokeWidth="1.5"
                />
              </svg>

              {/* Center Hub: Compounding Momentum Indicator */}
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="flex h-[136px] w-[136px] flex-col items-center justify-center rounded-full bg-[#160731] p-4 text-center text-white border border-purple-900/60">
                  <RefreshCw className="h-4 w-4 text-purple-300 mb-1.5" />
                  <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-purple-300">
                    {tr("Compounding")}
                  </div>
                  <div className="mt-0.5 text-sm font-semibold tracking-tight text-white">
                    {activeStep.number} · {tr(activeStep.title)}
                  </div>
                  <div className="mt-1 text-[10px] text-purple-200/80 line-clamp-1">
                    {tr(activeStep.platformFeature)}
                  </div>
                </div>
              </div>

              {/* 4 Interactive Quadrant Nodes */}
              {RHYTHM_STEPS.map((step, idx) => {
                const Icon = step.icon;
                const isSelected = activeIndex === idx;
                // Position percentages based on 360x360 viewBox coords
                const leftPct = `${(step.coords.x / 360) * 100}%`;
                const topPct = `${(step.coords.y / 360) * 100}%`;

                return (
                  <button
                    key={step.number}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    style={{ left: leftPct, top: topPct }}
                    className={`group -translate-x-1/2 -translate-y-1/2 absolute flex flex-col items-center justify-center rounded-2xl border px-3 py-2 text-center transition-all duration-200 cursor-pointer min-w-[82px] ${
                      isSelected
                        ? "border-purple-600 bg-white ring-4 ring-purple-500/15 scale-105 z-10"
                        : "border-slate-200 bg-white/95 hover:border-purple-300 z-0"
                    }`}
                  >
                    <div className="flex items-center gap-1">
                      <Icon
                        className={`h-3.5 w-3.5 ${
                          isSelected ? "text-purple-700" : "text-slate-400 group-hover:text-purple-600"
                        }`}
                      />
                      <span
                        className={`text-[11px] font-bold tabular-nums ${
                          isSelected ? "text-purple-700" : "text-slate-400"
                        }`}
                      >
                        {step.number}
                      </span>
                    </div>
                    <span className="mt-0.5 text-xs font-semibold text-slate-950">
                      {tr(step.title)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4 Step Breakdown Cards Tied to Techperty Features */}
          <div className="grid gap-4 sm:grid-cols-2">
            {RHYTHM_STEPS.map((step, idx) => {
              const Icon = step.icon;
              const isSelected = activeIndex === idx;

              return (
                <div
                  key={step.number}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => setActiveIndex(idx)}
                  className={`group flex flex-col justify-between text-center sm:text-left rounded-2xl border p-5 transition-all duration-200 cursor-pointer ${
                    isSelected
                      ? "border-purple-300 bg-purple-50/40 ring-1 ring-purple-200"
                      : "border-slate-200/80 bg-white hover:border-purple-200"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-center sm:justify-between gap-2">
                      <span
                        className={`text-xs font-bold tracking-wider ${
                          isSelected ? "text-purple-700" : "text-slate-400"
                        }`}
                      >
                        {step.number}.
                      </span>
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-xl transition-colors ${
                          isSelected
                            ? "bg-purple-600 text-white"
                            : "bg-purple-50 text-purple-700"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                    </div>

                    <h3 className="mt-3 text-xl font-semibold tracking-tight text-slate-950">
                      {tr(step.title)}
                    </h3>

                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {tr(step.description)}
                    </p>
                  </div>

                  {/* Platform Feature Tie-in */}
                  <div className="mt-4 pt-3 border-t border-slate-200/70">
                    <Link
                      href={step.href}
                      onClick={(e) => e.stopPropagation()}
                      className="flex flex-col sm:flex-row items-center justify-center sm:justify-between gap-1.5 sm:gap-2 text-center sm:text-left group/link"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-purple-700 group-hover/link:text-purple-900 truncate">
                          {tr(step.platformFeature)}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {tr(step.platformDetail)}
                        </div>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover/link:text-purple-700 group-hover/link:translate-x-0.5 transition shrink-0" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
