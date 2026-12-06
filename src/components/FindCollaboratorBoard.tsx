"use client";

import { useState, useMemo } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { MembershipTierBadge } from "@/components/MembershipTierBadge";
import { toast } from "sonner";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  Code2,
  Compass,
  Filter,
  GraduationCap,
  Handshake,
  Heart,
  Layers,
  MapPin,
  MessageCircle,
  Plus,
  Rocket,
  Search,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Tag,
  Users,
  Wrench,
  X,
  Zap,
} from "lucide-react";

export interface CollaborationPost {
  id: string;
  projectTitle: string;
  creatorName: string;
  creatorTier: "standard" | "pro" | "free";
  creatorId: string;
  creatorOccupation: string;
  stage: "Idea Phase" | "MVP In Progress" | "Live in Market" | "Scaling";
  collaborationType: "Technical Co-Founder" | "Lead Developer" | "Growth & Marketing" | "Hardware / IoT Engineer" | "Advisory / Mentor";
  compensationModel: "Equity Split (10–30%)" | "Revenue Share" | "Paid Retainer / Milestone" | "Open Source / Community";
  summary: string;
  details: string;
  skillsOffered: string[];
  skillsNeeded: string[];
  location: string;
  postedDate: string;
  proposalsCount: number;
}

const SEEDED_COLLABORATIONS: CollaborationPost[] = [
  {
    id: "collab_agro_logistics",
    projectTitle: "AgroPulse: Solar Cold-Chain Dispatch & Routing Engine",
    creatorName: "Tunde Balogun",
    creatorTier: "pro",
    creatorId: "ROX-1014",
    creatorOccupation: "Hardware Systems Engineer & Agritech Founder",
    stage: "MVP In Progress",
    collaborationType: "Technical Co-Founder",
    compensationModel: "Equity Split (10–30%)",
    summary: "Building IoT telemetry and automated route planning for solar-powered cold storage tricycles in Southwest Nigeria.",
    details: "We have built 4 operational solar refrigeration trikes currently preserving tomato and dairy harvests for 80+ farmers in Oyo State. We need a technical co-founder to build our backend dispatch API, real-time temperature tracking dashboard, and merchant booking mobile web app.",
    skillsOffered: ["Embedded Hardware", "Solar Systems", "Field Operations", "B2B Logistics"],
    skillsNeeded: ["Next.js", "Python / FastAPI", "PostgreSQL", "IoT Telemetry (MQTT)"],
    location: "Ibadan & Lagos, Nigeria",
    postedDate: "2 days ago",
    proposalsCount: 5,
  },
  {
    id: "collab_voice_invoice",
    projectTitle: "VoiceLedger: Pidgin & Hausa Voice Accounting for Market Traders",
    creatorName: "Fatima Al-Hassan",
    creatorTier: "standard",
    creatorId: "ROX-1082",
    creatorOccupation: "AI Product Designer & Researcher",
    stage: "Idea Phase",
    collaborationType: "Lead Developer",
    compensationModel: "Revenue Share",
    summary: "Voice-driven WhatsApp accounting bot allowing informal market retailers to track credit and sales using local dialect speech.",
    details: "Over 85% of retail transactions in open markets in Kano and Onitsha happen verbally in local dialects. We are designing a lightweight WhatsApp automated agent that records sales, calculates weekly profits, and sends automated SMS debt reminders.",
    skillsOffered: ["UI/UX Design", "Market Discovery", "Customer Interviews", "Prompt Engineering"],
    skillsNeeded: ["Whisper / Voice AI", "WhatsApp Business API", "Node.js", "Redis"],
    location: "Kano & Remote",
    postedDate: "Yesterday",
    proposalsCount: 8,
  },
  {
    id: "collab_utility_maintenance",
    projectTitle: "MachinePulse: Predictive Maintenance AI for Industrial Plastic Extruders",
    creatorName: "Chidi Nnamdi",
    creatorTier: "pro",
    creatorId: "ROX-1029",
    creatorOccupation: "Industrial Automation Specialist",
    stage: "Live in Market",
    collaborationType: "Hardware / IoT Engineer",
    compensationModel: "Paid Retainer / Milestone",
    summary: "Vibration and acoustic anomaly detection sensors predicting extruder motor burnout before factory downtime occurs.",
    details: "Currently pilot deployed in 2 injection moulding factories in Ikeja industrial estate. We are looking for an IoT hardware firmware specialist to optimize microcontroller power consumption and improve edge inference speed.",
    skillsOffered: ["Industrial Sales", "Machinery Diagnostics", "Factory Access", "Seed Capital"],
    skillsNeeded: ["ESP32 / C++", "Edge Impulse / TinyML", "PCB Design", "Sensor Calibration"],
    location: "Lagos, Nigeria",
    postedDate: "3 days ago",
    proposalsCount: 3,
  },
  {
    id: "collab_fintech_reconciliation",
    projectTitle: "ReconHQ: Multi-Gateway Settlement & Chargeback Auto-Resolver",
    creatorName: "Damilola Adebayo",
    creatorTier: "pro",
    creatorId: "ROX-1005",
    creatorOccupation: "Ex-Fintech Lead Architect",
    stage: "Scaling",
    collaborationType: "Growth & Marketing",
    compensationModel: "Equity Split (10–30%)",
    summary: "Automated ledger reconciliation engine resolving Paystack, Flutterwave, and Monnify settlement discrepancies.",
    details: "Product is fully functional with 14 active corporate businesses handling over ₦400M in monthly reconciled volume. I am seeking a commercially aggressive B2B growth co-founder who can close mid-market merchant accounts.",
    skillsOffered: ["System Architecture", "Financial Ledgers", "Full-Stack Dev", "Infra Scalability"],
    skillsNeeded: ["B2B SaaS Sales", "Growth Marketing", "Fintech Partnerships", "Content Strategy"],
    location: "Lagos / Remote",
    postedDate: "4 days ago",
    proposalsCount: 12,
  },
];

