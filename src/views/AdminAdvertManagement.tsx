"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Advert, MAX_ADVERTS } from "@/types/adverts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Megaphone,
  Plus,
  Edit,
  Trash2,
  ExternalLink,
  Sparkles,
  MousePointerClick,
  Eye,
  CheckCircle2,
  AlertTriangle,
  X,
  Layers,
  ArrowUpDown,
} from "lucide-react";
import { toast } from "sonner";

const CATEGORIES = [
  "Fintech & Payments",
  "Cloud & AI",
  "Hardware & Energy",
  "Developer Tools",
  "Utility Machines",
  "Events & Networking",
  "Business Services",
];

const BADGES = [
  "Featured Partner",
  "Community Perk",
  "Exclusive Deal",
  "Verified Sponsor",
  "Event Spotlight",
  "Special Offer",
];

const ACCENTS = ["orange", "blue", "emerald", "amber", "purple", "indigo"];

export default function AdminAdvertManagement() {
  const utils = trpc.useUtils();
  const adminListQuery = trpc.adverts.adminList.useQuery();

  const data = adminListQuery.data || {
    adverts: [],
    totalCount: 0,
    activeCount: 0,
    maxCapacity: MAX_ADVERTS,
    remainingSlots: MAX_ADVERTS,
  };

  const adverts = data.adverts || [];
  const activeCount = data.activeCount || 0;
  const totalCount = adverts.length;
  const remainingSlots = Math.max(0, MAX_ADVERTS - totalCount);
  const isFull = totalCount >= MAX_ADVERTS;

  // Dialog State
  const [showDialog, setShowDialog] = useState(false);
  const [editingAdvert, setEditingAdvert] = useState<Advert | null>(null);

  // Form State
  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Fintech & Payments");
  const [badge, setBadge] = useState("Featured Partner");
  const [linkUrl, setLinkUrl] = useState("");
  const [ctaText, setCtaText] = useState("Learn More");
  const [sponsorName, setSponsorName] = useState("");
  const [accentColor, setAccentColor] = useState("orange");
  const [isActive, setIsActive] = useState(true);
  const [priority, setPriority] = useState(1);

  // Mutations
  const createMutation = trpc.adverts.create.useMutation({
    onSuccess: () => {
      toast.success("Advert created successfully!");
      setShowDialog(false);
      resetForm();
      utils.adverts.adminList.invalidate();
      utils.adverts.list.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const updateMutation = trpc.adverts.update.useMutation({
    onSuccess: () => {
      toast.success("Advert updated successfully!");
      setShowDialog(false);
      resetForm();
      utils.adverts.adminList.invalidate();
      utils.adverts.list.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteMutation = trpc.adverts.delete.useMutation({
    onSuccess: () => {
      toast.success("Advert deleted successfully.");
      utils.adverts.adminList.invalidate();
      utils.adverts.list.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const toggleMutation = trpc.adverts.toggle.useMutation({
    onSuccess: (updated) => {
      toast.success(`Advert ${updated.isActive ? "activated" : "deactivated"}.`);
      utils.adverts.adminList.invalidate();
      utils.adverts.list.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const resetForm = () => {
    setEditingAdvert(null);
    setTitle("");
    setTagline("");
    setDescription("");
    setCategory("Fintech & Payments");
    setBadge("Featured Partner");
    setLinkUrl("");
    setCtaText("Learn More");
    setSponsorName("");
    setAccentColor("orange");
    setIsActive(true);
    setPriority(totalCount + 1);
  };

  const openCreateDialog = () => {
    if (isFull) {
      toast.error(`Maximum advert capacity of ${MAX_ADVERTS} adverts reached.`);
      return;
    }
    resetForm();
    setShowDialog(true);
  };

  const openEditDialog = (ad: Advert) => {
    setEditingAdvert(ad);
    setTitle(ad.title);
    setTagline(ad.tagline);
    setDescription(ad.description);
    setCategory(ad.category);
    setBadge(ad.badge);
    setLinkUrl(ad.linkUrl);
    setCtaText(ad.ctaText);
    setSponsorName(ad.sponsorName);
    setAccentColor(ad.accentColor || "orange");
    setIsActive(ad.isActive);
    setPriority(ad.priority || 1);
    setShowDialog(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (editingAdvert) {
      updateMutation.mutate({
        id: editingAdvert.id,
        title,
        tagline,
        description,
        category,
        badge,
        linkUrl,
        ctaText,
        sponsorName,
        accentColor,
        isActive,
        priority: Number(priority),
      });
    } else {
      createMutation.mutate({
        title,
        tagline,
        description,
        category,
        badge,
        linkUrl,
        ctaText,
        sponsorName,
        accentColor,
        isActive,
        priority: Number(priority),
      });
    }
  };

  const capacityPct = Math.round((totalCount / MAX_ADVERTS) * 100);

  return (
    <div className="space-y-8">
      {/* Header and Capacity Tracker */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-purple-600 animate-pulse" />
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-purple-700">
              Marketing & Ecosystem
            </span>
          </div>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
            Advert Board Management
          </h1>
          <p className="mt-2 text-sm text-slate-500 max-w-2xl">
            Manage partner campaigns, ecosystem adverts, and member deals displayed on the Member Dashboard and Community Forum. Strictly capped at up to 21 active slots.
          </p>
        </div>

        <Button
          onClick={openCreateDialog}
          disabled={isFull}
          className="rounded-full bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-700 hover:to-violet-700 text-white font-bold shadow-md shadow-purple-500/20"
        >
          <Plus className="mr-2 h-4 w-4" />
          Create Advert ({totalCount}/{MAX_ADVERTS})
        </Button>
      </div>

      {/* Capacity & Telemetry Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-slate-200/80 shadow-xs">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-slate-500">Board Capacity</div>
              <div className="mt-1 text-2xl font-bold text-slate-950">
                {totalCount} <span className="text-sm font-normal text-slate-400">/ {MAX_ADVERTS} slots</span>
              </div>
              <div className="mt-2 h-1.5 w-36 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    isFull ? "bg-rose-500" : capacityPct > 70 ? "bg-amber-500" : "bg-emerald-500"
                  }`}
                  style={{ width: `${capacityPct}%` }}
                />
              </div>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-orange-700">
              <Layers className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 shadow-xs">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-slate-500">Active Live Adverts</div>
              <div className="mt-1 text-2xl font-bold text-emerald-600">{activeCount}</div>
              <div className="mt-1 text-[11px] text-slate-500">Visible on dashboard & forum</div>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 shadow-xs">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-slate-500">Available Slots</div>
              <div className="mt-1 text-2xl font-bold text-blue-600">{remainingSlots}</div>
              <div className="mt-1 text-[11px] text-slate-500">
                {isFull ? "Board full (remove to add)" : "Slots ready for sponsors"}
              </div>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <Megaphone className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 shadow-xs">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-slate-500">Total Member Clicks</div>
              <div className="mt-1 text-2xl font-bold text-purple-600">
                {adverts.reduce((sum, a) => sum + (a.clicks || 0), 0).toLocaleString()}
              </div>
              <div className="mt-1 text-[11px] text-slate-500">Direct CTR engagement</div>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
              <MousePointerClick className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Adverts Table */}
      <Card className="border-slate-200/80 shadow-sm overflow-hidden">
        <CardHeader className="border-b border-slate-100 bg-slate-50/50 pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="text-lg">Configured Adverts ({totalCount}/21)</CardTitle>
              <CardDescription>
                Adverts render on Member Dashboard and Community Forum in order of priority.
              </CardDescription>
            </div>
            <Badge variant="outline" className="border-slate-300 text-slate-600">
              Capacity: {totalCount} of 21 Max
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {adminListQuery.isLoading ? (
            <div className="p-10 text-center text-xs text-slate-400">Loading adverts...</div>
          ) : adverts.length === 0 ? (
            <div className="p-12 text-center">
              <Megaphone className="mx-auto h-8 w-8 text-slate-300" />
              <div className="mt-3 text-sm font-semibold text-slate-900">No adverts created yet</div>
              <p className="mt-1 text-xs text-slate-500">
                Click "Create Advert" to publish the first partner campaign.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {adverts.map((ad, index) => (
                <div
                  key={ad.id}
                  className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 transition hover:bg-slate-50/60"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-xs font-bold text-slate-700">
                      #{ad.priority || index + 1}
                    </span>

                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-950">{ad.title}</span>
                        <Badge variant="outline" className="text-[10px] py-0 px-2">
                          {ad.badge}
                        </Badge>
                        <Badge className="border-0 bg-blue-50 text-blue-700 text-[10px] py-0 px-2">
                          {ad.category}
                        </Badge>
                        {!ad.isActive && (
                          <Badge className="border-0 bg-slate-200 text-slate-700 text-[10px]">
                            Paused
                          </Badge>
                        )}
                      </div>

                      <p className="text-xs text-slate-600 line-clamp-1">
                        <span className="font-semibold text-slate-700">{ad.sponsorName}:</span>{" "}
                        {ad.tagline}
                      </p>

                      <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] text-slate-500">
                        <span className="flex items-center gap-1">
                          <MousePointerClick className="h-3 w-3 text-purple-600" />
                          <strong>{ad.clicks || 0}</strong> clicks
                        </span>
                        <span className="flex items-center gap-1">
                          <Eye className="h-3 w-3 text-blue-600" />
                          <strong>{ad.impressions || 0}</strong> impressions
                        </span>
                        <a
                          href={ad.linkUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-orange-600 hover:underline truncate max-w-xs"
                        >
                          <ExternalLink className="h-3 w-3 shrink-0" />
                          {ad.linkUrl}
                        </a>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 self-end lg:self-center">
                    <div className="flex items-center gap-2">
                      <Label htmlFor={`switch-${ad.id}`} className="text-xs text-slate-500">
                        {ad.isActive ? "Active" : "Paused"}
                      </Label>
                      <Switch
                        id={`switch-${ad.id}`}
                        checked={ad.isActive}
                        onCheckedChange={() => toggleMutation.mutate({ id: ad.id })}
                        disabled={toggleMutation.isPending}
                      />
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditDialog(ad)}
                      className="h-8 rounded-lg text-xs"
                    >
                      <Edit className="h-3.5 w-3.5 mr-1" />
                      Edit
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (confirm(`Are you sure you want to delete "${ad.title}"?`)) {
                          deleteMutation.mutate({ id: ad.id });
                        }
                      }}
                      className="h-8 text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create / Edit Dialog */}
      {showDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl p-6 sm:p-8">
            <button
              type="button"
              onClick={() => setShowDialog(false)}
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 transition"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-orange-600">
              <Megaphone className="h-4 w-4" />
              {editingAdvert ? "Edit Advert" : "New Advert Campaign"}
            </div>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
              {editingAdvert ? "Update Advert Details" : "Create Community Advert"}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Capacity: {totalCount} of {MAX_ADVERTS} slots used.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <Label className="text-xs font-semibold text-slate-700">Advert Title *</Label>
                <Input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Google Cloud for AI Startups"
                  className="mt-1.5 rounded-xl text-sm"
                />
              </div>

              <div>
                <Label className="text-xs font-semibold text-slate-700">Sponsor / Brand Name *</Label>
                <Input
                  required
                  value={sponsorName}
                  onChange={(e) => setSponsorName(e.target.value)}
                  placeholder="e.g. Google Cloud Ecosystem"
                  className="mt-1.5 rounded-xl text-sm"
                />
              </div>

              <div>
                <Label className="text-xs font-semibold text-slate-700">Tagline *</Label>
                <Input
                  required
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="e.g. Receive up to $2,500 in cloud compute credits"
                  className="mt-1.5 rounded-xl text-sm"
                />
              </div>

              <div>
                <Label className="text-xs font-semibold text-slate-700">Description *</Label>
                <Textarea
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Full advert copy explaining the perk or opportunity..."
                  className="mt-1.5 rounded-xl text-sm min-h-24"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Category *</Label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-800 outline-none focus:border-orange-400"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label className="text-xs font-semibold text-slate-700">Badge Label *</Label>
                  <select
                    value={badge}
                    onChange={(e) => setBadge(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-800 outline-none focus:border-orange-400"
                  >
                    {BADGES.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Destination URL *</Label>
                  <Input
                    required
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    placeholder="https://... or /workspace"
                    className="mt-1.5 rounded-xl text-sm"
                  />
                </div>

                <div>
                  <Label className="text-xs font-semibold text-slate-700">CTA Button Text *</Label>
                  <Input
                    required
                    value={ctaText}
                    onChange={(e) => setCtaText(e.target.value)}
                    placeholder="e.g. Claim Offer, Learn More"
                    className="mt-1.5 rounded-xl text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Accent Theme</Label>
                  <select
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-800 outline-none focus:border-orange-400 capitalize"
                  >
                    {ACCENTS.map((color) => (
                      <option key={color} value={color}>
                        {color}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label className="text-xs font-semibold text-slate-700">Priority Order (1-21)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={21}
                    value={priority}
                    onChange={(e) => setPriority(Number(e.target.value))}
                    className="mt-1.5 rounded-xl text-sm"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <Switch id="advert-active" checked={isActive} onCheckedChange={setIsActive} />
                <Label htmlFor="advert-active" className="text-xs font-medium text-slate-700">
                  Advert is Active and Visible to Members
                </Label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowDialog(false)}
                  className="rounded-xl text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs"
                >
                  {createMutation.isPending || updateMutation.isPending
                    ? "Saving..."
                    : editingAdvert
                    ? "Update Advert"
                    : "Create Advert"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
