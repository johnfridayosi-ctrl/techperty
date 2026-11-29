"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import {
  Users,
  Calendar,
  Clock,
  Star,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  MessageSquare,
  ShieldCheck,
  Video,
  DollarSign,
  Plus,
  X,
  Phone,
  Mail,
  Briefcase,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  MentorProfile,
  MentorService,
  MentorshipBooking,
  INITIAL_MENTORS,
} from "@/lib/learning-constants";
import { toast } from "sonner";

interface MentorshipPortalProps {
  user?: any;
}

export function MentorshipPortal({ user }: MentorshipPortalProps) {
  const [mentors, setMentors] = useState<MentorProfile[]>(INITIAL_MENTORS);
  const [myBookings, setMyBookings] = useState<MentorshipBooking[]>([]);
  const [activeTab, setActiveTab] = useState<"mentors" | "my-bookings">("mentors");
  const [loading, setLoading] = useState(false);

  // Booking Modal State
  const [selectedMentor, setSelectedMentor] = useState<MentorProfile | null>(null);
  const [selectedService, setSelectedService] = useState<MentorService | null>(null);
  const [bookingDate, setBookingDate] = useState("");
  const [bookingTimeSlot, setBookingTimeSlot] = useState("4:00 PM - 5:00 PM WAT");
  const [bookingAgenda, setBookingAgenda] = useState("");
  const [contactChannel, setContactChannel] = useState(user?.email || "");
  const [submittingBooking, setSubmittingBooking] = useState(false);

  useEffect(() => {
    loadMentorsAndBookings();
  }, []);

  const loadMentorsAndBookings = async () => {
    setLoading(true);
    try {
      const [mentorRes, bookingRes] = await Promise.all([
        fetch("/api/learning?action=mentors").catch(() => null),
        fetch("/api/learning?action=my-bookings").catch(() => null),
      ]);

      if (mentorRes) {
        const mData = await mentorRes.json();
        if (mData && mData.success && mData.mentors) {
          setMentors(mData.mentors);
        }
      }

      if (bookingRes) {
        const bData = await bookingRes.json();
        if (bData && bData.success && bData.bookings) {
          setMyBookings(bData.bookings);
        }
      }
    } catch (err) {
      console.error("Mentorship load error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenBooking = (mentor: MentorProfile) => {
    setSelectedMentor(mentor);
    setSelectedService(mentor.services[0] || null);
    setBookingDate(new Date(Date.now() + 86400000 * 2).toISOString().split("T")[0]);
    setBookingAgenda("");
  };

  const handleSubmitBooking = async () => {
    if (!selectedMentor || !selectedService) return;
    if (!bookingDate) {
      toast.error("Please pick a date for the session.");
      return;
    }
    if (!bookingAgenda.trim()) {
      toast.error("Please describe your goals or questions for this session.");
      return;
    }
    if (!contactChannel.trim()) {
      toast.error("Please provide your WhatsApp number or email.");
      return;
    }

    setSubmittingBooking(true);
    try {
      const res = await fetch("/api/learning", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "book-mentor",
          mentorId: selectedMentor.id,
          mentorName: selectedMentor.name,
          service: selectedService.name,
          date: bookingDate,
          timeSlot: bookingTimeSlot,
          agenda: bookingAgenda,
          contactChannel,
        }),
      });

      const data = await res.json();
      if (data && data.success) {
        toast.success(data.message);
        setSelectedMentor(null);
        setActiveTab("my-bookings");
        loadMentorsAndBookings();
      } else {
        toast.error(data?.error || "Failed to schedule session.");
      }
    } catch (err) {
      toast.error("Network error submitting booking.");
    } finally {
      setSubmittingBooking(false);
    }
  };

  return (
    <div className="space-y-7">
      {/* Mentorship Header Hero */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/90 bg-gradient-to-br from-indigo-950 via-[#071b42] to-slate-900 p-6 sm:p-10 text-white shadow-xl">
        <div className="relative z-10 max-w-2xl space-y-3">
          <Badge className="bg-sky-500/20 text-sky-300 border-sky-400/30 text-xs px-3 py-1 font-semibold">
            <Users className="mr-1.5 h-3.5 w-3.5" /> High-Impact Advisory Network
          </Badge>
          <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
            1-on-1 Mentorship with Proven Technology & Growth Operators
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Get personalized architectural reviews, venture fundraising guidance, and operational automation roadmaps directly from experienced founders and lead engineers.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <Button
              onClick={() => setActiveTab("mentors")}
              className={`rounded-xl text-xs font-semibold ${
                activeTab === "mentors"
                  ? "bg-white text-slate-950 hover:bg-slate-100"
                  : "bg-white/10 text-white hover:bg-white/20"
              }`}
            >
              Browse Mentors ({mentors.length})
            </Button>
            <Button
              onClick={() => setActiveTab("my-bookings")}
              className={`rounded-xl text-xs font-semibold ${
                activeTab === "my-bookings"
                  ? "bg-white text-slate-950 hover:bg-slate-100"
                  : "bg-white/10 text-white hover:bg-white/20"
              }`}
            >
              My Scheduled Sessions ({myBookings.length})
            </Button>
          </div>
        </div>
      </div>

      {/* Tab: Browse Mentors */}
      {activeTab === "mentors" && (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {mentors.map((mentor) => (
            <Card
              key={mentor.id}
              className="group flex flex-col justify-between overflow-hidden border-slate-200/90 transition hover:border-sky-300 hover:shadow-xl shadow-xs"
            >
              <CardHeader className="p-6 pb-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-sky-600 to-indigo-700 text-white font-bold text-lg shadow-sm">
                      {mentor.name.split(" ").map((n) => n[0]).join("")}
                    </div>
                    <div>
                      <CardTitle className="text-lg font-bold text-slate-900 group-hover:text-sky-700 transition">
                        {mentor.name}
                      </CardTitle>
                      <CardDescription className="text-xs text-slate-600 font-medium">
                        {mentor.title}
                      </CardDescription>
                      <div className="text-[11px] font-semibold text-sky-600 mt-0.5">
                        {mentor.organization}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 rounded-full bg-amber-50 px-2 py-1 text-xs font-bold text-amber-800 border border-amber-200">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    <span>{mentor.rating.toFixed(1)}</span>
                  </div>
                </div>

                <p className="mt-4 text-xs leading-relaxed text-slate-600 line-clamp-3">
                  {mentor.biography}
                </p>

                {/* Expertise Badges */}
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {mentor.expertise.map((exp, i) => (
                    <Badge
                      key={i}
                      variant="outline"
                      className="border-slate-200 bg-slate-50 text-[10px] text-slate-700 font-medium"
                    >
                      {exp}
                    </Badge>
                  ))}
                </div>
              </CardHeader>

              <CardContent className="p-6 pt-0 space-y-4">
                <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3 text-slate-400" /> Availability
                    </span>
                    <span className="font-semibold text-slate-800 text-[11px]">{mentor.availability}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="flex items-center gap-1">
                      <DollarSign className="h-3 w-3 text-slate-400" /> Pricing
                    </span>
                    <span className="font-semibold text-emerald-700 text-[11px]">{mentor.pricing}</span>
                  </div>
                </div>

                {/* Services list */}
                <div className="space-y-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Advisory Services
                  </div>
                  {mentor.services.map((srv) => (
                    <div
                      key={srv.id}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-white p-2 text-xs"
                    >
                      <span className="font-medium text-slate-800 line-clamp-1">{srv.name}</span>
                      <span className="text-[10px] text-slate-500 shrink-0 font-mono">{srv.duration}</span>
                    </div>
                  ))}
                </div>

                {/* Request Mentorship Button */}
                <Button
                  onClick={() => handleOpenBooking(mentor)}
                  className="w-full rounded-xl bg-[#071b42] hover:bg-[#0b2554] text-white font-semibold text-xs h-10 shadow-sm"
                >
                  <Calendar className="mr-1.5 h-3.5 w-3.5" /> Request Mentorship Session
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Tab: My Scheduled Sessions */}
      {activeTab === "my-bookings" && (
        <div className="space-y-4">
          {myBookings.length === 0 ? (
            <Card className="border-slate-200/90 p-10 text-center space-y-3">
              <Calendar className="h-10 w-10 mx-auto text-slate-400" />
              <div className="text-base font-bold text-slate-900">No Scheduled Sessions Yet</div>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Connect with our certified mentors for 1-on-1 architecture reviews, career mentorship, or code teardowns.
              </p>
              <Button onClick={() => setActiveTab("mentors")} className="rounded-xl bg-[#071b42] text-xs">
                Explore Available Mentors
              </Button>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {myBookings.map((bk) => (
                <Card key={bk.id} className="border-slate-200/90 shadow-xs space-y-3 p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <Badge className="bg-sky-100 text-sky-800 text-[10px] font-semibold border-0">
                        {bk.status.toUpperCase()}
                      </Badge>
                      <h4 className="font-bold text-slate-900 text-sm mt-1">{bk.service}</h4>
                      <div className="text-xs text-slate-600 font-medium">with {bk.mentorName}</div>
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-3 space-y-1 text-xs text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-sky-600" />
                      <span>{bk.date}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-sky-600" />
                      <span>{bk.timeSlot}</span>
                    </div>
                  </div>

                  <div className="text-xs text-slate-500 line-clamp-2">
                    <span className="font-medium text-slate-700">Agenda:</span> {bk.agenda}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Schedule Booking Modal */}
      {selectedMentor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
          <Card className="w-full max-w-lg border-slate-200 shadow-2xl">
            <CardHeader className="border-b border-slate-100 pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-bold text-slate-900">
                    Schedule Advisory Session
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-500">
                    with {selectedMentor.name} · {selectedMentor.organization}
                  </CardDescription>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSelectedMentor(null)}
                  className="rounded-xl"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>

            <CardContent className="p-6 space-y-4">
              {/* Service Select */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Select Advisory Service:</label>
                <select
                  value={selectedService?.id || ""}
                  onChange={(e) => {
                    const s = selectedMentor.services.find((x) => x.id === e.target.value);
                    if (s) setSelectedService(s);
                  }}
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 bg-white"
                >
                  {selectedMentor.services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.duration}) — {s.price}
                    </option>
                  ))}
                </select>
              </div>

              {/* Date & Time */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Session Date:</label>
                  <Input
                    type="date"
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="rounded-xl border-slate-200 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Time Slot (WAT):</label>
                  <select
                    value={bookingTimeSlot}
                    onChange={(e) => setBookingTimeSlot(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 bg-white"
                  >
                    <option value="3:00 PM - 4:00 PM WAT">3:00 PM - 4:00 PM WAT</option>
                    <option value="4:00 PM - 5:00 PM WAT">4:00 PM - 5:00 PM WAT</option>
                    <option value="5:30 PM - 6:30 PM WAT">5:30 PM - 6:30 PM WAT</option>
                    <option value="7:00 PM - 8:00 PM WAT">7:00 PM - 8:00 PM WAT</option>
                  </select>
                </div>
              </div>

              {/* Agenda / Goals */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Meeting Agenda & Questions for the Mentor:
                </label>
                <Textarea
                  rows={3}
                  value={bookingAgenda}
                  onChange={(e) => setBookingAgenda(e.target.value)}
                  placeholder="Outline what you want to achieve (e.g. system design review, investor deck feedback)..."
                  className="rounded-xl border-slate-200 text-xs"
                />
              </div>

              {/* Contact Information */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Your WhatsApp Number or Email:
                </label>
                <Input
                  value={contactChannel}
                  onChange={(e) => setContactChannel(e.target.value)}
                  placeholder="+234... or your@email.com"
                  className="rounded-xl border-slate-200 text-xs"
                />
              </div>

              <div className="pt-2">
                <Button
                  onClick={handleSubmitBooking}
                  disabled={submittingBooking}
                  className="w-full rounded-xl bg-[#071b42] hover:bg-[#0b2554] text-white font-semibold text-xs h-11"
                >
                  {submittingBooking ? "Confirming Booking..." : "Submit Mentorship Request"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
