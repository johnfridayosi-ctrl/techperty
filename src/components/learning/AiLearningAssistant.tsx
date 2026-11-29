"use client";

import React, { useState, useRef, useEffect } from "react";
import Image from "next/image";
import {
  Bot,
  Sparkles,
  Send,
  HelpCircle,
  BookOpen,
  Compass,
  CheckCircle2,
  Copy,
  Check,
  RefreshCw,
  X,
  Lightbulb,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";

interface AiLearningAssistantProps {
  courseTitle?: string;
  lessonTitle?: string;
  lessonContent?: string;
  isOpen?: boolean;
  onClose?: () => void;
  isEmbedded?: boolean;
}

interface Message {
  id: string;
  sender: "user" | "ai";
  text: string;
  mode?: "explain" | "qa" | "practice" | "path";
  timestamp: string;
}

export function AiLearningAssistant({
  courseTitle,
  lessonTitle,
  lessonContent,
  isOpen = true,
  onClose,
  isEmbedded = false,
}: AiLearningAssistantProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "intro-1",
      sender: "ai",
      text: `👋 Greetings! I am your **Rox AI Learning Tutor**. 
I'm here to help you master **${courseTitle || "our technology courses"}**.${
        lessonTitle ? ` Currently focusing on: *${lessonTitle}*.` : ""
      }

How would you like to level up today?
- 💡 **Explain Lesson:** Break down concepts into clear, real-world analogies.
- ❓ **Ask Questions:** Get technical clarifications or code assistance.
- 🎯 **Practice Drills:** Test your recall with interactive exercises.
- 🗺️ **Learning Path:** Get personalized recommendations for your career.`,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    },
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeMode, setActiveMode] = useState<"explain" | "qa" | "practice" | "path">("qa");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSendMessage = async (textToSend: string, modeOverride?: "explain" | "qa" | "practice" | "path") => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const mode = modeOverride || activeMode;

    const userMsg: Message = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: trimmed,
      mode,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/learning", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ai-assistant",
          courseTitle,
          lessonTitle,
          lessonContent,
          prompt: trimmed,
          mode,
        }),
      });

      const data = await res.json();
      if (data && data.success && data.answer) {
        const aiMsg: Message = {
          id: `ai-${Date.now()}`,
          sender: "ai",
          text: data.answer,
          mode,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        };
        setMessages((prev) => [...prev, aiMsg]);
      } else {
        toast.error(data?.error || "AI tutor encountered a momentary hiccup.");
      }
    } catch (err: any) {
      console.error("AI Assistant call failed:", err);
      toast.error("Could not connect to AI Learning Assistant.");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickAction = (mode: "explain" | "qa" | "practice" | "path", label: string) => {
    setActiveMode(mode);
    let prompt = "";
    if (mode === "explain") {
      prompt = `Please explain the key principles of "${lessonTitle || courseTitle || "this lesson"}" in simple, intuitive terms with an analogy and real-world example.`;
    } else if (mode === "practice") {
      prompt = `Generate a 2-question technical practice drill with multiple-choice options based on "${lessonTitle || courseTitle || "this lesson"}".`;
    } else if (mode === "path") {
      prompt = `What is the optimal sequence of courses I should follow to become a master in AI and software engineering?`;
    } else {
      prompt = `What are the common pitfalls developers or operators encounter when implementing ${lessonTitle || "these concepts"}?`;
    }
    handleSendMessage(prompt, mode);
  };

  const handleCopyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success("Copied to clipboard!");
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (!isOpen) return null;

  return (
    <div
      className={`flex flex-col bg-white overflow-hidden ${
        isEmbedded
          ? "h-[620px] rounded-3xl border border-slate-200/90 shadow-sm"
          : "fixed inset-y-0 right-0 z-50 w-full max-w-md sm:max-w-lg border-l border-slate-200 shadow-2xl"
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-sky-50/70 via-white to-blue-50/50 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-sky-500 to-blue-600 text-white shadow-sm shadow-sky-500/20">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold text-slate-900">Rox AI Learning Tutor</span>
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-sky-500" />
              </span>
            </div>
            <div className="text-[11px] text-slate-500 line-clamp-1">
              Context: {lessonTitle || courseTitle || "Active Academy Session"}
            </div>
          </div>
        </div>

        {onClose && (
          <Button variant="ghost" size="icon" onClick={onClose} className="rounded-xl h-8 w-8 text-slate-400 hover:text-slate-700">
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Quick Action Badges */}
      <div className="flex gap-2 border-b border-slate-100 bg-slate-50/60 p-2.5 overflow-x-auto text-xs">
        <button
          type="button"
          onClick={() => handleQuickAction("explain", "Explain")}
          className="flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-sky-200 bg-sky-50/80 px-3 py-1.5 font-medium text-sky-800 hover:bg-sky-100 transition"
        >
          <Lightbulb className="h-3.5 w-3.5 text-sky-600" />
          Explain Lesson
        </button>

        <button
          type="button"
          onClick={() => handleQuickAction("practice", "Practice")}
          className="flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-1.5 font-medium text-amber-800 hover:bg-amber-100 transition"
        >
          <CheckCircle2 className="h-3.5 w-3.5 text-amber-600" />
          Practice Drill
        </button>

        <button
          type="button"
          onClick={() => handleQuickAction("path", "Learning Path")}
          className="flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-purple-200 bg-purple-50/80 px-3 py-1.5 font-medium text-purple-800 hover:bg-purple-100 transition"
        >
          <Compass className="h-3.5 w-3.5 text-purple-600" />
          Learning Path
        </button>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-sm bg-slate-50/30">
        {messages.map((m) => {
          const isUser = m.sender === "user";
          return (
            <div key={m.id} className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}>
              <div
                className={`max-w-[88%] rounded-2xl p-4 shadow-xs ${
                  isUser
                    ? "bg-[#071b42] text-white rounded-br-xs"
                    : "bg-white border border-slate-200/80 text-slate-800 rounded-bl-xs"
                }`}
              >
                {!isUser && (
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2 mb-2 text-[11px] text-slate-400">
                    <span className="font-semibold text-sky-600 flex items-center gap-1">
                      <Sparkles className="h-3 w-3" /> Rox AI Tutor
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyText(m.id, m.text)}
                      className="hover:text-slate-600 flex items-center gap-1 text-[10px]"
                    >
                      {copiedId === m.id ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-500" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" /> Copy
                        </>
                      )}
                    </button>
                  </div>
                )}

                <div className="prose prose-sm max-w-none text-xs sm:text-sm leading-relaxed whitespace-pre-line">
                  {m.text}
                </div>
              </div>
              <span className="text-[10px] text-slate-400 mt-1 px-1">{m.timestamp}</span>
            </div>
          );
        })}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-sky-600 bg-sky-50 rounded-2xl p-3 w-fit border border-sky-100">
            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            <span>Rox AI Tutor is analyzing lesson curriculum...</span>
          </div>
        )}

        <div ref={scrollRef} />
      </div>

      {/* Input Tray */}
      <div className="border-t border-slate-200/80 bg-white p-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage(input);
          }}
          className="flex items-center gap-2"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything about this lesson or request an analogy..."
            className="h-10 text-xs sm:text-sm rounded-xl border-slate-200 focus-visible:ring-sky-500"
            disabled={loading}
          />
          <Button
            type="submit"
            disabled={loading || !input.trim()}
            className="h-10 w-10 shrink-0 rounded-xl bg-[#071b42] hover:bg-[#0b2554] text-white shadow-xs p-0 flex items-center justify-center"
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
