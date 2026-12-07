"use client";

import { useState, useRef, useEffect } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import {
  ArrowRight,
  Bot,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  Compass,
  Gift,
  Handshake,
  Headphones,
  HelpCircle,
  Lightbulb,
  Maximize2,
  MessageCircle,
  Minimize2,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
  Wrench,
  X,
  Zap,
} from "lucide-react";

export interface ChatMessage {
  id: string;
  role: "assistant" | "user";
  text: string;
  actionDestination?: string;
  actionText?: string;
}

const KNOWLEDGE_RESPONSES: Record<string, { reply: string; actionDestination?: string; actionText?: string }> = {
  points_cap: {
    reply: "Points in the Techperty ecosystem are earned through active participation: daily logins (+5 pts), masterclasses (+20 pts), business readiness diagnostics (+25 pts), and community contributions. \n\n**Key Rule**: There is an annual maximum of 3,000 points. Only three member accounts can achieve the 3,000-point milestone within each programme year to recognize the highest-tier community champions. Points are non-cash loyalty recognitions audited on our ledger.",
    actionDestination: "missions",
    actionText: "Open Daily Mission Control",
  },
  utility_machines: {
    reply: "The **Opportunity Radar** currently features verified utility machinery co-ownership opportunities, such as Industrial Plastic Extruders and Agro-Produce Cold Storage Trikes. \n\nMembers can review estimated acquisition costs, required units, and operating models. You can express interest and pledge contribution units through secure Paystack checkout. (Note: These are operational co-ownership agreements administered by Rox Technologies, not passive securities.)",
    actionDestination: "opportunities",
    actionText: "Explore Opportunity Radar",
  },
  partner_perks: {
    reply: "As a verified Techperty member, you receive direct discounts from our ecosystem partners:\n\n• **Apex Cloud**: $1,500 in cloud VPS and PostgreSQL credits.\n• **Lagos Innovators Hub**: 25% off monthly desk passes and meeting rooms in VI & Yaba.\n• **Swiftlink Fiber**: ₦45,000 installation waiver and 15% off 100Mbps uncapped fiber.\n• **Elite Performance Gym**: 20% discount on annual fitness passes.\n• **LexCor Legal**: Free 45-min IP and CAC founder consultation.\n\nYou can generate an authenticated voucher pass with your unique QR code directly on the Partner Access Network.",
    actionDestination: "partners",
    actionText: "View Partner Access Network",
  },
  ai_classes: {
    reply: "We recommend starting with **'AI Tools Every Business Owner Should Know'** in our Learning Academy! \n\nIt is specifically designed for non-technical founders, operators, and entrepreneurs. It breaks down practical prompt systems, customer support automation, and workflow templates without needing coding experience.",
    actionDestination: "learn",
    actionText: "Go to Learning Academy",
  },
  collaborator: {
    reply: "Looking for a technical co-founder, developer, or growth marketer? Head to the **'Find a Collaborator' Project Board** inside the Community section! \n\nYou can broadcast what you are building, specify the skills you need and what you offer in return (equity, revenue share, or paid milestone), or browse active proposals from verified builders.",
    actionDestination: "collaborators",
    actionText: "Open Collaborator Board",
  },
  tiers: {
    reply: "Techperty offers four membership levels:\n\n• **Free**: Public discussions, public starter classes, basic member passport, and loyalty points.\n• **Standard (₦1,700/mo)**: Utility machine co-ownership opportunities, partner perks, 1.8% referral commissions, and advanced class archives.\n• **Pro (₦3,750/mo)**: Full AI learning library, mastermind sessions, equipment lending desk access, Grand Champion leaderboard eligibility, and priority partner perks.\n• **Lifetime (₦99,000 one-time)**: Pay once for life and unlock every Pro and platform feature forever with zero renewals.",
    actionDestination: "membership",
    actionText: "View Membership Plans",
  },
};

interface TechpertyGuideAssistantProps {
  user: any;
  onNavigate: (tab: string) => void;
  onOpenPassport?: () => void;
}

