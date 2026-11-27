"use client";

import { useState, useMemo } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { MembershipTierBadge } from "@/components/MembershipTierBadge";
import { toast } from "sonner";
import {
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  Code2,
  Filter,
  GraduationCap,
  Handshake,
  Heart,
  IdCard,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  QrCode,
  Search,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
  Wrench,
  Zap,
} from "lucide-react";

export interface DirectoryMember {
  id: string;
  name: string;
  membershipId: string;
  tier: "standard" | "pro" | "free";
  occupation: string;
  industry: string;
  location: string;
  skills: string[];
  interests: string[];
  bio: string;
  points: number;
  joinedDate: string;
  verifiedBadges: string[];
  collaborationStatus: "Open to Co-founding" | "Open to Advising" | "Available for Contract" | "Exploring Ideas";
}

const SEEDED_MEMBERS: DirectoryMember[] = [
  {
    id: "mem_1001",
    name: "Dr. Olawale Adeleke",
    membershipId: "ROX-1001",
    tier: "pro",
    occupation: "Head of Engineering & Systems Architect",
    industry: "Fintech & Distributed Systems",
    location: "Lagos, Nigeria",
    skills: ["Next.js", "Python", "PostgreSQL", "System Architecture", "Payment Gateways"],
    interests: ["Payment Ledgers", "Microservices", "Cloud Reliability"],
    bio: "Ex-Paystack engineer building automated multi-gateway reconciliation protocols for high-volume African merchants.",
    points: 2950,
    joinedDate: "Nov 2025",
    verifiedBadges: ["Founding Cohort", "Knowledge Contributor", "Top 10 Achiever"],
    collaborationStatus: "Open to Advising",
  },
  {
    id: "mem_1014",
    name: "Tunde Balogun",
    membershipId: "ROX-1014",
    tier: "pro",
    occupation: "Hardware Systems Engineer & Agritech Founder",
    industry: "Agritech & IoT Manufacturing",
    location: "Ibadan & Lagos",
    skills: ["Embedded C++", "Solar Telemetry", "Hardware Prototyping", "PCB Design"],
    interests: ["Cold-Chain IoT", "Utility Machinery", "Agritech"],
    bio: "Building solar refrigeration tricycles that prevent post-harvest spoilage for regional tomato and produce clusters.",
    points: 2450,
    joinedDate: "Dec 2025",
    verifiedBadges: ["Founding Cohort", "Utility Explorer"],
    collaborationStatus: "Open to Co-founding",
  },
  {
    id: "mem_1082",
    name: "Fatima Al-Hassan",
    membershipId: "ROX-1082",
    tier: "standard",
    occupation: "AI Product Designer & Voice Interface Researcher",
    industry: "AI & Voice Technologies",
    location: "Kano, Nigeria",
    skills: ["UI/UX Design", "Whisper AI", "Prompt Engineering", "User Research"],
    interests: ["Pidgin & Hausa Voice Interfaces", "Inclusive Fintech", "WhatsApp Bots"],
    bio: "Designing voice-led bookkeeping solutions for semi-literate market merchants and informal cooperative societies.",
    points: 1850,
    joinedDate: "Jan 2026",
    verifiedBadges: ["First Step Achiever", "Knowledge Contributor"],
    collaborationStatus: "Open to Co-founding",
  },
  {
    id: "mem_1029",
    name: "Chidi Nnamdi",
    membershipId: "ROX-1029",
    tier: "pro",
    occupation: "Industrial Automation Specialist",
    industry: "Manufacturing & Robotics",
    location: "Lagos, Nigeria",
    skills: ["PLC Programming", "Acoustic Anomaly AI", "Industrial IoT", "Hydraulics"],
    interests: ["Utility Machines", "Factory Automation", "Predictive Maintenance"],
    bio: "Deploying acoustic sensors on factory machinery to detect mechanical bearing failures before production stalls.",
    points: 2600,
    joinedDate: "Dec 2025",
    verifiedBadges: ["Founding Cohort", "Utility Explorer"],
    collaborationStatus: "Available for Contract",
  },
  {
    id: "mem_1044",
    name: "Zainab Bello",
    membershipId: "ROX-1044",
    tier: "standard",
    occupation: "Growth Strategist & B2B SaaS Marketer",
    industry: "SaaS & Developer Tooling",
    location: "Abuja, Nigeria",
    skills: ["B2B SaaS Sales", "Content Strategy", "SEO", "Customer Onboarding"],
    interests: ["Founder Masterminds", "Developer Communities", "Revenue Scaling"],
    bio: "Helping technical founders transform complex infrastructure repos into clear value propositions that convert enterprise clients.",
    points: 1920,
    joinedDate: "Jan 2026",
    verifiedBadges: ["First Step Achiever", "Community Advocate"],
    collaborationStatus: "Open to Advising",
  },
  {
    id: "mem_1056",
    name: "Emeka Okonkwo",
    membershipId: "ROX-1056",
    tier: "standard",
    occupation: "Full-Stack Web3 & Smart Contracts Developer",
    industry: "Fintech & Web3",
    location: "Enugu / Remote",
    skills: ["Solidity", "TypeScript", "Ethers.js", "React Native"],
    interests: ["Decentralized Identity", "Cross-Border Remittances", "Stablecoins"],
    bio: "Focused on non-custodial cross-border payments for African freelancers and remote engineering talent.",
    points: 1740,
    joinedDate: "Feb 2026",
    verifiedBadges: ["First Step Achiever"],
    collaborationStatus: "Exploring Ideas",
  },
];

