"use client";

import { Award, Compass, LayoutDashboard, MessageCircle, Target } from "lucide-react";

interface MobileBottomNavProps {
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  onOpenPassport?: () => void;
  unreadCount?: number;
}

export function MobileBottomNav({
  activeTab,
  onSelectTab,
  onOpenPassport,
}: MobileBottomNavProps) {
  const items = [
    {
      id: "overview",
      label: "Home",
      icon: LayoutDashboard,
      action: () => onSelectTab("overview"),
    },
    {
      id: "opportunities",
      label: "Radar",
      icon: Compass,
      badge: "2",
      action: () => onSelectTab("opportunities"),
    },
    {
      id: "missions",
      label: "Missions",
      icon: Target,
      action: () => onSelectTab("missions"),
    },
    {
      id: "community",
      label: "Community",
      icon: MessageCircle,
      action: () => onSelectTab("community"),
    },
    {
      id: "rewards",
      label: "Rewards",
      icon: Award,
      action: () => onSelectTab("rewards"),
    },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed bottom-0 inset-x-0 z-40 flex items-center justify-around border-t border-purple-100/90 bg-white/95 px-2 py-2 backdrop-blur-md shadow-[0_-4px_20px_rgba(45,18,94,0.06)] lg:hidden"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;

        return (
          <button
            key={item.id}
            type="button"
            onClick={item.action}
            className={`relative flex flex-col items-center justify-center flex-1 min-w-0 py-1 px-0.5 transition-all duration-150 active:scale-95 cursor-pointer ${
              isActive ? "text-purple-700 font-semibold" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <div className="relative">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-xl transition-all ${
                  isActive
                    ? "bg-purple-100/90 text-purple-700 shadow-xs"
                    : "text-slate-500"
                }`}
              >
                <Icon className="h-5 w-5" />
              </div>
              {item.badge && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-500 px-1 text-xs font-bold text-white shadow-xs">
                  {item.badge}
                </span>
              )}
            </div>
            <span className={`text-xs tracking-tight mt-0.5 truncate max-w-full ${isActive ? "font-bold text-purple-900" : "font-medium"}`}>
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
