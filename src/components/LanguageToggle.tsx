"use client";

import { useEffect, useRef, useState } from "react";
import {
  NIGERIAN_LANGUAGES,
  NigerianLanguage,
  useLanguage,
} from "@/contexts/LanguageContext";
import { Check, ChevronDown, Globe } from "lucide-react";
import { toast } from "sonner";

export function LanguageToggle({
  compact = false,
  className = "",
}: {
  compact?: boolean;
  className?: string;
}) {
  const { lang, setLang, languageInfo } = useLanguage();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  const handleSelect = (next: NigerianLanguage, label: string) => {
    setLang(next);
    setOpen(false);
    toast.success(`Language changed to ${label}`);
  };

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Select Nigerian language"
        title="Switch language (English, Pidgin, Yorùbá, Igbo, Hausa)"
        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-purple-300 hover:text-purple-800 transition cursor-pointer whitespace-nowrap"
      >
        <Globe className="h-3.5 w-3.5 text-purple-600 shrink-0" />
        <span>{compact ? languageInfo.shortCode : languageInfo.nativeLabel}</span>
        <ChevronDown
          className={`h-3 w-3 text-slate-400 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Nigerian Languages"
          className="absolute right-0 mt-2 w-52 rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-lg z-50"
        >
          <div className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Select Language
          </div>
          {NIGERIAN_LANGUAGES.map((option) => {
            const isSelected = option.code === lang;
            return (
              <button
                key={option.code}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => handleSelect(option.code, option.name)}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition cursor-pointer ${
                  isSelected
                    ? "bg-purple-50 text-purple-950 font-semibold"
                    : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate">{option.nativeLabel}</div>
                  {option.nativeLabel !== option.name && (
                    <div className="text-[11px] text-slate-400 font-normal truncate">
                      {option.name}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[10px] font-semibold text-slate-400">
                    {option.shortCode}
                  </span>
                  {isSelected && <Check className="h-3.5 w-3.5 text-purple-600" />}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