interface MemberDirectoryProps {
  currentUser: any;
  demoMode?: boolean;
  onViewPassport?: (member: DirectoryMember) => void;
}

export function MemberDirectory({
  currentUser,
  demoMode = false,
  onViewPassport,
}: MemberDirectoryProps) {
  const [members] = useState<DirectoryMember[]>(SEEDED_MEMBERS);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSkill, setSelectedSkill] = useState<string>("all");
  const [selectedIndustry, setSelectedIndustry] = useState<string>("all");
  const [selectedLocation, setSelectedLocation] = useState<string>("all");
  const [followedIds, setFollowedIds] = useState<string[]>([]);
  const [connectModalMember, setConnectModalMember] = useState<DirectoryMember | null>(null);
  const [connectMessage, setConnectMessage] = useState("");
  const [isSending, setIsSending] = useState(false);

  const toggleFollow = (id: string) => {
    setFollowedIds((prev) => {
      const isFollowing = prev.includes(id);
      const updated = isFollowing ? prev.filter((item) => item !== id) : [...prev, id];
      if (!isFollowing) {
        toast.success("You are now following this builder's ecosystem activity!");
      } else {
        toast.info("Unfollowed builder.");
      }
      return updated;
    });
  };

  const handleSendConnection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!connectMessage.trim()) {
      toast.error("Please add a brief message for your connection request.");
      return;
    }

    setIsSending(true);
    setTimeout(() => {
      setIsSending(false);
      toast.success(
        `Connection request sent to ${connectModalMember?.name}! They will receive your notification and Identity Passport.`
      );
      setConnectModalMember(null);
      setConnectMessage("");
    }, 700);
  };

  // Filtered members
  const filteredMembers = useMemo(() => {
    return members.filter((m) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = m.name.toLowerCase().includes(q);
        const matchId = m.membershipId.toLowerCase().includes(q);
        const matchBio = m.bio.toLowerCase().includes(q);
        const matchOcc = m.occupation.toLowerCase().includes(q);
        const matchSkills = m.skills.some((s) => s.toLowerCase().includes(q));
        if (!matchName && !matchId && !matchBio && !matchOcc && !matchSkills) {
          return false;
        }
      }

      if (selectedSkill !== "all" && !m.skills.some((s) => s.toLowerCase().includes(selectedSkill.toLowerCase()))) {
        return false;
      }

      if (selectedIndustry !== "all" && !m.industry.toLowerCase().includes(selectedIndustry.toLowerCase())) {
        return false;
      }

      if (selectedLocation !== "all" && !m.location.toLowerCase().includes(selectedLocation.toLowerCase())) {
        return false;
      }

      return true;
    });
  }, [members, searchQuery, selectedSkill, selectedIndustry, selectedLocation]);

  const skillOptions = [
    { id: "all", label: "All Skills" },
    { id: "Next.js", label: "Next.js" },
    { id: "Python", label: "Python" },
    { id: "System Architecture", label: "Architecture" },
    { id: "Hardware", label: "Hardware & IoT" },
    { id: "UI/UX", label: "UI/UX Design" },
    { id: "Sales", label: "B2B Sales & Growth" },
  ];

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-purple-200/80 bg-white p-6 sm:p-8 shadow-xs">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-gradient-to-br from-purple-500/10 via-fuchsia-400/10 to-transparent blur-3xl" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-purple-200 bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-900">
              <Users className="h-3.5 w-3.5 text-purple-600" />
              <span>Techperty Member Discovery Directory</span>
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              Connect With Verified Founders & Specialists
            </h1>
            <p className="text-sm leading-relaxed text-slate-600">
              Search vetted software engineers, hardware operators, product designers, and growth partners by skills, industry, and collaboration availability.
            </p>
          </div>

          <div className="rounded-2xl border border-purple-100 bg-purple-50/70 p-3.5 text-xs text-purple-950 font-semibold space-y-1">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-purple-600" />
              <span>Privacy-Protected Directory</span>
            </div>
            <div className="text-[11px] text-slate-500 font-normal">
              Private contact details are shielded. Messages route securely through member passports.
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search members by name, ID (ROX-XXXX), skills, tech stack, or bio..."
              className="pl-10 rounded-xl border-purple-100 focus:border-purple-300"
            />
          </div>

          <div className="flex gap-2">
            <select
              value={selectedIndustry}
              onChange={(e) => setSelectedIndustry(e.target.value)}
              className="h-10 rounded-xl border border-purple-100 bg-white px-3 text-xs font-medium text-slate-700 outline-none focus:border-purple-400"
            >
              <option value="all">All Industries</option>
              <option value="Fintech">Fintech</option>
              <option value="Agritech">Agritech & IoT</option>
              <option value="Manufacturing">Manufacturing</option>
              <option value="AI">AI & Voice</option>
              <option value="SaaS">B2B SaaS</option>
            </select>

            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="h-10 rounded-xl border border-purple-100 bg-white px-3 text-xs font-medium text-slate-700 outline-none focus:border-purple-400"
            >
              <option value="all">All Locations</option>
              <option value="Lagos">Lagos</option>
              <option value="Abuja">Abuja</option>
              <option value="Kano">Kano</option>
              <option value="Ibadan">Ibadan</option>
              <option value="Remote">Remote</option>
            </select>
          </div>
        </div>

        {/* Skill Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {skillOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSelectedSkill(opt.id)}
              className={`inline-flex items-center whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                selectedSkill === opt.id
                  ? "bg-purple-700 text-white shadow-xs"
                  : "border border-purple-100/90 bg-purple-50/40 text-slate-600 hover:bg-purple-100/60 hover:text-purple-900"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Members Directory Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>Showing <strong>{filteredMembers.length}</strong> community members</span>
          <span>Verified platform standing</span>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredMembers.map((member) => {
            const isFollowing = followedIds.includes(member.id);
            return (
              <Card
                key={member.id}
                className="border-slate-200/80 bg-white shadow-xs transition-all hover:border-purple-300 hover:shadow-md flex flex-col justify-between"
              >
                <CardContent className="p-6 space-y-4">
                  {/* Top Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-12 w-12 rounded-2xl border-2 border-purple-200/70 shadow-xs">
                        <AvatarFallback className="bg-gradient-to-br from-purple-700 to-indigo-800 font-bold text-white text-base">
                          {member.name
                            .split(" ")
                            .map((n) => n[0])
                            .slice(0, 2)
                            .join("")}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-bold text-sm text-slate-950 truncate max-w-[130px]">
                            {member.name}
                          </h3>
                          <MembershipTierBadge tier={member.tier} className="text-[10px] py-0 px-1.5" />
                        </div>
                        <div className="text-[11px] text-purple-700 font-mono font-semibold">
                          {member.membershipId}
                        </div>
                      </div>
                    </div>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleFollow(member.id)}
                      className={`rounded-xl text-xs font-semibold px-2.5 h-8 ${
                        isFollowing
                          ? "bg-purple-100 text-purple-900"
                          : "text-slate-600 hover:bg-purple-50 hover:text-purple-900"
                      }`}
                    >
                      {isFollowing ? (
                        <span className="flex items-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5 text-purple-600" /> Following
                        </span>
                      ) : (
                        <span className="flex items-center gap-1">
                          <UserPlus className="h-3.5 w-3.5" /> Follow
                        </span>
                      )}
                    </Button>
                  </div>

                  {/* Occupation & Location */}
                  <div>
                    <div className="text-xs font-bold text-slate-900">{member.occupation}</div>
                    <div className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                      <MapPin className="h-3 w-3 text-purple-600 shrink-0" />
                      <span>{member.location}</span>
                      <span>·</span>
                      <span>{member.industry}</span>
                    </div>
                  </div>

                  {/* Bio */}
                  <p className="text-xs leading-relaxed text-slate-600 line-clamp-2">
                    {member.bio}
                  </p>

                  {/* Collaboration Status Pill */}
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200/70 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    {member.collaborationStatus}
                  </div>

                  {/* Skills Tag Cloud */}
                  <div>
                    <div className="flex flex-wrap gap-1.5">
                      {member.skills.slice(0, 4).map((skill) => (
                        <span
                          key={skill}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-700"
                        >
                          {skill}
                        </span>
                      ))}
                      {member.skills.length > 4 && (
                        <span className="rounded-lg bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                          +{member.skills.length - 4}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Verified Badges Strip */}
                  <div className="flex items-center gap-1 text-[10px] text-purple-800 font-semibold pt-1">
                    <ShieldCheck className="h-3.5 w-3.5 text-purple-600 shrink-0" />
                    <span className="truncate">{member.verifiedBadges.join(" · ")}</span>
                  </div>

                  {/* Action Buttons */}
                  <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                    <Button
                      size="sm"
                      onClick={() => setConnectModalMember(member)}
                      className="flex-1 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-semibold text-xs shadow-xs"
                    >
                      <Send className="mr-1.5 h-3.5 w-3.5" />
                      Connect
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        toast.info(`Opening ${member.name}'s verified Techperty Identity Passport...`);
                        if (onViewPassport) onViewPassport(member);
                      }}
                      className="rounded-xl border-purple-200 hover:bg-purple-50 text-purple-900 text-xs font-semibold px-3"
                    >
                      <IdCard className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Connect Message Dialog */}
      {connectModalMember && (
        <Dialog open={Boolean(connectModalMember)} onOpenChange={(open) => !open && setConnectModalMember(null)}>
          <DialogContent className="max-w-md border-purple-200 bg-white p-6 rounded-3xl text-slate-900 shadow-2xl space-y-4">
            <DialogHeader className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-700">
                <Send className="h-4 w-4" />
                <span>Send Collaboration Request</span>
              </div>
              <DialogTitle className="text-xl font-bold text-slate-950">
                Connect with {connectModalMember.name}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                {connectModalMember.occupation} · {connectModalMember.membershipId}
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSendConnection} className="space-y-4 text-xs">
              <div className="rounded-2xl border border-purple-100 bg-purple-50/50 p-4 space-y-1 text-slate-700">
                <div className="font-semibold text-purple-950 text-xs">About {connectModalMember.name}</div>
                <p className="leading-relaxed">{connectModalMember.bio}</p>
                <div className="pt-2 text-[11px] font-bold text-purple-800">
                  Status: {connectModalMember.collaborationStatus}
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-900 block mb-1">
                  Introduction & Message
                </label>
                <Textarea
                  value={connectMessage}
                  onChange={(e) => setConnectMessage(e.target.value)}
                  placeholder={`Hi ${connectModalMember.name.split(" ")[0]}, I saw your profile on Techperty and would love to explore collaborating on...`}
                  className="rounded-xl border-purple-200 min-h-[90px]"
                  required
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-500 flex items-start gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Your request is securely delivered to their Member Dashboard notifications with your Techperty Identity Passport attached.
                </span>
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  type="submit"
                  disabled={isSending}
                  className="flex-1 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-semibold"
                >
                  <Send className="mr-2 h-4 w-4" />
                  {isSending ? "Sending..." : "Deliver Connection Request"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setConnectModalMember(null)}
                  className="rounded-xl border-slate-200"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
