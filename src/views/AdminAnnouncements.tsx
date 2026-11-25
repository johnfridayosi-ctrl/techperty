"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";
import { YouTubeEmbed, getYouTubeVideoId } from "@/components/YouTubeEmbed";
import {
  Bell,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Megaphone,
  Pin,
  Play,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Video,
  X,
} from "lucide-react";
import { toast } from "sonner";

const CATEGORIES = [
  "Platform Update",
  "Workshop",
  "Community News",
  "Live Event",
  "General",
  "System Notice",
];

export default function AdminAnnouncements() {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [category, setCategory] = useState("Platform Update");
  const [targetTier, setTargetTier] = useState<"all" | "free" | "standard" | "pro">("all");
  const [isPinned, setIsPinned] = useState(false);

  const utils = trpc.useUtils();
  const announcementsQuery = trpc.announcements.list.useQuery();
  const announcements = announcementsQuery.data || [];

  const createMutation = trpc.announcements.create.useMutation({
    onSuccess: () => {
      toast.success("Announcement published successfully!");
      setTitle("");
      setBody("");
      setYoutubeUrl("");
      setIsPinned(false);
      utils.announcements.list.invalidate();
    },
    onError: (err) => {
      toast.error(err.message || "Failed to publish announcement");
    },
  });

  const deleteMutation = trpc.announcements.delete.useMutation({
    onSuccess: () => {
      toast.success("Announcement deleted");
      utils.announcements.list.invalidate();
    },
    onError: (err) => {
      toast.error(err.message || "Failed to delete announcement");
    },
  });

  const togglePinMutation = trpc.announcements.togglePin.useMutation({
    onSuccess: (updated) => {
      toast.success(updated.isPinned ? "Announcement pinned to top" : "Announcement unpinned");
      utils.announcements.list.invalidate();
    },
    onError: (err) => {
      toast.error(err.message || "Failed to update pin state");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Please enter an announcement title");
      return;
    }
    if (!body.trim()) {
      toast.error("Please enter the announcement body text");
      return;
    }

    createMutation.mutate({
      title: title.trim(),
      body: body.trim(),
      youtubeUrl: youtubeUrl.trim() || undefined,
      category,
      targetTier,
      isPinned,
    });
  };

  const previewVideoId = getYouTubeVideoId(youtubeUrl);

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-orange-600">
            Official Broadcasts
          </div>
          <h2 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">
            Announcements & Video Broadcasts
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Publish text announcements and embed YouTube videos directly into member notifications.
            Members can watch videos in-place and read updates across web and mobile.
          </p>
        </div>
        <Badge className="border-0 bg-orange-50 text-orange-700 font-semibold px-3 py-1.5 text-sm">
          <Bell className="mr-1.5 h-4 w-4" />
          {announcements.length} Published
        </Badge>
      </div>

      <div className="grid gap-7 lg:grid-cols-[1.1fr_1.3fr]">
        {/* Creator Form */}
        <Card className="border-slate-200/80 shadow-sm h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Megaphone className="h-5 w-5 text-orange-600" />
              Post new announcement
            </CardTitle>
            <CardDescription>
              Write rich announcements with text, categories, and embedded YouTube videos.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-1.5">
                <Label htmlFor="ann-title" className="text-xs font-semibold text-slate-700">
                  Announcement Title *
                </Label>
                <Input
                  id="ann-title"
                  placeholder="e.g. Practical AI Masterclass: Automating Customer Workflows"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="rounded-xl border-slate-200 text-sm"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="ann-category" className="text-xs font-semibold text-slate-700">
                    Category
                  </Label>
                  <select
                    id="ann-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 shadow-sm focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ann-tier" className="text-xs font-semibold text-slate-700">
                    Target Tier
                  </Label>
                  <select
                    id="ann-tier"
                    value={targetTier}
                    onChange={(e) => setTargetTier(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 shadow-sm focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
                  >
                    <option value="all">All Members (Public)</option>
                    <option value="free">Free Tier Only</option>
                    <option value="standard">Standard Tier Only</option>
                    <option value="pro">Pro Tier Only</option>
                  </select>
                </div>
              </div>

              {/* YouTube Link Field */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="ann-youtube" className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <Video className="h-3.5 w-3.5 text-red-600" />
                    YouTube Video Link (Optional embedding)
                  </Label>
                  {previewVideoId && (
                    <span className="flex items-center gap-1 text-[11px] font-medium text-emerald-600">
                      <CheckCircle2 className="h-3 w-3" /> Valid YouTube link
                    </span>
                  )}
                </div>
                <Input
                  id="ann-youtube"
                  type="url"
                  placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                  value={youtubeUrl}
                  onChange={(e) => setYoutubeUrl(e.target.value)}
                  className="rounded-xl border-slate-200 text-xs"
                />
                <p className="text-[11px] text-slate-400">
                  Paste any YouTube URL or Shorts link. It will automatically render as an embedded player on the notifications page.
                </p>

                {/* Live YouTube Embed Preview */}
                {youtubeUrl.trim() && (
                  <div className="mt-3 rounded-2xl border border-orange-200 bg-orange-50/40 p-3">
                    <div className="mb-2 text-xs font-semibold text-orange-950 flex items-center gap-1.5">
                      <Play className="h-3.5 w-3.5 fill-current text-red-600" />
                      Live Video Player Preview:
                    </div>
                    {previewVideoId ? (
                      <YouTubeEmbed url={youtubeUrl} />
                    ) : (
                      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                        Please enter a valid YouTube URL (e.g. <code>https://youtube.com/watch?v=...</code> or <code>https://youtu.be/...</code>)
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Message Body Field */}
              <div className="space-y-1.5">
                <Label htmlFor="ann-body" className="text-xs font-semibold text-slate-700">
                  Announcement Message Text *
                </Label>
                <Textarea
                  id="ann-body"
                  rows={5}
                  placeholder="Write announcement details, key takeaways, links, or instructions for members..."
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="rounded-xl border-slate-200 text-sm leading-relaxed"
                  required
                />
              </div>

              {/* Pin Checkbox */}
              <div className="flex items-center space-x-2 rounded-xl border border-slate-200/80 bg-slate-50 p-3">
                <Checkbox
                  id="ann-pin"
                  checked={isPinned}
                  onCheckedChange={(checked) => setIsPinned(Boolean(checked))}
                />
                <label
                  htmlFor="ann-pin"
                  className="text-xs font-medium leading-none text-slate-700 cursor-pointer"
                >
                  Pin this announcement to the top of member notifications
                </label>
              </div>

              <Button
                type="submit"
                disabled={createMutation.isPending}
                className="w-full rounded-full bg-gradient-to-r from-purple-600 to-violet-600 font-semibold text-white hover:from-purple-700 hover:to-violet-700 shadow-md shadow-purple-200"
              >
                {createMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Publishing broadcast...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    Publish Announcement
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Existing Announcements List */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-950">Broadcast History</h3>
            <span className="text-xs text-slate-400">
              Sorted by pinned first, then newest
            </span>
          </div>

          {announcementsQuery.isLoading ? (
            <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white p-12 text-slate-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-orange-500" />
              Loading announcements...
            </div>
          ) : announcements.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">
              <Megaphone className="mx-auto h-8 w-8 text-slate-400 mb-2" />
              <p className="font-medium text-slate-700">No announcements yet</p>
              <p className="mt-1 text-xs text-slate-400">
                Use the form on the left to post the first community announcement.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {announcements.map((ann) => (
                <Card
                  key={ann.id}
                  className={`border-slate-200/80 shadow-sm transition hover:shadow-md ${
                    ann.isPinned ? "border-amber-300/80 bg-amber-50/20 ring-1 ring-amber-300/40" : ""
                  }`}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {ann.isPinned && (
                            <Badge className="border-0 bg-amber-100 text-amber-800 font-semibold text-[10px]">
                              <Pin className="mr-1 h-3 w-3" /> Pinned
                            </Badge>
                          )}
                          <Badge
                            variant="outline"
                            className="border-slate-200 text-slate-700 text-[10px]"
                          >
                            {ann.category}
                          </Badge>
                          {ann.targetTier !== "all" && (
                            <Badge className="border-0 bg-blue-100 text-blue-800 text-[10px] capitalize">
                              {ann.targetTier} tier
                            </Badge>
                          )}
                        </div>
                        <CardTitle className="text-base font-bold text-slate-900 leading-snug">
                          {ann.title}
                        </CardTitle>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => togglePinMutation.mutate({ id: ann.id })}
                          title={ann.isPinned ? "Unpin announcement" : "Pin to top"}
                          className="h-8 w-8 p-0 text-slate-400 hover:text-amber-600"
                        >
                          <Pin className={`h-4 w-4 ${ann.isPinned ? "fill-amber-500 text-amber-600" : ""}`} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            if (confirm(`Are you sure you want to delete "${ann.title}"?`)) {
                              deleteMutation.mutate({ id: ann.id });
                            }
                          }}
                          title="Delete announcement"
                          className="h-8 w-8 p-0 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    <CardDescription className="text-xs text-slate-400">
                      Posted by {ann.authorName} · {new Date(ann.createdAt).toLocaleDateString("en-NG", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-3.5 pt-0">
                    <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                      {ann.body}
                    </p>

                    {ann.youtubeUrl && (
                      <div className="pt-2">
                        <YouTubeEmbed url={ann.youtubeUrl} title={ann.title} />
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
