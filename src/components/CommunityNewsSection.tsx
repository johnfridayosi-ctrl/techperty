"use client";

import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Announcement } from "@/actions/announcements";
import { YouTubeEmbed } from "@/components/YouTubeEmbed";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Newspaper,
  Calendar,
  Clock,
  Sparkles,
  ArrowRight,
  Share2,
  Copy,
  Check,
  Search,
  BookOpen,
  X,
  ExternalLink,
  ChevronRight,
  Shield,
  Tag,
  User as UserIcon,
  Pin,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { useLanguage } from "@/contexts/LanguageContext";

interface CommunityNewsSectionProps {
  user?: any;
  demoMode?: boolean;
  onNavigate?: (tab: string) => void;
  className?: string;
  compact?: boolean;
}

export function CommunityNewsSection({
  user,
  demoMode = false,
  onNavigate,
  className = "",
  compact = false,
}: CommunityNewsSectionProps) {
  const { tr } = useLanguage();
  const [selectedArticle, setSelectedArticle] = useState<Announcement | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const announcementsQuery = trpc.announcements.list.useQuery();
  const articles: Announcement[] = announcementsQuery.data || [];

  const categories = useMemo(() => {
    const set = new Set<string>();
    articles.forEach((a) => {
      if (a.category) set.add(a.category);
    });
    return ["All", ...Array.from(set)];
  }, [articles]);

  const filteredArticles = useMemo(() => {
    return articles.filter((a) => {
      const matchesCategory =
        selectedCategory === "All" ||
        a.category?.toLowerCase() === selectedCategory.toLowerCase();
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        a.title?.toLowerCase().includes(q) ||
        a.body?.toLowerCase().includes(q) ||
        a.summary?.toLowerCase().includes(q) ||
        a.authorName?.toLowerCase().includes(q) ||
        a.tags?.some((t) => t.toLowerCase().includes(q));

      return matchesCategory && matchesSearch;
    });
  }, [articles, selectedCategory, searchQuery]);

  const featuredArticle = useMemo(() => {
    if (selectedCategory !== "All" || searchQuery) {
      return filteredArticles[0] || null;
    }
    // Return pinned article if exists, otherwise first article
    return articles.find((a) => a.isPinned) || articles[0] || null;
  }, [articles, filteredArticles, selectedCategory, searchQuery]);

  const gridArticles = useMemo(() => {
    if (!featuredArticle) return filteredArticles;
    return filteredArticles.filter((a) => a.id !== featuredArticle.id);
  }, [filteredArticles, featuredArticle]);

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("en-NG", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  const handleShare = (article: Announcement, platform: "whatsapp" | "twitter" | "copy") => {
    const url = typeof window !== "undefined" ? window.location.href : "https://techperty.roxtechnologies.com";
    const text = `Read "${article.title}" on Rox Tech Community:`;

    if (platform === "whatsapp") {
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(`${text} ${url}`)}`, "_blank");
    } else if (platform === "twitter") {
      window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, "_blank");
    } else {
      navigator.clipboard.writeText(`${article.title}\n\n${article.summary || article.body.slice(0, 160)}\n\nRead more: ${url}`);
      setCopiedId(article.id);
      toast.success("Article link & summary copied to clipboard!");
      setTimeout(() => setCopiedId(null), 2500);
    }
  };

  const isAdmin = user?.role === "admin";
  const compactItems = articles.slice(0, 3);

  return (
    <div className={compact ? className : `space-y-6 ${className}`}>
      {compact ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex flex-col items-center text-center sm:flex-row sm:items-center sm:justify-between sm:text-left gap-3 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-semibold tracking-tight text-slate-950">
                {tr("Latest updates")}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {tr("Official broadcasts and ecosystem stories")}
              </p>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate("notifications")}
                className="inline-flex items-center gap-1 text-xs font-medium text-purple-700 hover:text-purple-900 transition cursor-pointer shrink-0"
              >
                {tr("View all")} <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {compactItems.length === 0 ? (
            <div className="py-6 text-xs text-slate-500">
              No community updates published yet.
            </div>
          ) : (
            <div className="pt-1 space-y-1">
              {compactItems.map((article) => (
                <button
                  key={article.id}
                  type="button"
                  onClick={() => setSelectedArticle(article)}
                  className="group flex w-full items-start justify-between gap-4 py-3 px-2.5 text-left transition hover:bg-slate-50/90 rounded-xl cursor-pointer"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 text-[11px] font-medium text-slate-500">
                      <span className="text-purple-700">{article.category || "Update"}</span>
                      <span>·</span>
                      <span>{formatDate(article.createdAt)}</span>
                      {article.readTime && (
                        <>
                          <span>·</span>
                          <span>{article.readTime}</span>
                        </>
                      )}
                    </div>
                    <div className="text-sm font-medium text-slate-900 group-hover:text-purple-800 transition-colors line-clamp-1">
                      {article.title}
                    </div>
                    {(article.summary || article.body) && (
                      <p className="text-xs text-slate-500 line-clamp-1">
                        {article.summary || article.body}
                      </p>
                    )}
                  </div>
                  <ChevronRight className="mt-1 h-4 w-4 text-slate-300 group-hover:text-purple-600 shrink-0 transition-colors" />
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Blog Header */}
          <div className="flex flex-col items-center text-center gap-4 sm:flex-row sm:items-end sm:text-left justify-between border-b border-purple-100/80 pb-5">
            <div>
              <div className="mx-auto sm:mx-0 inline-flex items-center gap-2 rounded-full border border-purple-200 bg-purple-50/70 px-3 py-1 text-xs font-semibold text-purple-900 shadow-xs mb-2">
                <Newspaper className="h-3.5 w-3.5 text-purple-700" />
                <span>{tr("Community News & Blog")}</span>
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                {tr("Community News")}
              </h2>
              <p className="mt-1 max-w-2xl text-sm text-slate-500">
                {tr("Practical technology insights, ecosystem roadmap, founder spotlights, and official broadcasts.")}
              </p>
            </div>

            <div className="flex items-center gap-3">
              {isAdmin && (
                <Link href="/admin">
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full border-purple-200 text-purple-800 hover:bg-purple-50 text-xs font-semibold gap-1.5 h-9"
                  >
                    <Shield className="h-3.5 w-3.5 text-purple-600" />
                    Admin News Manager
                  </Button>
                </Link>
              )}
            </div>
          </div>

          {/* Filter and Search Bar */}
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            {/* Categories Pills */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer ${selectedCategory === cat
                    ? "bg-purple-700 text-white shadow-xs"
                    : "bg-white text-slate-600 border border-slate-200/80 hover:bg-purple-50 hover:text-purple-900"
                    }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Search */}
            <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <Input
                type="text"
                placeholder="Search news & stories..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-9 pl-9 rounded-full border-slate-200 bg-white text-xs focus-visible:ring-purple-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          {/* Hero / Featured Story Card */}
          {featuredArticle && (
            <Card className="group relative overflow-hidden rounded-3xl border border-purple-200/90 bg-white shadow-md hover:shadow-xl hover:border-purple-300 transition duration-300">
              <div className="grid lg:grid-cols-12 gap-0">
                {/* Image Column */}
                <div className="lg:col-span-5 relative min-h-[220px] sm:min-h-[260px] lg:min-h-full overflow-hidden bg-slate-900">
                  <img
                    src={
                      featuredArticle.imageUrl ||
                      "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1200&q=80"
                    }
                    alt={featuredArticle.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent lg:hidden" />
                  <div className="absolute top-4 left-4 flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-purple-700/90 backdrop-blur-md px-3 py-1 text-xs font-bold text-white shadow-xs">
                      {featuredArticle.category || "Community News"}
                    </span>
                    {featuredArticle.isPinned && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/90 backdrop-blur-md px-2.5 py-1 text-xs font-bold text-white shadow-xs">
                        <Sparkles className="h-3 w-3" /> Featured Story
                      </span>
                    )}
                  </div>
                </div>

                {/* Content Column */}
                <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between text-center lg:text-left">
                  <div>
                    <div className="flex items-center justify-center lg:justify-start gap-3 text-xs text-slate-500 mb-3">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-purple-600" />
                        {formatDate(featuredArticle.createdAt)}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        {featuredArticle.readTime || "4 min read"}
                      </span>
                    </div>

                    <h3
                      onClick={() => setSelectedArticle(featuredArticle)}
                      className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950 group-hover:text-purple-800 transition cursor-pointer"
                    >
                      {featuredArticle.title}
                    </h3>

                    <p className="mt-3 text-sm leading-relaxed text-slate-600 line-clamp-3">
                      {featuredArticle.summary || featuredArticle.body}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-100 flex flex-col sm:flex-row flex-wrap items-center justify-center sm:justify-between gap-4">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-purple-700 to-indigo-700 text-white text-xs font-bold shadow-xs">
                        {(featuredArticle.authorName || "Rox")[0]}
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-slate-900">
                          {featuredArticle.authorName || "Rox Editorial Desk"}
                        </div>
                        <div className="text-xs text-slate-400">
                          {featuredArticle.authorRole || "Administrator"}
                        </div>
                      </div>
                    </div>

                    <Button
                      onClick={() => setSelectedArticle(featuredArticle)}
                      className="rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-semibold text-xs px-4 h-9 shadow-xs gap-1.5 cursor-pointer"
                    >
                      Read full story
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          )}

          {/* Grid of Other News Articles */}
          {gridArticles.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {gridArticles.map((article) => (
                <Card
                  key={article.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs hover:shadow-lg hover:border-purple-300 transition duration-200"
                >
                  {/* Thumbnail */}
                  <div
                    onClick={() => setSelectedArticle(article)}
                    className="relative aspect-video w-full overflow-hidden bg-slate-900 cursor-pointer"
                  >
                    <img
                      src={
                        article.imageUrl ||
                        "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=800&q=80"
                      }
                      alt={article.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-slate-950/80 backdrop-blur-md px-2.5 py-0.5 text-xs font-semibold text-white">
                        {article.category}
                      </span>
                      {article.isPinned && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/90 backdrop-blur-md px-2 py-0.5 text-xs font-bold text-white">
                          <Pin className="h-3 w-3" /> Pinned
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Card Body */}
                  <CardContent className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
                        <span>{formatDate(article.createdAt)}</span>
                        <span>•</span>
                        <span>{article.readTime || "3 min read"}</span>
                      </div>

                      <h4
                        onClick={() => setSelectedArticle(article)}
                        className="font-bold text-base text-slate-900 group-hover:text-purple-700 transition line-clamp-2 cursor-pointer leading-snug"
                      >
                        {article.title}
                      </h4>

                      <p className="mt-2 text-xs leading-relaxed text-slate-500 line-clamp-2">
                        {article.summary || article.body}
                      </p>
                    </div>

                    {/* Footer */}
                    <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-purple-100 text-purple-700 text-xs font-bold">
                          {(article.authorName || "R")[0]}
                        </div>
                        <span className="text-xs font-medium text-slate-700 truncate max-w-[140px]">
                          {article.authorName}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedArticle(article)}
                        className="text-xs font-semibold text-purple-700 hover:text-purple-900 flex items-center gap-1 cursor-pointer"
                      >
                        Read
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-purple-50/20 p-10 text-center">
              <BookOpen className="mx-auto h-8 w-8 text-purple-400" />
              <h4 className="mt-2 text-sm font-semibold text-slate-800">
                No articles found matching &quot;{searchQuery || selectedCategory}&quot;
              </h4>
              <p className="mt-1 text-xs text-slate-500">
                Try adjusting your search query or select &quot;All&quot; categories to see recent stories.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSelectedCategory("All");
                  setSearchQuery("");
                }}
                className="mt-4 rounded-xl text-xs"
              >
                Reset Filters
              </Button>
            </div>
          )}
        </>
      )}

      {/* Full Article Reader Modal (Blog Post View) */}
      {selectedArticle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="relative my-8 max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white shadow-2xl border border-slate-200">
            {/* Modal Header Bar */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 px-6 py-4 backdrop-blur-md">
              <div className="flex items-center gap-2">
                <Badge className="bg-purple-100 text-purple-800 border-0 font-bold text-xs">
                  {selectedArticle.category}
                </Badge>
                {selectedArticle.isPinned && (
                  <Badge className="bg-amber-100 text-amber-800 border-0 text-xs font-semibold inline-flex items-center gap-1">
                    <Star className="h-3 w-3 fill-current" /> Featured
                  </Badge>
                )}
                <span className="text-xs text-slate-400">
                  {selectedArticle.readTime || "4 min read"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedArticle(null)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Article Content */}
            <div className="p-6 sm:p-10 space-y-6">
              {/* Title & Metadata */}
              <div className="space-y-3">
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-950 leading-tight">
                  {selectedArticle.title}
                </h1>

                {/* Author Info & Date */}
                <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-b border-slate-100 pb-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-purple-700 to-indigo-700 text-white font-bold text-sm shadow-xs">
                      {(selectedArticle.authorName || "R")[0]}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        {selectedArticle.authorName}
                      </div>
                      <div className="text-xs text-slate-500">
                        {selectedArticle.authorRole} · {formatDate(selectedArticle.createdAt)}
                      </div>
                    </div>
                  </div>

                  {/* Share buttons */}
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleShare(selectedArticle, "whatsapp")}
                      className="rounded-full h-8 px-2.5 text-xs text-emerald-700 border-emerald-200 hover:bg-emerald-50 gap-1"
                    >
                      <Share2 className="h-3 w-3 text-emerald-600" />
                      WhatsApp
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleShare(selectedArticle, "twitter")}
                      className="rounded-full h-8 px-2.5 text-xs text-sky-700 border-sky-200 hover:bg-sky-50 gap-1"
                    >
                      <Share2 className="h-3 w-3 text-sky-600" />
                      X
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleShare(selectedArticle, "copy")}
                      className="rounded-full h-8 px-2.5 text-xs text-slate-700 border-slate-200 hover:bg-slate-50 gap-1"
                    >
                      {copiedId === selectedArticle.id ? (
                        <Check className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3 text-slate-500" />
                      )}
                      Copy
                    </Button>
                  </div>
                </div>
              </div>

              {/* YouTube Video or Banner Image */}
              {selectedArticle.youtubeUrl ? (
                <div className="overflow-hidden rounded-2xl shadow-sm">
                  <YouTubeEmbed url={selectedArticle.youtubeUrl} />
                </div>
              ) : selectedArticle.imageUrl ? (
                <div className="relative aspect-video sm:aspect-21/9 overflow-hidden rounded-2xl bg-slate-100 shadow-sm">
                  <img
                    src={selectedArticle.imageUrl}
                    alt={selectedArticle.title}
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : null}

              {/* Lead Excerpt */}
              {selectedArticle.summary && (
                <div className="rounded-2xl border-l-4 border-purple-600 bg-purple-50/50 p-4 text-base font-medium leading-relaxed text-purple-950">
                  {selectedArticle.summary}
                </div>
              )}

              {/* Article Text Content */}
              <div className="prose prose-slate max-w-none space-y-4 text-sm sm:text-base leading-relaxed text-slate-700">
                {selectedArticle.body.split("\n\n").map((para, i) => {
                  if (para.startsWith("1.") || para.startsWith("-")) {
                    return (
                      <div key={i} className="pl-4 my-2 border-l-2 border-purple-200 space-y-1">
                        {para.split("\n").map((line, li) => (
                          <p key={li} className="text-slate-700 font-medium">{line}</p>
                        ))}
                      </div>
                    );
                  }
                  return <p key={i}>{para}</p>;
                })}
              </div>

              {/* Tags */}
              {selectedArticle.tags && selectedArticle.tags.length > 0 && (
                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                    <Tag className="h-3 w-3" /> Tags:
                  </span>
                  {selectedArticle.tags.map((tag) => (
                    <Badge
                      key={tag}
                      variant="outline"
                      className="rounded-full text-xs font-normal border-slate-200 text-slate-600"
                    >
                      #{tag}
                    </Badge>
                  ))}
                </div>
              )}

              {/* Bottom Callout */}
              <div className="rounded-2xl bg-gradient-to-r from-purple-50 via-indigo-50 to-purple-50 p-6 border border-purple-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <h4 className="font-bold text-sm text-purple-950">
                    Want to participate in Rox Tech Community discussions?
                  </h4>
                  <p className="text-xs text-purple-800/80 mt-0.5">
                    Connect with peer founders, join live classes, and explore utility machine research.
                  </p>
                </div>
                {onNavigate && (
                  <Button
                    onClick={() => {
                      setSelectedArticle(null);
                      onNavigate("community");
                    }}
                    className="shrink-0 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-semibold text-xs h-9 px-4"
                  >
                    Join Forum Discussion
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