export function TechpertyGuideAssistant({
  user,
  onNavigate,
  onOpenPassport,
}: TechpertyGuideAssistantProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [inputMessage, setInputMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome_msg",
      role: "assistant",
      text: `Hello ${user?.name ? user.name.split(" ")[0] : "Builder"}! 👋 I am the **Techperty Guide AI Assistant**. \n\nI can help you navigate opportunities, explain the 3,000-point rewards cap, recommend courses, locate partner discounts, or connect you with technical collaborators. What would you like to explore today?`,
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  const handleSend = (text: string) => {
    if (!text.trim()) return;

    const userMsg: ChatMessage = {
      id: `usr_${Date.now()}`,
      role: "user",
      text: text.trim(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage("");
    setIsTyping(true);

    // Contextual matching
    setTimeout(() => {
      setIsTyping(false);
      const lower = text.toLowerCase();
      let matchedKey = "";

      if (lower.includes("point") || lower.includes("cap") || lower.includes("earn") || lower.includes("3000") || lower.includes("3,000") || lower.includes("rewards")) {
        matchedKey = "points_cap";
      } else if (lower.includes("machine") || lower.includes("utility") || lower.includes("co-own") || lower.includes("opportunity") || lower.includes("radar") || lower.includes("job") || lower.includes("grant")) {
        matchedKey = "utility_machines";
      } else if (lower.includes("partner") || lower.includes("discount") || lower.includes("cloud") || lower.includes("gym") || lower.includes("fiber") || lower.includes("perk")) {
        matchedKey = "partner_perks";
      } else if (lower.includes("class") || lower.includes("course") || lower.includes("learn") || lower.includes("ai tool") || lower.includes("academy")) {
        matchedKey = "ai_classes";
      } else if (lower.includes("co-founder") || lower.includes("collaborat") || lower.includes("team") || lower.includes("partner board") || lower.includes("developer")) {
        matchedKey = "collaborator";
      } else if (lower.includes("tier") || lower.includes("upgrade") || lower.includes("pro") || lower.includes("standard") || lower.includes("price") || lower.includes("paystack")) {
        matchedKey = "tiers";
      }

      const match = matchedKey ? KNOWLEDGE_RESPONSES[matchedKey] : null;

      const aiMsg: ChatMessage = match
        ? {
            id: `ai_${Date.now()}`,
            role: "assistant",
            text: match.reply,
            actionDestination: match.actionDestination,
            actionText: match.actionText,
          }
        : {
            id: `ai_${Date.now()}`,
            role: "assistant",
            text: `I understand you're asking about "${text}". \n\nAs your Techperty Guide, I can help you with:\n• **Opportunity Radar**: Finding founder grants, jobs, and utility machinery co-ownership.\n• **Daily Mission Control**: Completing tasks to earn points toward your 3,000 annual cap.\n• **Partner Perks**: Claiming discounts on cloud computing, fiber internet, and co-working spaces.\n• **Collaborator Board**: Finding technical co-founders and growth partners.\n\nWhich of these would you like to explore?`,
            actionDestination: "overview",
            actionText: "Return to Dashboard",
          };

      setMessages((prev) => [...prev, aiMsg]);
    }, 600);
  };

  const suggestedPrompts = [
    { label: "Points cap & rules", query: "How do I earn points towards the 3,000 annual cap?" },
    { label: "Active opportunities", query: "What opportunities and utility machines are currently active?" },
    { label: "Partner perks & discounts", query: "How do I redeem partner discounts on co-working and cloud?" },
    { label: "Find a co-founder", query: "How do I find a technical collaborator or co-founder?" },
    { label: "Recommended AI classes", query: "Recommend an AI class for non-technical business founders" },
  ];

  return (
    <>
      {/* Floating Trigger Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="fixed bottom-20 sm:bottom-6 right-5 z-40 group flex items-center gap-2.5 rounded-full bg-gradient-to-r from-purple-700 via-violet-700 to-indigo-800 p-3.5 sm:px-5 sm:py-3.5 text-white shadow-xl shadow-purple-900/30 transition-all hover:scale-105 hover:shadow-2xl hover:brightness-110 cursor-pointer"
        >
          <div className="relative">
            <Sparkles className="h-5 w-5 text-amber-300 animate-pulse" />
            <span className="absolute -top-1 -right-1 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-400" />
            </span>
          </div>
          <span className="hidden sm:inline font-bold text-xs tracking-wide">
            Techperty Guide
          </span>
        </button>
      )}

      {/* Interactive Guide Chat Window */}
      {isOpen && (
        <div className="fixed bottom-20 sm:bottom-6 right-4 sm:right-6 z-50 w-[95vw] sm:w-[420px] max-w-[440px] animate-in fade-in slide-in-from-bottom-5 duration-200">
          <Card className="overflow-hidden rounded-3xl border-purple-200/90 bg-white shadow-2xl flex flex-col h-[560px]">
            {/* Header */}
            <CardHeader className="bg-gradient-to-r from-[#1b0a38] via-[#2d125e] to-[#581c87] p-4 text-white flex flex-row items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-white">
                  <Bot className="h-5 w-5 text-cyan-300" />
                </div>
                <div>
                  <CardTitle className="text-sm font-bold text-white flex items-center gap-1.5">
                    Techperty Guide
                    <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs font-bold text-emerald-300 border border-emerald-400/30">
                      Online
                    </span>
                  </CardTitle>
                  <p className="text-xs text-purple-200">
                    Intelligent Assistant · Rox Technologies Ecosystem
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsOpen(false)}
                  className="h-8 w-8 rounded-full text-white/80 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>

            {/* Messages Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#e2d1f4]/50 text-xs">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-2.5 ${
                    msg.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  {msg.role === "assistant" && (
                    <Avatar className="h-7 w-7 shrink-0 rounded-xl border border-purple-200 bg-purple-100">
                      <AvatarFallback className="bg-purple-700 text-white font-bold text-xs">
                        AI
                      </AvatarFallback>
                    </Avatar>
                  )}

                  <div
                    className={`max-w-[85%] rounded-2xl p-3.5 leading-relaxed ${
                      msg.role === "user"
                        ? "bg-purple-700 text-white rounded-br-xs font-medium"
                        : "bg-white text-slate-800 border border-purple-100 shadow-xs rounded-tl-xs whitespace-pre-line"
                    }`}
                  >
                    {msg.text}

                    {/* Action Shortcut Button */}
                    {msg.actionDestination && (
                      <div className="mt-3 pt-2 border-t border-purple-100/60">
                        <Button
                          size="sm"
                          onClick={() => {
                            if (msg.actionDestination) {
                              onNavigate(msg.actionDestination);
                              toast.info(`Navigating to ${msg.actionText}...`);
                              setIsOpen(false);
                            }
                          }}
                          className="h-8 w-full rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-900 font-bold text-xs justify-between border border-purple-200"
                        >
                          <span>{msg.actionText || "View Section"}</span>
                          <ArrowRight className="h-3 w-3" />
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {isTyping && (
                <div className="flex items-center gap-2 text-xs text-purple-700 font-medium">
                  <div className="flex space-x-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-purple-600 animate-bounce" />
                    <span className="h-1.5 w-1.5 rounded-full bg-purple-600 animate-bounce [animation-delay:0.2s]" />
                    <span className="h-1.5 w-1.5 rounded-full bg-purple-600 animate-bounce [animation-delay:0.4s]" />
                  </div>
                  <span>Techperty Guide is formulating response...</span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Quick Suggested Prompts */}
            <div className="border-t border-purple-100 bg-white px-3 py-2 shrink-0">
              <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                {suggestedPrompts.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSend(p.query)}
                    className="whitespace-nowrap rounded-lg border border-purple-100 bg-purple-50/60 px-2.5 py-1 text-xs font-semibold text-purple-900 transition hover:bg-purple-100 cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend(inputMessage);
              }}
              className="border-t border-purple-100 bg-white p-3 flex gap-2 shrink-0"
            >
              <Input
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder="Ask about opportunities, missions, partner perks..."
                className="h-10 rounded-xl border-purple-100 text-xs focus:border-purple-300"
              />
              <Button
                type="submit"
                size="icon"
                disabled={!inputMessage.trim()}
                className="h-10 w-10 shrink-0 rounded-xl bg-purple-700 hover:bg-purple-800 text-white"
              >
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </Card>
        </div>
      )}
    </>
  );
}
