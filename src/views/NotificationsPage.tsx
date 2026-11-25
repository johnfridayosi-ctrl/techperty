"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { YouTubeEmbed } from "@/components/YouTubeEmbed";
import { trpc } from "@/lib/trpc";
import {
  Bell,
  CheckCircle2,
  Clock,
  Compass,
  ExternalLink,
  Filter,
  GraduationCap,
  Info,
  Loader2,
  Megaphone,
  Pin,
  Play,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";

export function NotificationsPage({
  user,
  demoMode,
  onNavigate,
}: {
  user?: any;
  demoMode: boolean;
  onNavigate: (id: string) => void;
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const announcementsQuery = trpc.announcements.list.useQuery();
  const announcements = announcementsQuery.data || [];

  const memberHomeQuery = trpc.member.home.useQuery(undefined, { enabled: !demoMode });
  const personalNotifications = memberHomeQuery.data?.notifications || [];

  const categories = [
    "All",
    "Platform Update",
    "Workshop",
    "Community News",
    ...(personalNotifications.length > 0 ? ["Account Alerts"] : []),
  ];

  const filteredAnnouncements = announcements.filter((ann) => {
    if (selectedCategory === "All") return true;
    if (selectedCategory === "Account Alerts") return false;
    return ann.category.toLowerCase() === selectedCategory.toLowerCase();
  });

  const showPersonalAlerts = selectedCategory === "All" || selectedCategory === "Account Alerts";

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-orange-600 flex items-center gap-1.5">
            <Bell className="h-3.5 w-3.5" />
            Official Member Desk
          </div>
          <h1 className="mt-1 text-3xl font-semibold tracking-[-0.04em] text-slate-950 sm:text-4xl">
            Notifications & Announcements
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Official broadcasts, ecosystem releases, live video tutorials, and your personal community activity alerts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge className="border-0 bg-orange-100 px-3 py-1.5 text-xs font-bold text-orange-800">
            <Megaphone className="mr-1.5 h-3.5 w-3.5" />
            {announcements.length} Official Broadcasts
          </Badge>
          {!demoMode && personalNotifications.length > 0 && (
            <Badge className="border-0 bg-blue-100 px-3 py-1.5 text-xs font-bold text-blue-800">
              <Zap className="mr-1.5 h-3.5 w-3.5" />
              {personalNotifications.length} Alerts
            </Badge>
          )}
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200/80 pb-4">
        <span className="text-xs font-semibold text-slate-400 mr-1 flex items-center gap-1">
          <Filter className="h-3.5 w-3.5" /> Filter:
        </span>
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              selectedCategory === cat
                ? "bg-slate-950 text-white shadow-sm"
                : "bg-white text-slate-600 border border-slate-200 hover:border-orange-200 hover:text-orange-700"
            }`}
          >
            {cat}
            {cat === "Account Alerts" && (
              <span className="ml-1.5 rounded-full bg-blue-500 px-1.5 py-0.2 text-[10px] text-white">
                {personalNotifications.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Announcements Feed */}
      {announcementsQuery.isLoading ? (
        <div className="flex items-center justify-center rounded-3xl border border-slate-200 bg-white p-16 text-slate-500">
          <Loader2 className="mr-2 h-6 w-6 animate-spin text-orange-500" />
          Loading announcements...
        </div>
      ) : (
        <div className="space-y-6">
          {/* Official Broadcasts List */}
          {filteredAnnouncements.map((ann) => (
            <Card
              key={ann.id}
              className={`overflow-hidden border-slate-200/90 shadow-sm transition hover:shadow-md ${
                ann.isPinned
                  ? "border-amber-300 bg-gradient-to-b from-amber-50/30 to-white ring-1 ring-amber-300/50"
                  : "bg-white"
              }`}
            >
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {ann.isPinned && (
                      <Badge className="border-0 bg-amber-500 text-white font-bold text-xs shadow-sm">
                        <Pin className="mr-1 h-3 w-3 fill-current" /> Pinned Announcement
                      </Badge>
                    )}
                    <Badge
                      variant="outline"
                      className="border-slate-300 font-semibold text-slate-700 text-xs"
                    >
                      {ann.category}
                    </Badge>
                    {ann.targetTier && ann.targetTier !== "all" && (
                      <Badge className="border-0 bg-blue-100 text-blue-800 text-xs font-semibold capitalize">
                        {ann.targetTier} Tier
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
                    <Clock className="h-3.5 w-3.5" />
                    {new Date(ann.createdAt).toLocaleDateString("en-NG", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                </div>

                <div className="pt-2">
                  <CardTitle className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl leading-snug">
                    {ann.title}
                  </CardTitle>
                  <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500">
                    <span className="flex items-center gap-1 font-semibold text-slate-700">
                      <ShieldCheck className="h-3.5 w-3.5 text-orange-600" />
                      {ann.authorName}
                    </span>
                    <span>•</span>
                    <span className="text-slate-400">{ann.authorRole}</span>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4 pt-1">
                {/* Announcement Text */}
                <div className="prose prose-slate max-w-none text-sm leading-relaxed text-slate-700 whitespace-pre-line font-normal">
                  {ann.body}
                </div>

                {/* Embedded YouTube Player if attached */}
                {ann.youtubeUrl && (
                  <div className="pt-3">
                    <YouTubeEmbed url={ann.youtubeUrl} title={ann.title} />
                  </div>
                )}
              </CardContent>
            </Card>
          ))}

          {/* Account Alerts (if active user and not filtered out) */}
          {showPersonalAlerts && personalNotifications.length > 0 && (
            <div className="mt-10 space-y-4">
              <div className="flex items-center justify-between border-t border-slate-200/80 pt-8">
                <h2 className="text-lg font-bold text-slate-950 flex items-center gap-2">
                  <Zap className="h-4 w-4 text-orange-600" />
                  Your Account Activity
                </h2>
                <span className="text-xs text-slate-400">Recent direct notifications</span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {personalNotifications.map((notif: any) => (
                  <div
                    key={notif.id}
                    className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm"
                  >
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                      <CheckCircle2 className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-slate-900">{notif.title}</div>
                      <p className="mt-1 text-xs text-slate-600 leading-relaxed">{notif.body}</p>
                      <div className="mt-2 text-[10px] text-slate-400">
                        {new Date(notif.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Empty State */}
          {filteredAnnouncements.length === 0 && (!showPersonalAlerts || personalNotifications.length === 0) && (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-16 text-center text-slate-500">
              <Bell className="mx-auto h-10 w-10 text-slate-300 mb-3" />
              <p className="text-lg font-semibold text-slate-700">No announcements in this category</p>
              <p className="mt-1 text-xs text-slate-400">
                Check back soon or select "All" to view all community updates.
              </p>
              <Button
                variant="outline"
                className="mt-4 rounded-full border-slate-300"
                onClick={() => setSelectedCategory("All")}
              >
                Show all broadcasts
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Footer Support Card */}
      <Card className="border-0 bg-gradient-to-r from-slate-900 to-[#071b42] text-white shadow-xl">
        <CardContent className="flex flex-col items-start justify-between gap-6 p-6 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <h3 className="text-base font-semibold">Have a question regarding an announcement?</h3>
            <p className="text-xs text-blue-200">
              Our official admin desk is accessible via WhatsApp, email, or direct contact ticket.
            </p>
          </div>
          <Button
            onClick={() => onNavigate("contact")}
            className="rounded-full bg-gradient-to-r from-purple-600 to-violet-600 text-xs font-semibold text-white hover:from-purple-700 hover:to-violet-700 shrink-0 shadow-md shadow-purple-500/20"
          >
            Contact Admin Desk
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
