"use client";

import { useRef, useState } from "react";
import { trpc } from "@/lib/trpc";
import { EventFlyer, MAX_EVENTS_BOARD } from "@/types/events";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Edit,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  MapPin,
  MousePointerClick,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";

function getSessionToken(): string | undefined {
  if (typeof window === "undefined") return undefined;
  let token = localStorage.getItem("app_session_id") || undefined;
  if (!token) {
    const match = document.cookie.match(/(?:^|; )app_session_id=([^;]+)/);
    if (match) token = decodeURIComponent(match[1]);
  }
  return token;
}

export default function AdminEventManagement() {
  const utils = trpc.useUtils();
  const adminQuery = trpc.events.adminList.useQuery();

  const data = (adminQuery.data as {
    events: EventFlyer[];
    totalCount: number;
    activeCount: number;
    maxCapacity: number;
    remainingSlots: number;
  }) || {
    events: [],
    totalCount: 0,
    activeCount: 0,
    maxCapacity: MAX_EVENTS_BOARD,
    remainingSlots: MAX_EVENTS_BOARD,
  };

  const events = data.events || [];
  const totalCount = events.length;
  const remainingSlots = Math.max(0, MAX_EVENTS_BOARD - totalCount);
  const isFull = totalCount >= MAX_EVENTS_BOARD;

  const [showDialog, setShowDialog] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventFlyer | null>(null);
  const [uploadingFlyer, setUploadingFlyer] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form fields
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [location, setLocation] = useState("");
  const [flyerUrl, setFlyerUrl] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [ctaText, setCtaText] = useState("Visit Event");
  const [isActive, setIsActive] = useState(true);
  const [priority, setPriority] = useState(1);

  const resetForm = () => {
    setEditingEvent(null);
    setTitle("");
    setSubtitle("");
    setEventDate("");
    setLocation("");
    setFlyerUrl("");
    setLinkUrl("");
    setCtaText("Visit Event");
    setIsActive(true);
    setPriority(Math.min(MAX_EVENTS_BOARD, totalCount + 1));
  };

  const openCreate = () => {
    resetForm();
    setShowDialog(true);
  };

  const openEdit = (evt: EventFlyer) => {
    setEditingEvent(evt);
    setTitle(evt.title);
    setSubtitle(evt.subtitle || "");
    setEventDate(evt.eventDate || "");
    setLocation(evt.location || "");
    setFlyerUrl(evt.flyerUrl);
    setLinkUrl(evt.linkUrl);
    setCtaText(evt.ctaText || "Visit Event");
    setIsActive(evt.isActive);
    setPriority(evt.priority || 1);
    setShowDialog(true);
  };

  const createMutation = trpc.events.create.useMutation({
    onSuccess: () => {
      toast.success("Event flyer published to Events Board!");
      setShowDialog(false);
      resetForm();
      utils.events.adminList.invalidate();
      utils.events.list.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const updateMutation = trpc.events.update.useMutation({
    onSuccess: () => {
      toast.success("Event flyer updated!");
      setShowDialog(false);
      resetForm();
      utils.events.adminList.invalidate();
      utils.events.list.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const toggleMutation = trpc.events.toggle.useMutation({
    onSuccess: (updated: any) => {
      toast.success(`Event ${updated?.isActive ? "activated" : "paused"}.`);
      utils.events.adminList.invalidate();
      utils.events.list.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteMutation = trpc.events.delete.useMutation({
    onSuccess: () => {
      toast.success("Event flyer removed.");
      utils.events.adminList.invalidate();
      utils.events.list.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const handleFileChange = async (file?: File | null) => {
    if (!file) return;

    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    const isAllowed =
      file.type === "image/png" ||
      file.type === "image/jpeg" ||
      ext === "png" ||
      ext === "jpg" ||
      ext === "jpeg";

    if (!isAllowed) {
      toast.error("Please select a PNG or JPG/JPEG flyer image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Flyer file must be 5 MB or smaller.");
      return;
    }

    try {
      setUploadingFlyer(true);
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "techperty/events");
      formData.append("allowedFormats", "png,jpeg");

      const token = getSessionToken();
      const res = await fetch("/api/upload", {
        method: "POST",
        credentials: "include",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: formData,
      });

      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success || !json?.url) {
        throw new Error(json?.error || "Failed to upload flyer image");
      }

      setFlyerUrl(json.url);
      toast.success("Flyer uploaded cleanly!");
    } catch (err: any) {
      toast.error(err?.message || "Upload failed");
    } finally {
      setUploadingFlyer(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSave = () => {
    if (!title.trim()) {
      toast.error("Event title is required.");
      return;
    }
    if (!flyerUrl.trim()) {
      toast.error("Please upload a PNG or JPG flyer image.");
      return;
    }
    if (!linkUrl.trim()) {
      toast.error("Please enter the destination website link.");
      return;
    }

    if (editingEvent) {
      updateMutation.mutateAsync({
        id: editingEvent.id,
        title: title.trim(),
        subtitle: subtitle.trim(),
        eventDate: eventDate.trim(),
        location: location.trim(),
        flyerUrl: flyerUrl.trim(),
        linkUrl: linkUrl.trim(),
        ctaText: ctaText.trim() || "Visit Event",
        isActive,
        priority: Number(priority) || 1,
      });
    } else {
      createMutation.mutateAsync({
        title: title.trim(),
        subtitle: subtitle.trim(),
        eventDate: eventDate.trim(),
        location: location.trim(),
        flyerUrl: flyerUrl.trim(),
        linkUrl: linkUrl.trim(),
        ctaText: ctaText.trim() || "Visit Event",
        isActive,
        priority: Number(priority) || totalCount + 1,
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Capacity Indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold tracking-tight text-slate-950">
              Events Board Manager
            </h2>
            <Badge className="bg-purple-100 text-purple-800 border-0 text-xs font-semibold">
              {totalCount} / {MAX_EVENTS_BOARD} Slots Used
            </Badge>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Upload PNG or JPG event flyers with hyperlinks to any website. Active events auto-scroll on the member homepage (max {MAX_EVENTS_BOARD}).
          </p>
        </div>

        <Button
          onClick={openCreate}
          disabled={isFull}
          className="rounded-xl bg-[#160731] hover:bg-purple-900 text-white text-xs font-semibold px-4 h-10 shrink-0 cursor-pointer"
        >
          <Plus className="mr-1.5 h-4 w-4" />
          Upload Event Flyer
        </Button>
      </div>

      {isFull && (
        <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
          <span>
            All {MAX_EVENTS_BOARD} slots on the Events Board are currently used. Edit or delete an existing event flyer to add a new one.
          </span>
        </div>
      )}

      {/* Existing Event Flyers List */}
      {events.length === 0 ? (
        <Card className="border-dashed border-slate-200 bg-white">
          <CardContent className="py-12 text-center space-y-3">
            <ImageIcon className="mx-auto h-10 w-10 text-slate-300" />
            <div className="text-sm font-semibold text-slate-800">No event flyers uploaded yet</div>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Upload up to {MAX_EVENTS_BOARD} PNG or JPG event flyers with custom website links for automatic scrolling on the homepage.
            </p>
            <Button onClick={openCreate} size="sm" className="rounded-xl bg-[#160731] text-white">
              <Plus className="mr-1.5 h-3.5 w-3.5" /> Add first flyer
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {events.map((evt) => (
            <Card key={evt.id} className="border-slate-200/90 bg-white overflow-hidden">
              <div className="grid sm:grid-cols-[170px_1fr]">
                <div className="relative aspect-[4/3] sm:aspect-auto bg-slate-100 border-b sm:border-b-0 sm:border-r border-slate-100">
                  <img
                    src={evt.flyerUrl}
                    alt={evt.title}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute top-2 left-2 rounded-md bg-slate-950/75 px-2 py-0.5 text-[11px] font-semibold text-white">
                    #{evt.priority}
                  </span>
                </div>

                <CardContent className="p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <Badge
                        className={`border-0 text-[11px] font-semibold ${
                          evt.isActive
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {evt.isActive ? "Active on Board" : "Paused"}
                      </Badge>
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <MousePointerClick className="h-3 w-3" /> {evt.clicks || 0} clicks
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-slate-950 line-clamp-1">{evt.title}</h3>

                    {(evt.eventDate || evt.location) && (
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                        {evt.eventDate && (
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays className="h-3 w-3" /> {evt.eventDate}
                          </span>
                        )}
                        {evt.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" /> {evt.location}
                          </span>
                        )}
                      </div>
                    )}

                    <a
                      href={evt.linkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-purple-700 hover:underline truncate max-w-full"
                    >
                      <ExternalLink className="h-3 w-3 shrink-0" />
                      <span className="truncate">{evt.linkUrl}</span>
                    </a>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={evt.isActive}
                        onCheckedChange={() => toggleMutation.mutateAsync({ id: evt.id })}
                      />
                      <span className="text-xs text-slate-500">Visible</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEdit(evt)}
                        className="h-8 rounded-lg border-slate-200 px-2.5 text-xs"
                      >
                        <Edit className="h-3.5 w-3.5 mr-1" /> Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          if (confirm(`Delete "${evt.title}"?`)) {
                            deleteMutation.mutateAsync({ id: evt.id });
                          }
                        }}
                        className="h-8 rounded-lg text-rose-600 hover:bg-rose-50 px-2"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Upload / Edit Modal */}
      {showDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-950">
                  {editingEvent ? "Edit Event Flyer" : "Upload Event Flyer"}
                </h3>
                <p className="text-xs text-slate-500">
                  PNG or JPG flyer · {remainingSlots} of {MAX_EVENTS_BOARD} slots left
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDialog(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Flyer PNG/JPG Upload */}
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-slate-700">
                  Event Flyer Image (PNG or JPG) *
                </Label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,.png,.jpg,.jpeg"
                  onChange={(e) => handleFileChange(e.target.files?.[0])}
                  className="hidden"
                />

                {flyerUrl ? (
                  <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                    <img
                      src={flyerUrl}
                      alt="Flyer preview"
                      className="max-h-48 w-full object-cover"
                    />
                    <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-white px-3 py-2">
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Flyer ready
                      </span>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={uploadingFlyer}
                          onClick={() => fileInputRef.current?.click()}
                          className="h-7 rounded-lg text-xs"
                        >
                          Replace PNG/JPG
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setFlyerUrl("")}
                          className="h-7 rounded-lg text-xs text-rose-600"
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={uploadingFlyer}
                    onClick={() => fileInputRef.current?.click()}
                    className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 px-4 py-7 text-center hover:border-purple-300 hover:bg-purple-50/30 transition cursor-pointer"
                  >
                    {uploadingFlyer ? (
                      <Loader2 className="h-6 w-6 animate-spin text-purple-600" />
                    ) : (
                      <Upload className="h-6 w-6 text-purple-600" />
                    )}
                    <div className="text-xs font-semibold text-slate-800">
                      {uploadingFlyer ? "Uploading PNG/JPG flyer..." : "Click to upload PNG or JPG flyer"}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Max size 5 MB · Verified PNG or JPG format
                    </div>
                  </button>
                )}

                <Input
                  value={flyerUrl}
                  onChange={(e) => setFlyerUrl(e.target.value)}
                  placeholder="Or paste direct PNG/JPG image URL (https://...)"
                  className="h-9 text-xs rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700">Event Title *</Label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Rox Tech AI Builders Summit 2027"
                  className="h-10 text-xs rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700">
                  Destination Website URL (Hyperlink) *
                </Label>
                <Input
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="https://example.com/register or /workspace?tab=classes"
                  className="h-10 text-xs rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700">Event Date / Time</Label>
                  <Input
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    placeholder="e.g. Jan 24 · 4 PM WAT"
                    className="h-9 text-xs rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700">Location / Format</Label>
                  <Input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Lagos / Online"
                    className="h-9 text-xs rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700">Button Label</Label>
                  <Input
                    value={ctaText}
                    onChange={(e) => setCtaText(e.target.value)}
                    placeholder="Visit Event"
                    className="h-9 text-xs rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700">Display Order (1–10)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={MAX_EVENTS_BOARD}
                    value={priority}
                    onChange={(e) => setPriority(Number(e.target.value) || 1)}
                    className="h-9 text-xs rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700">Short Description</Label>
                <Textarea
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Optional concise summary shown beside the flyer..."
                  className="min-h-16 text-xs rounded-xl"
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5">
                <div>
                  <div className="text-xs font-semibold text-slate-900">Show on Events Board</div>
                  <div className="text-[11px] text-slate-500">Include in homepage auto-scroll</div>
                </div>
                <Switch checked={isActive} onCheckedChange={setIsActive} />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowDialog(false)}
                className="rounded-xl text-xs"
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={createMutation.isPending || updateMutation.isPending || uploadingFlyer}
                onClick={handleSave}
                className="rounded-xl bg-[#160731] hover:bg-purple-900 text-white text-xs font-semibold px-5"
              >
                {createMutation.isPending || updateMutation.isPending
                  ? "Saving..."
                  : editingEvent
                  ? "Save Changes"
                  : "Publish Event Flyer"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
