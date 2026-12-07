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
  Image as ImageIcon,
  Edit,
  Newspaper,
  BookOpen,
  Clock,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { Announcement } from "@/actions/announcements";

const CATEGORIES = [
  "Community News",
  "Tech Insights",
  "Platform Update",
  "Workshop",
  "Member Spotlight",
  "Live Event",
  "General",
];

const PRESET_IMAGES = [
  { label: "Founders / Workspace", url: "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1200&q=80" },
  { label: "Hardware & Machines", url: "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1200&q=80" },
  { label: "Software & Builders", url: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80" },
  { label: "Fintech & Treasury", url: "https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&w=1200&q=80" },
  { label: "Presentation & Stage", url: "https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=1200&q=80" },
];

export default function AdminAnnouncements() {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [body, setBody] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [category, setCategory] = useState("Community News");
  const [targetTier, setTargetTier] = useState<"all" | "free" | "standard" | "pro" | "lifetime">("all");
  const [authorName, setAuthorName] = useState("Rox Editorial Desk");
  const [authorRole, setAuthorRole] = useState("Ecosystem Operations");
  const [readTime, setReadTime] = useState("3 min read");
  const [isPinned, setIsPinned] = useState(false);

  const utils = trpc.useUtils();
  const announcementsQuery = trpc.announcements.list.useQuery();
  const announcements: Announcement[] = announcementsQuery.data || [];

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setSummary("");
    setBody("");
    setImageUrl("");
    setYoutubeUrl("");
    setCategory("Community News");
    setTargetTier("all");
    setAuthorName("Rox Editorial Desk");
    setAuthorRole("Ecosystem Operations");
    setReadTime("3 min read");
    setIsPinned(false);
  };

  const createMutation = trpc.announcements.create.useMutation({
    onSuccess: () => {
      toast.success("Community news story published successfully!");
      resetForm();
      utils.announcements.list.invalidate();
    },
    onError: (err) => {
      toast.error(err.message || "Failed to publish news story");
    },
  });

  const updateMutation = trpc.announcements.update.useMutation({
    onSuccess: () => {
      toast.success("News story updated successfully!");
      resetForm();
      utils.announcements.list.invalidate();
    },
    onError: (err) => {
      toast.error(err.message || "Failed to update story");
    },
  });

  const deleteMutation = trpc.announcements.delete.useMutation({
    onSuccess: () => {
      toast.success("Article deleted");
      utils.announcements.list.invalidate();
    },
    onError: (err) => {
      toast.error(err.message || "Failed to delete article");
    },
  });

  const togglePinMutation = trpc.announcements.togglePin.useMutation({
    onSuccess: (updated) => {
      toast.success(updated.isPinned ? "Article pinned as Featured Story" : "Article unpinned");
      utils.announcements.list.invalidate();
    },
    onError: (err) => {
      toast.error(err.message || "Failed to update pin state");
    },
  });

  const handleEdit = (ann: Announcement) => {
    setEditingId(ann.id);
    setTitle(ann.title);
    setSummary(ann.summary || "");
    setBody(ann.body);
    setImageUrl(ann.imageUrl || "");
    setYoutubeUrl(ann.youtubeUrl || "");
    setCategory(ann.category || "Community News");
    setTargetTier(ann.targetTier || "all");
    setAuthorName(ann.authorName || "Rox Editorial Desk");
    setAuthorRole(ann.authorRole || "Administrator");
    setReadTime(ann.readTime || "3 min read");
    setIsPinned(Boolean(ann.isPinned));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Please enter an article title");
      return;
    }
    if (!body.trim()) {
      toast.error("Please enter the article body text");
      return;
    }

    if (editingId) {
      updateMutation.mutate({
        id: editingId,
        title: title.trim(),
        summary: summary.trim() || undefined,
        body: body.trim(),
        imageUrl: imageUrl.trim() || undefined,
        youtubeUrl: youtubeUrl.trim() || undefined,
        category,
        targetTier,
        authorName: authorName.trim() || undefined,
        authorRole: authorRole.trim() || undefined,
        readTime: readTime.trim() || undefined,
        isPinned,
      });
    } else {
      createMutation.mutate({
        title: title.trim(),
        summary: summary.trim() || undefined,
        body: body.trim(),
        imageUrl: imageUrl.trim() || undefined,
        youtubeUrl: youtubeUrl.trim() || undefined,
        category,
        targetTier,
        authorName: authorName.trim() || undefined,
        authorRole: authorRole.trim() || undefined,
        readTime: readTime.trim() || undefined,
        isPinned,
      });
    }
  };

  const previewVideoId = getYouTubeVideoId(youtubeUrl);
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-purple-700">
            Ecosystem Publication Desk
          </div>
          <h2 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">
            Community News & Blogsite Manager
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Publish rich news stories, technical insights, founder spotlights, and video broadcasts that display on the dashboard newsfeed.
          </p>
        </div>
        <Badge className="border-0 bg-purple-100 text-purple-800 font-semibold px-3 py-1.5 text-sm">
          <Newspaper className="mr-1.5 h-4 w-4" />
          {announcements.length} Published Articles
        </Badge>
      </div>

      <div className="grid gap-7 lg:grid-cols-[1.1fr_1.3fr]">
        {/* Creator / Editor Form */}
        <Card className="border-slate-200/80 shadow-sm h-fit">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Newspaper className="h-5 w-5 text-purple-700" />
                {editingId ? "Edit Community News Article" : "Write & Publish News Story"}
              </CardTitle>
              {editingId && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={resetForm}
                  className="text-xs text-slate-500 hover:text-slate-800"
                >
                  Cancel Edit
                </Button>
              )}
            </div>
            <CardDescription>
              Stories published here will appear on the dashboard blog section.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Title */}
              <div className="space-y-1.5">
                <Label htmlFor="news-title" className="text-xs font-semibold text-slate-700">
                  Article Title *
                </Label>
                <Input
                  id="news-title"
                  placeholder="e.g. The 2026 Rox Tech Roadmap: Empowering Founders"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="rounded-xl border-slate-200 text-sm"
                  required
                />
              </div>

              {/* Category & Tier */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="news-category" className="text-xs font-semibold text-slate-700">
                    Category
                  </Label>
                  <select
                    id="news-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 shadow-xs focus:border-purple-500 focus:outline-hidden"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="news-tier" className="text-xs font-semibold text-slate-700">
                    Target Tier
                  </Label>
                  <select
                    id="news-tier"
                    value={targetTier}
                    onChange={(e) => setTargetTier(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 shadow-xs focus:border-purple-500 focus:outline-hidden"
                  >
                    <option value="all">All Members (Public)</option>
                    <option value="free">Free Tier Only</option>
                    <option value="standard">Standard Tier Only</option>
                    <option value="pro">Pro Tier Only</option>
                    <option value="lifetime">Lifetime Tier Only</option>
                  </select>
                </div>
              </div>

              {/* Summary / Excerpt */}
              <div className="space-y-1.5">
                <Label htmlFor="news-summary" className="text-xs font-semibold text-slate-700">
                  Excerpt / Lead Summary (1–2 sentences)
                </Label>
                <Input
                  id="news-summary"
                  placeholder="Short engaging hook that appears on the blog preview card..."
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="rounded-xl border-slate-200 text-xs"
                />
              </div>

              {/* Cover Image URL */}
              <div className="space-y-2">
                <Label htmlFor="news-image" className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <ImageIcon className="h-3.5 w-3.5 text-purple-600" />
                  Cover Image URL
                </Label>
                <Input
                  id="news-image"
                  type="url"
                  placeholder="https://images.unsplash.com/photo-..."
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="rounded-xl border-slate-200 text-xs"
                />
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-xs text-slate-400 font-medium mr-1">Quick pick:</span>
                  {PRESET_IMAGES.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setImageUrl(preset.url)}
                      className="rounded-md border border-purple-200 bg-purple-50/70 px-2 py-0.5 text-xs font-medium text-purple-800 hover:bg-purple-100 transition cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                {imageUrl && (
                  <div className="mt-2 aspect-video max-h-32 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                    <img src={imageUrl} alt="Cover preview" className="h-full w-full object-cover" />
                  </div>
                )}
              </div>

              {/* Optional YouTube Video */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="news-youtube" className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <Video className="h-3.5 w-3.5 text-red-600" />
                    Embedded YouTube Video (Optional)
                  </Label>
                  {previewVideoId && (
                    <span className="text-xs font-medium text-emerald-600 flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" /> Valid Link
                    </span>
                  )}
                </div>
                <Input
                  id="news-youtube"
                  type="url"
                  placeholder="https://www.youtube.com/watch?v=..."
                  value={youtubeUrl}
                  onChange={(e) => setYoutubeUrl(e.target.value)}
                  className="rounded-xl border-slate-200 text-xs"
                />
              </div>

              {/* Author & Read Time */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-slate-700">Author Name</Label>
                  <Input
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    className="h-8 rounded-lg text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-slate-700">Author Role</Label>
                  <Input
                    value={authorRole}
                    onChange={(e) => setAuthorRole(e.target.value)}
                    className="h-8 rounded-lg text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-slate-700">Read Time</Label>
                  <Input
                    value={readTime}
                    onChange={(e) => setReadTime(e.target.value)}
                    className="h-8 rounded-lg text-xs"
                  />
                </div>
              </div>

              {/* Message Body Field */}
              <div className="space-y-1.5">
                <Label htmlFor="news-body" className="text-xs font-semibold text-slate-700">
                  Full Story Body Text * (Supports multi-line paragraphs)
                </Label>
                <Textarea
                  id="news-body"
                  rows={6}
                  placeholder="Write the full news story, background, insights, quotes, and takeaways..."
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="rounded-xl border-slate-200 text-sm leading-relaxed"
                  required
                />
              </div>

              {/* Pin Checkbox */}
              <div className="flex items-center space-x-2 rounded-xl border border-purple-100 bg-purple-50/40 p-3">
                <Checkbox
                  id="news-pin"
                  checked={isPinned}
                  onCheckedChange={(checked) => setIsPinned(Boolean(checked))}
                />
                <label
                  htmlFor="news-pin"
                  className="text-xs font-semibold leading-none text-purple-950 cursor-pointer"
                >
                  Feature this article at the top of the Community News blog section
                </label>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 rounded-xl bg-purple-700 hover:bg-purple-800 font-semibold text-white shadow-md shadow-purple-600/20 h-10"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving article...
                    </>
                  ) : editingId ? (
                    <>
                      <CheckCircle2 className="mr-2 h-4 w-4" />
                      Save & Update Story
                    </>
                  ) : (
                    <>
                      <Send className="mr-2 h-4 w-4" />
                      Publish to Community News
                    </>
                  )}
                </Button>
                {editingId && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetForm}
                    className="rounded-xl h-10 text-xs"
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Existing Articles List */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-950">Published Stories</h3>
            <span className="text-xs text-slate-400">
              Sorted by pinned first, then newest
            </span>
          </div>

          {announcementsQuery.isLoading ? (
            <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white p-12 text-slate-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-purple-600" />
              Loading stories...
            </div>
          ) : announcements.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">
              <Newspaper className="mx-auto h-8 w-8 text-slate-400 mb-2" />
              <p className="font-medium text-slate-700">No articles published yet</p>
              <p className="mt-1 text-xs text-slate-400">
                Use the form on the left to publish the first story to the Community News section.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {announcements.map((ann) => (
                <Card
                  key={ann.id}
                  className={`border-slate-200/80 shadow-xs transition hover:shadow-md ${
                    ann.isPinned ? "border-amber-300 bg-amber-50/20 ring-1 ring-amber-300/40" : ""
                  }`}
                >
                  <CardHeader className="p-4 pb-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {ann.isPinned && (
                            <Badge className="border-0 bg-amber-100 text-amber-800 font-semibold text-xs px-2 py-0.5">
                              <Pin className="mr-1 h-3 w-3" /> Featured Story
                            </Badge>
                          )}
                          <Badge
                            variant="outline"
                            className="border-purple-200 text-purple-800 text-xs font-semibold px-2 py-0.5"
                          >
                            {ann.category}
                          </Badge>
                          {ann.readTime && (
                            <span className="text-xs text-slate-400">{ann.readTime}</span>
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
                          onClick={() => handleEdit(ann)}
                          title="Edit article"
                          className="h-8 w-8 p-0 text-slate-400 hover:text-purple-600"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => togglePinMutation.mutate({ id: ann.id })}
                          title={ann.isPinned ? "Unpin featured story" : "Pin as featured story"}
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
                          title="Delete article"
                          className="h-8 w-8 p-0 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    <CardDescription className="text-xs text-slate-400">
                      By {ann.authorName} ({ann.authorRole}) · {new Date(ann.createdAt).toLocaleDateString("en-NG", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="p-4 pt-1 space-y-2">
                    {ann.imageUrl && (
                      <div className="aspect-21/9 max-h-24 w-full overflow-hidden rounded-lg bg-slate-100">
                        <img src={ann.imageUrl} alt="" className="h-full w-full object-cover" />
                      </div>
                    )}
                    <p className="line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {ann.summary || ann.body}
                    </p>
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
