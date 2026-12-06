"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  Users,
  Calendar,
  Clock,
  Star,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Search,
  Mail,
  Video,
  Award,
  BookOpen,
} from "lucide-react";

export function AdminMentorsManagement() {
  const [mentors, setMentors] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"bookings" | "mentors">("bookings");
  const [searchQuery, setSearchQuery] = useState("");

  const fetchMentorsData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin?action=mentors");
      const json = await res.json();
      if (json.success) {
        setMentors(json.mentors || []);
        setBookings(json.bookings || []);
      } else {
        toast.error(json.error || "Failed to load mentors data.");
      }
    } catch (err: any) {
      toast.error(err.message || "Network error loading mentors.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMentorsData();
  }, []);

  const handleUpdateStatus = async (bookingId: string, status: "confirmed" | "completed" | "cancelled") => {
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update-mentor-booking",
          bookingId,
          status,
        }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success(`Booking marked as ${status}.`);
        fetchMentorsData();
      } else {
        toast.error(json.error || "Failed to update booking.");
      }
    } catch (err: any) {
      toast.error("Failed to update booking status.");
    }
  };

  const filteredBookings = bookings.filter((b) => {
    if (!searchQuery) return true;
    const term = searchQuery.toLowerCase();
    return (
      b.memberName.toLowerCase().includes(term) ||
      b.mentorName.toLowerCase().includes(term) ||
      b.service.toLowerCase().includes(term) ||
      b.agenda.toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-50 text-purple-700">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-purple-700">
              Learning Academy
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Mentors & 1-on-1 Sessions
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Oversee certified mentors, review scheduled mentorship appointments, and approve 1-on-1 consultations.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchMentorsData}
            disabled={loading}
            className="rounded-xl border-slate-200 text-xs"
          >
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? "animate-spin text-purple-600" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setActiveTab("bookings")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition ${
            activeTab === "bookings"
              ? "bg-[#071b42] text-white shadow-sm"
              : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
          }`}
        >
          <Calendar className="h-3.5 w-3.5" /> Scheduled Sessions ({bookings.length})
        </button>

        <button
          onClick={() => setActiveTab("mentors")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition ${
            activeTab === "mentors"
              ? "bg-[#071b42] text-white shadow-sm"
              : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
          }`}
        >
          <Award className="h-3.5 w-3.5" /> Faculty of Mentors ({mentors.length})
        </button>
      </div>

      {/* Tab 1: Bookings */}
      {activeTab === "bookings" && (
        <Card className="border-slate-200 shadow-sm overflow-hidden">
          <CardHeader className="bg-slate-50/50 pb-3 border-b border-slate-100">
            <CardTitle className="text-sm font-semibold text-slate-900">
              Member Mentorship Bookings
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="flex items-center justify-center p-12 text-xs text-slate-500">
                <RefreshCw className="mr-2 h-4 w-4 animate-spin text-purple-600" /> Loading bookings...
              </div>
            ) : filteredBookings.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No mentorship sessions scheduled yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredBookings.map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 hover:bg-slate-50/60 transition"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-900 text-xs">{b.memberName}</span>
                        <span className="text-slate-400 text-xs">({b.memberEmail})</span>
                        <span className="text-purple-700 font-medium text-xs">with {b.mentorName}</span>
                      </div>
                      <div className="text-xs text-slate-700 font-medium">{b.service}</div>
                      <div className="text-xs text-slate-500 max-w-xl">{b.agenda}</div>
                      <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs text-slate-500 font-mono">
                        <span>Date: {b.date}</span>
                        <span>·</span>
                        <span>Slot: {b.timeSlot}</span>
                        <span>·</span>
                        <span>Contact: {b.contactChannel}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 self-end sm:self-center">
                      <Badge
                        className={`text-xs ${
                          b.status === "confirmed"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : b.status === "completed"
                            ? "bg-blue-50 text-blue-700 border-blue-200"
                            : b.status === "cancelled"
                            ? "bg-rose-50 text-rose-700 border-rose-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        }`}
                      >
                        {b.status}
                      </Badge>

                      {b.status !== "confirmed" && b.status !== "completed" && (
                        <Button
                          size="sm"
                          onClick={() => handleUpdateStatus(b.id, "confirmed")}
                          className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg"
                        >
                          Confirm
                        </Button>
                      )}

                      {b.status === "confirmed" && (
                        <Button
                          size="sm"
                          onClick={() => handleUpdateStatus(b.id, "completed")}
                          className="h-7 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
                        >
                          Complete
                        </Button>
                      )}

                      {b.status !== "cancelled" && b.status !== "completed" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleUpdateStatus(b.id, "cancelled")}
                          className="h-7 text-xs text-rose-600 hover:bg-rose-50 rounded-lg"
                        >
                          Cancel
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Tab 2: Mentors Directory */}
      {activeTab === "mentors" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {mentors.map((m) => (
            <Card key={m.id} className="border-slate-200 shadow-xs">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-slate-900 text-sm">{m.name}</div>
                  <div className="flex items-center gap-1 text-xs text-amber-600 font-semibold">
                    <Star className="h-3.5 w-3.5 fill-current" />
                    <span>{m.rating}</span>
                  </div>
                </div>

                <div className="text-xs text-purple-700 font-medium">
                  {m.title} · {m.organization}
                </div>

                <p className="text-xs text-slate-600 line-clamp-3">{m.biography}</p>

                <div className="flex flex-wrap gap-1">
                  {(m.expertise || []).map((exp: string, i: number) => (
                    <Badge key={i} variant="outline" className="text-xs bg-slate-50 text-slate-600">
                      {exp}
                    </Badge>
                  ))}
                </div>

                <div className="border-t border-slate-100 pt-3 flex items-center justify-between text-xs">
                  <span className="text-slate-500">{m.availability}</span>
                  <span className="font-semibold text-emerald-700">{m.pricing}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