interface FindCollaboratorBoardProps {
  user: any;
  demoMode?: boolean;
  onOpenPassportModal?: () => void;
}

export function FindCollaboratorBoard({
  user,
  demoMode = false,
  onOpenPassportModal,
}: FindCollaboratorBoardProps) {
  const [posts, setPosts] = useState<CollaborationPost[]>(SEEDED_COLLABORATIONS);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStage, setSelectedStage] = useState<string>("all");
  const [selectedRole, setSelectedRole] = useState<string>("all");
  const [activeProposalPost, setActiveProposalPost] = useState<CollaborationPost | null>(null);
  const [proposalPitch, setProposalPitch] = useState("");
  const [proposalSkills, setProposalSkills] = useState("");
  const [isSubmittingProposal, setIsSubmittingProposal] = useState(false);

  // New Post Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newSummary, setNewSummary] = useState("");
  const [newDetails, setNewDetails] = useState("");
  const [newStage, setNewStage] = useState<CollaborationPost["stage"]>("MVP In Progress");
  const [newRole, setNewRole] = useState<CollaborationPost["collaborationType"]>("Technical Co-Founder");
  const [newComp, setNewComp] = useState<CollaborationPost["compensationModel"]>("Equity Split (10–30%)");
  const [newSkillsOffered, setNewSkillsOffered] = useState("");
  const [newSkillsNeeded, setNewSkillsNeeded] = useState("");
  const [newLocation, setNewLocation] = useState("Lagos / Remote");

  const filteredPosts = useMemo(() => {
    return posts.filter((p) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = p.projectTitle.toLowerCase().includes(q);
        const matchSummary = p.summary.toLowerCase().includes(q);
        const matchCreator = p.creatorName.toLowerCase().includes(q);
        const matchSkillsNeeded = p.skillsNeeded.some((s) => s.toLowerCase().includes(q));
        const matchSkillsOffered = p.skillsOffered.some((s) => s.toLowerCase().includes(q));
        if (!matchTitle && !matchSummary && !matchCreator && !matchSkillsNeeded && !matchSkillsOffered) {
          return false;
        }
      }

      if (selectedStage !== "all" && p.stage !== selectedStage) return false;
      if (selectedRole !== "all" && p.collaborationType !== selectedRole) return false;

      return true;
    });
  }, [posts, searchQuery, selectedStage, selectedRole]);

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newSummary.trim()) {
      toast.error("Please provide a project title and summary.");
      return;
    }

    const newPost: CollaborationPost = {
      id: `collab_${Date.now()}`,
      projectTitle: newTitle.trim(),
      creatorName: user?.name || "Techperty Pioneer",
      creatorTier: (user?.membershipTier || "free").toLowerCase() as any,
      creatorId: user?.id ? `ROX-${1000 + (Number(user.id) % 9000)}` : "ROX-1001",
      creatorOccupation: user?.occupation || "Technology Builder",
      stage: newStage,
      collaborationType: newRole,
      compensationModel: newComp,
      summary: newSummary.trim(),
      details: newDetails.trim() || newSummary.trim(),
      skillsOffered: newSkillsOffered.split(",").map((s) => s.trim()).filter(Boolean),
      skillsNeeded: newSkillsNeeded.split(",").map((s) => s.trim()).filter(Boolean),
      location: newLocation,
      postedDate: "Just now",
      proposalsCount: 0,
    };

    setPosts([newPost, ...posts]);
    setShowCreateModal(false);
    setNewTitle("");
    setNewSummary("");
    setNewDetails("");
    setNewSkillsOffered("");
    setNewSkillsNeeded("");
    toast.success("Collaboration request published! Fellow members can now connect with you.");
  };

  const handleSendProposal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!proposalPitch.trim()) {
      toast.error("Please outline what you bring to this project.");
      return;
    }

    setIsSubmittingProposal(true);
    setTimeout(() => {
      setIsSubmittingProposal(false);
      if (activeProposalPost) {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === activeProposalPost.id ? { ...p, proposalsCount: p.proposalsCount + 1 } : p
          )
        );
      }
      setActiveProposalPost(null);
      setProposalPitch("");
      setProposalSkills("");
      toast.success(
        `Collaboration proposal sent to ${activeProposalPost?.creatorName}! They will receive your Techperty Identity Passport profile.`
      );
    }, 800);
  };

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-purple-200/80 bg-white p-6 sm:p-8 shadow-xs">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-gradient-to-br from-indigo-500/10 via-purple-500/10 to-transparent blur-3xl" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-purple-200 bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-900">
              <Handshake className="h-3.5 w-3.5 text-purple-600" />
              <span>Techperty Community Exchange</span>
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              "Find a Collaborator" Project Board
            </h1>
            <p className="text-sm leading-relaxed text-slate-600">
              Stop building in isolation. Connect with technical co-founders, hardware specialists, growth operators, and systems architects verified by the Techperty ecosystem.
            </p>
          </div>

          <Button
            onClick={() => setShowCreateModal(true)}
            className="h-11 rounded-2xl bg-purple-700 hover:bg-purple-800 text-white font-bold shadow-md shadow-purple-500/20 shrink-0"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Broadcast Project Need
          </Button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search projects by skills needed, title, tech stack (e.g. Next.js, IoT, Python)..."
              className="pl-10 rounded-xl border-purple-100 focus:border-purple-300"
            />
          </div>

          <div className="flex gap-2">
            <select
              value={selectedStage}
              onChange={(e) => setSelectedStage(e.target.value)}
              className="h-10 rounded-xl border border-purple-100 bg-white px-3 text-xs font-medium text-slate-700 outline-none focus:border-purple-400"
            >
              <option value="all">All Project Stages</option>
              <option value="Idea Phase">Idea Phase</option>
              <option value="MVP In Progress">MVP In Progress</option>
              <option value="Live in Market">Live in Market</option>
              <option value="Scaling">Scaling</option>
            </select>

            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="h-10 rounded-xl border border-purple-100 bg-white px-3 text-xs font-medium text-slate-700 outline-none focus:border-purple-400"
            >
              <option value="all">All Collaboration Roles</option>
              <option value="Technical Co-Founder">Technical Co-Founder</option>
              <option value="Lead Developer">Lead Developer</option>
              <option value="Hardware / IoT Engineer">Hardware / IoT</option>
              <option value="Growth & Marketing">Growth & Marketing</option>
              <option value="Advisory / Mentor">Advisory / Mentor</option>
            </select>
          </div>
        </div>
      </div>

      {/* Project Listings Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>Showing <strong>{filteredPosts.length}</strong> active collaboration opportunities</span>
          <span>Verified platform profiles with Identity Passport links</span>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {filteredPosts.map((post) => (
            <Card
              key={post.id}
              className="border-slate-200/80 bg-white shadow-xs transition-all hover:border-purple-300 hover:shadow-md flex flex-col justify-between"
            >
              <CardContent className="p-6 space-y-4">
                {/* Header Strip */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-11 w-11 rounded-2xl border border-purple-200/80">
                      <AvatarFallback className="bg-purple-100 font-bold text-purple-800 text-sm">
                        {post.creatorName
                          .split(" ")
                          .map((n) => n[0])
                          .slice(0, 2)
                          .join("")}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-sm text-slate-950">{post.creatorName}</span>
                        <MembershipTierBadge tier={post.creatorTier} className="text-xs py-0.5 px-2" />
                      </div>
                      <div className="text-xs text-slate-500 font-medium">
                        {post.creatorOccupation} · {post.creatorId}
                      </div>
                    </div>
                  </div>

                  <Badge
                    variant="outline"
                    className="border-purple-200 bg-purple-50 text-purple-800 text-xs font-semibold shrink-0"
                  >
                    {post.stage}
                  </Badge>
                </div>

                {/* Project Title & Summary */}
                <div>
                  <h3 className="text-base font-bold text-slate-950 leading-snug">
                    {post.projectTitle}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                    {post.summary}
                  </p>
                </div>

                {/* Role & Terms Box */}
                <div className="rounded-2xl border border-purple-100 bg-purple-50/50 p-3.5 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs uppercase font-bold text-purple-800">Looking For</span>
                    <span className="font-extrabold text-slate-900">{post.collaborationType}</span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-purple-100/60">
                    <span className="text-xs uppercase font-bold text-slate-500">Arrangement</span>
                    <span className="font-semibold text-emerald-700">{post.compensationModel}</span>
                  </div>
                </div>

                {/* Skills Needed vs Offered */}
                <div className="space-y-2 pt-1 text-xs">
                  <div>
                    <span className="text-xs uppercase tracking-wider font-bold text-slate-500 block mb-1">
                      Skills Needed:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {post.skillsNeeded.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-lg border border-purple-200 bg-purple-50 px-2 py-0.5 text-xs font-semibold text-purple-900"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="text-xs uppercase tracking-wider font-bold text-slate-400 block mb-1">
                      Skills Creator Offers:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {post.skillsOffered.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-600"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Action Bar */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-3 text-slate-500">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-purple-600" /> {post.location}
                    </span>
                    <span>·</span>
                    <span>{post.proposalsCount} proposals</span>
                  </div>

                  <Button
                    size="sm"
                    onClick={() => setActiveProposalPost(post)}
                    className="rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-semibold text-xs shadow-xs"
                  >
                    Propose Collaboration
                    <ArrowRight className="ml-1 h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Propose Collaboration Dialog */}
      {activeProposalPost && (
        <Dialog open={Boolean(activeProposalPost)} onOpenChange={(open) => !open && setActiveProposalPost(null)}>
          <DialogContent className="max-w-lg border-purple-200 bg-white p-6 rounded-3xl text-slate-900 shadow-2xl space-y-4">
            <DialogHeader className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-700">
                <Handshake className="h-4 w-4" />
                <span>Send Collaboration Proposal</span>
              </div>
              <DialogTitle className="text-xl font-bold text-slate-950">
                {activeProposalPost.projectTitle}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                Proposing to: {activeProposalPost.creatorName} ({activeProposalPost.creatorId})
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSendProposal} className="space-y-4 text-xs">
              <div className="rounded-2xl border border-purple-100 bg-purple-50/50 p-4 space-y-1 text-slate-700">
                <div className="font-semibold text-purple-950 text-xs">Project Summary</div>
                <p className="leading-relaxed">{activeProposalPost.details}</p>
              </div>

              <div>
                <label className="font-semibold text-slate-900 block mb-1">
                  What skills or experience do you bring?
                </label>
                <Input
                  value={proposalSkills}
                  onChange={(e) => setProposalSkills(e.target.value)}
                  placeholder="e.g., 4 years building Next.js & Python apps, shipped 2 B2B systems"
                  className="rounded-xl border-purple-200"
                  required
                />
              </div>

              <div>
                <label className="font-semibold text-slate-900 block mb-1">
                  Your pitch & proposed role
                </label>
                <Textarea
                  value={proposalPitch}
                  onChange={(e) => setProposalPitch(e.target.value)}
                  placeholder="Describe your interest in this project, your weekly bandwidth, and how you see the partnership working..."
                  className="rounded-xl border-purple-200 min-h-[90px]"
                  required
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-500 flex items-start gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Your verified Techperty Identity Passport will be attached to this proposal automatically.
                </span>
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  type="submit"
                  disabled={isSubmittingProposal}
                  className="flex-1 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-semibold"
                >
                  <Send className="mr-2 h-4 w-4" />
                  {isSubmittingProposal ? "Submitting..." : "Send Proposal"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setActiveProposalPost(null)}
                  className="rounded-xl border-slate-200"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Broadcast Project Need Dialog */}
      {showCreateModal && (
        <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
          <DialogContent className="max-w-xl border-purple-200 bg-white p-6 rounded-3xl text-slate-900 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <DialogHeader className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-700">
                <Rocket className="h-4 w-4" />
                <span>Publish to "Find a Collaborator" Board</span>
              </div>
              <DialogTitle className="text-xl font-bold text-slate-950">
                Broadcast a New Collaboration Need
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                Reach verified developers, founders, and specialists across the Techperty community.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleCreatePost} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-900 block mb-1">Project Name & Hook</label>
                <Input
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. SolarCold: IoT Temperature Telemetry for Agricultural Cold Storage"
                  className="rounded-xl border-purple-200"
                  required
                />
              </div>

              <div>
                <label className="font-semibold text-slate-900 block mb-1">One-Sentence Summary</label>
                <Input
                  value={newSummary}
                  onChange={(e) => setNewSummary(e.target.value)}
                  placeholder="What problem are you solving and for whom?"
                  className="rounded-xl border-purple-200"
                  required
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="font-semibold text-slate-900 block mb-1">Project Stage</label>
                  <select
                    value={newStage}
                    onChange={(e) => setNewStage(e.target.value as any)}
                    className="h-10 w-full rounded-xl border border-purple-200 bg-white px-3 text-xs"
                  >
                    <option value="Idea Phase">Idea Phase</option>
                    <option value="MVP In Progress">MVP In Progress</option>
                    <option value="Live in Market">Live in Market</option>
                    <option value="Scaling">Scaling</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-900 block mb-1">Role Needed</label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as any)}
                    className="h-10 w-full rounded-xl border border-purple-200 bg-white px-3 text-xs"
                  >
                    <option value="Technical Co-Founder">Technical Co-Founder</option>
                    <option value="Lead Developer">Lead Developer</option>
                    <option value="Hardware / IoT Engineer">Hardware / IoT Engineer</option>
                    <option value="Growth & Marketing">Growth & Marketing</option>
                    <option value="Advisory / Mentor">Advisory / Mentor</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="font-semibold text-slate-900 block mb-1">Compensation / Terms</label>
                  <select
                    value={newComp}
                    onChange={(e) => setNewComp(e.target.value as any)}
                    className="h-10 w-full rounded-xl border border-purple-200 bg-white px-3 text-xs"
                  >
                    <option value="Equity Split (10–30%)">Equity Split (10–30%)</option>
                    <option value="Revenue Share">Revenue Share</option>
                    <option value="Paid Retainer / Milestone">Paid Retainer / Milestone</option>
                    <option value="Open Source / Community">Open Source / Community</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-900 block mb-1">Location</label>
                  <Input
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    placeholder="e.g. Lagos, Nigeria / Remote"
                    className="rounded-xl border-purple-200"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-900 block mb-1">Skills You Are Looking For (comma-separated)</label>
                <Input
                  value={newSkillsNeeded}
                  onChange={(e) => setNewSkillsNeeded(e.target.value)}
                  placeholder="e.g. Next.js, Python, PostgreSQL, IoT"
                  className="rounded-xl border-purple-200"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-900 block mb-1">Skills You Currently Offer (comma-separated)</label>
                <Input
                  value={newSkillsOffered}
                  onChange={(e) => setNewSkillsOffered(e.target.value)}
                  placeholder="e.g. UI/UX Design, B2B Sales, Market Access"
                  className="rounded-xl border-purple-200"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-900 block mb-1">Detailed Description (optional)</label>
                <Textarea
                  value={newDetails}
                  onChange={(e) => setNewDetails(e.target.value)}
                  placeholder="Provide context on traction, existing customers, or technical challenges..."
                  className="rounded-xl border-purple-200 min-h-[80px]"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  type="submit"
                  className="flex-1 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-semibold"
                >
                  Publish Broadcast
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowCreateModal(false)}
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
