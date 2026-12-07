"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import {
  BookOpen,
  Search,
  Filter,
  GraduationCap,
  Sparkles,
  Award,
  Users,
  Bookmark,
  CheckCircle2,
  Clock,
  Star,
  Play,
  ArrowRight,
  ShieldCheck,
  BrainCircuit,
  Code2,
  Megaphone,
  Rocket,
  Cpu,
  Coins,
  Briefcase,
  Zap,
  ShoppingBag,
  Crown,
  Heart,
  History,
  Bot,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  COURSE_CATEGORIES,
  COURSE_CATEGORY_GROUPS,
  CourseCategoryGroup,
  CourseCategoryKey,
  LmsCourse,
  LmsEnrollment,
  LmsCertificate,
} from "@/lib/learning-constants";
import { CoursePlayer } from "./CoursePlayer";
import { MentorshipPortal } from "./MentorshipPortal";
import { CertificateViewer } from "./CertificateViewer";
import { AiLearningAssistant } from "./AiLearningAssistant";
import { toast } from "sonner";

interface LearningAcademyProps {
  user?: any;
  demoMode?: boolean;
  invalidate?: any;
}

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  ai: BrainCircuit,
  software_dev: Code2,
  digital_marketing: Megaphone,
  entrepreneurship: Rocket,
  business_automation: Cpu,
  financial_literacy: Coins,
  business_management: Briefcase,
  productivity: Zap,
  technology_innovation: Sparkles,
  e_commerce: ShoppingBag,
  leadership: Crown,
};

const GROUP_ICONS: Record<string, React.ElementType> = {
  all: BookOpen,
  business: Briefcase,
  tech_ai: BrainCircuit,
  automation: Cpu,
  growth: Megaphone,
};

export function LearningAcademy({ user, demoMode, invalidate }: LearningAcademyProps) {
  const [activeTab, setActiveTab] = useState<"catalog" | "enrolled" | "bookmarks" | "mentorship" | "certificates" | "history">("catalog");
  const [selectedGroup, setSelectedGroup] = useState<"all" | "business" | "tech_ai" | "automation" | "growth">("all");
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [courses, setCourses] = useState<LmsCourse[]>([]);
  const [loading, setLoading] = useState(true);

  // Active playing course
  const [activeCourseId, setActiveCourseId] = useState<string | null>(null);

  // Global AI Tutor state
  const [showGlobalAiTutor, setShowGlobalAiTutor] = useState(false);

  // Selected certificate preview
  const [previewCert, setPreviewCert] = useState<LmsCertificate | null>(null);

  useEffect(() => {
    loadCourses();
  }, []);

  const loadCourses = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/learning?action=courses");
      const data = await res.json();
      if (data && data.success && data.courses) {
        setCourses(data.courses);
      }
    } catch (err) {
      console.error("Failed to load courses:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleEnroll = async (courseId: string) => {
    if (demoMode) {
      toast.info("Sign in to your member account to save course progress.");
      return;
    }
    try {
      const res = await fetch("/api/learning", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "enroll", courseId }),
      });
      const data = await res.json();
      if (data && data.success) {
        toast.success(data.message || "Enrolled successfully!");
        loadCourses();
        setActiveCourseId(courseId);
      } else {
        toast.error(data?.error || "Could not enroll in course.");
      }
    } catch (err) {
      toast.error("Network error enrolling in course.");
    }
  };

  const handleToggleBookmark = async (courseId: string) => {
    if (demoMode) {
      toast.info("Sign in to bookmark courses.");
      return;
    }
    try {
      const res = await fetch("/api/learning", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "bookmark", courseId }),
      });
      const data = await res.json();
      if (data && data.success) {
        toast.success(data.message);
        setCourses((prev) =>
          prev.map((c) => (c.id === courseId ? { ...c, isBookmarked: data.isBookmarked } : c))
        );
      }
    } catch (err) {
      toast.error("Could not update bookmark.");
    }
  };

  // If currently inside an active course classroom
  if (activeCourseId) {
    return (
      <CoursePlayer
        courseId={activeCourseId}
        onBack={() => {
          setActiveCourseId(null);
          loadCourses();
        }}
        user={user}
      />
    );
  }

  const activeGroupDef = COURSE_CATEGORY_GROUPS.find((g) => g.id === selectedGroup);

  const activeSubCategories =
    selectedGroup === "all"
      ? COURSE_CATEGORIES
      : COURSE_CATEGORIES.filter((c) => activeGroupDef?.categoryKeys.includes(c.key));

  const getGroupCount = (groupId: string) => {
    if (groupId === "all") return courses.length;
    const groupDef = COURSE_CATEGORY_GROUPS.find((g) => g.id === groupId);
    if (!groupDef) return 0;
    return courses.filter((c) => groupDef.categoryKeys.includes(c.category as any)).length;
  };

  const getSubCategoryCount = (catKey: string) => {
    return courses.filter((c) => c.category === catKey).length;
  };

  // Filter courses by Group, SubCategory, and Search Query
  const filteredCourses = courses.filter((c) => {
    if (selectedGroup !== "all" && activeGroupDef) {
      if (!activeGroupDef.categoryKeys.includes(c.category as any)) {
        return false;
      }
    }
    if (selectedSubCategory !== "all") {
      if (c.category !== selectedSubCategory) {
        return false;
      }
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchSearch =
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.instructor.name.toLowerCase().includes(q) ||
        c.categoryLabel.toLowerCase().includes(q);
      if (!matchSearch) return false;
    }
    return true;
  });

  const enrolledCourses = courses.filter((c) => (c as any).userEnrollment);
  const bookmarkedCourses = courses.filter((c) => (c as any).isBookmarked);
  const completedCourses = enrolledCourses.filter((c) => (c as any).userEnrollment?.progressPct === 100);

  // Identify in-progress resume course
  const inProgressCourse = enrolledCourses.find(
    (c) => (c as any).userEnrollment?.progressPct > 0 && (c as any).userEnrollment?.progressPct < 100
  ) || enrolledCourses[0];

  return (
    <div className="space-y-8">
      {/* Academy Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-sky-100 text-sky-700">
              <GraduationCap className="h-4 w-4" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-sky-700">
              Rox Tech Learning Academy
            </span>
            <Badge className="bg-emerald-500/10 text-emerald-700 border-emerald-200 text-xs font-semibold px-2 py-0.5">
              Live LMS
            </Badge>
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Professional Engineering, AI & Commercial Mastery
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 max-w-2xl">
            Practical curricula, hands-on capstone assignments, accredited certificates, and 1-on-1 mentorship designed for high-velocity builders.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <Button
            onClick={() => setShowGlobalAiTutor(true)}
            variant="outline"
            className="flex-1 sm:flex-initial justify-center rounded-xl border-sky-300 bg-sky-50 text-sky-800 hover:bg-sky-100 text-xs font-semibold shadow-xs whitespace-nowrap"
          >
            <Sparkles className="mr-1.5 h-3.5 w-3.5 shrink-0 text-sky-600" /> Ask AI Tutor
          </Button>

          <a
            href="/verify-certificate"
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-xs whitespace-nowrap"
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" /> Verify Credential
          </a>
        </div>
      </div>

      {/* Resume Learning Hero Banner (if member has active courses) */}
      {inProgressCourse && (
        <div className="relative overflow-hidden rounded-3xl border border-sky-200/80 bg-gradient-to-r from-[#071b42] via-slate-900 to-indigo-950 p-6 sm:p-8 text-white shadow-lg">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <div className="flex items-center gap-2">
                <Badge className="bg-sky-500/20 text-sky-300 border-sky-400/30 text-xs font-semibold px-2 py-0.5">
                  Resume Your Learning Path
                </Badge>
                <span className="text-xs text-slate-400">
                  {(inProgressCourse as any).userEnrollment?.progressPct || 0}% Completed
                </span>
              </div>
              <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                {inProgressCourse.title}
              </h3>
              <p className="text-xs text-slate-300 line-clamp-2">
                {inProgressCourse.description}
              </p>
              <div className="w-full max-w-md pt-2">
                <Progress
                  value={(inProgressCourse as any).userEnrollment?.progressPct || 0}
                  className="h-2 bg-white/10"
                />
              </div>
            </div>

            <Button
              onClick={() => setActiveCourseId(inProgressCourse.id)}
              className="rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white font-bold text-xs sm:text-sm px-6 h-12 shadow-lg shadow-sky-500/25 shrink-0"
            >
              <Play className="mr-2 h-4 w-4 fill-white" /> Resume Lesson
            </Button>
          </div>
        </div>
      )}

      {/* Main Tabs Ribbon */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 border-b border-slate-200/80 pb-3 text-xs font-semibold">
        <button
          type="button"
          onClick={() => setActiveTab("catalog")}
          className={`flex items-center justify-center sm:justify-start gap-2 rounded-xl px-3 py-2.5 sm:px-4 sm:py-2 transition min-w-0 whitespace-nowrap ${
            activeTab === "catalog"
              ? "bg-[#071b42] border border-[#071b42] text-white shadow-xs"
              : "border border-slate-200/70 sm:border-transparent bg-white sm:bg-transparent text-slate-600 hover:bg-slate-100"
          }`}
        >
          <BookOpen className="h-4 w-4 shrink-0" />
          <span className="truncate">All Courses ({courses.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("enrolled")}
          className={`flex items-center justify-center sm:justify-start gap-2 rounded-xl px-3 py-2.5 sm:px-4 sm:py-2 transition min-w-0 whitespace-nowrap ${
            activeTab === "enrolled"
              ? "bg-[#071b42] border border-[#071b42] text-white shadow-xs"
              : "border border-slate-200/70 sm:border-transparent bg-white sm:bg-transparent text-slate-600 hover:bg-slate-100"
          }`}
        >
          <GraduationCap className="h-4 w-4 shrink-0" />
          <span className="truncate">My Enrolled ({enrolledCourses.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("bookmarks")}
          className={`flex items-center justify-center sm:justify-start gap-2 rounded-xl px-3 py-2.5 sm:px-4 sm:py-2 transition min-w-0 whitespace-nowrap ${
            activeTab === "bookmarks"
              ? "bg-[#071b42] border border-[#071b42] text-white shadow-xs"
              : "border border-slate-200/70 sm:border-transparent bg-white sm:bg-transparent text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Bookmark className="h-4 w-4 shrink-0" />
          <span className="truncate">Saved Bookmarks ({bookmarkedCourses.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("mentorship")}
          className={`flex items-center justify-center sm:justify-start gap-2 rounded-xl px-3 py-2.5 sm:px-4 sm:py-2 transition min-w-0 whitespace-nowrap ${
            activeTab === "mentorship"
              ? "bg-[#071b42] border border-[#071b42] text-white shadow-xs"
              : "border border-slate-200/70 sm:border-transparent bg-white sm:bg-transparent text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Users className="h-4 w-4 shrink-0" />
          <span className="truncate">1-on-1 Mentorship</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("certificates")}
          className={`flex items-center justify-center sm:justify-start gap-2 rounded-xl px-3 py-2.5 sm:px-4 sm:py-2 transition min-w-0 whitespace-nowrap ${
            activeTab === "certificates"
              ? "bg-[#071b42] border border-[#071b42] text-white shadow-xs"
              : "border border-slate-200/70 sm:border-transparent bg-white sm:bg-transparent text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Award className="h-4 w-4 shrink-0" />
          <span className="truncate">Certificates ({completedCourses.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("history")}
          className={`flex items-center justify-center sm:justify-start gap-2 rounded-xl px-3 py-2.5 sm:px-4 sm:py-2 transition min-w-0 whitespace-nowrap ${
            activeTab === "history"
              ? "bg-[#071b42] border border-[#071b42] text-white shadow-xs"
              : "border border-slate-200/70 sm:border-transparent bg-white sm:bg-transparent text-slate-600 hover:bg-slate-100"
          }`}
        >
          <History className="h-4 w-4 shrink-0" />
          <span className="truncate">Learning Stats</span>
        </button>
      </div>

      {/* Tab 1: Course Catalog */}
      {activeTab === "catalog" && (
        <div className="space-y-6">
          {/* Search Bar & Stats */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search courses, instructors, topics..."
                className="pl-10 pr-16 h-10 text-xs sm:text-sm rounded-xl border-slate-200 bg-white"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-2.5 text-xs text-slate-400 hover:text-slate-600 font-medium"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="text-xs text-slate-500 font-medium">
              Showing <span className="font-bold text-slate-900">{filteredCourses.length}</span> of {courses.length} courses
            </div>
          </div>

          {/* Grouped Major Heading Category Buttons */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Major Learning Tracks
              </span>
              {(selectedGroup !== "all" || selectedSubCategory !== "all" || searchQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedGroup("all");
                    setSelectedSubCategory("all");
                    setSearchQuery("");
                  }}
                  className="text-xs font-semibold text-sky-600 hover:text-sky-800"
                >
                  Reset all filters
                </button>
              )}
            </div>

            {/* Row of 5 Organized Major Track Buttons */}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 sm:gap-2.5">
              {/* All Courses Button */}
              <button
                type="button"
                onClick={() => {
                  setSelectedGroup("all");
                  setSelectedSubCategory("all");
                }}
                className={`flex items-center justify-between sm:justify-start gap-2 rounded-2xl px-3 py-2.5 sm:px-4 text-xs font-bold transition shadow-xs min-w-0 ${
                  selectedGroup === "all"
                    ? "bg-[#071b42] text-white shadow-md shadow-[#071b42]/20"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300"
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <BookOpen className={`h-4 w-4 shrink-0 ${selectedGroup === "all" ? "text-sky-300" : "text-slate-500"}`} />
                  <span className="truncate">All Courses</span>
                </span>
                <span className={`ml-1 shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${
                  selectedGroup === "all" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                }`}>
                  {getGroupCount("all")}
                </span>
              </button>

              {/* Major Group Buttons */}
              {COURSE_CATEGORY_GROUPS.map((grp) => {
                const Icon = GROUP_ICONS[grp.id] || Briefcase;
                const isSelected = selectedGroup === grp.id;
                const count = getGroupCount(grp.id);

                return (
                  <button
                    key={grp.id}
                    type="button"
                    onClick={() => {
                      setSelectedGroup(grp.id);
                      setSelectedSubCategory("all");
                    }}
                    className={`flex items-center justify-between sm:justify-start gap-2 rounded-2xl px-3 py-2.5 sm:px-4 text-xs font-bold transition shadow-xs min-w-0 ${
                      isSelected
                        ? "bg-[#071b42] text-white shadow-md shadow-[#071b42]/20"
                        : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300"
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Icon className={`h-4 w-4 shrink-0 ${isSelected ? "text-sky-300" : "text-slate-500"}`} />
                      <span className="truncate">{grp.label}</span>
                    </span>
                    <span className={`ml-1 shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${
                      isSelected ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                    }`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Sub-Category Refinement Drawer / Bar */}
            <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-r from-slate-50 via-slate-50/70 to-sky-50/30 p-3.5 space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                  <Filter className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  {selectedGroup === "all" ? "Filter by Specific Topic:" : `${activeGroupDef?.label} Specializations:`}
                </span>
                <span className="text-xs text-slate-500">
                  {selectedGroup !== "all" && activeGroupDef?.description}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedSubCategory("all")}
                  className={`rounded-xl px-3 py-1.5 text-xs font-medium whitespace-nowrap transition ${
                    selectedSubCategory === "all"
                      ? "bg-sky-600 text-white font-semibold shadow-xs"
                      : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  All {selectedGroup === "all" ? "Topics" : activeGroupDef?.shortLabel} ({getGroupCount(selectedGroup)})
                </button>

                {activeSubCategories.map((sub) => {
                  const SubIcon = CATEGORY_ICONS[sub.key] || BookOpen;
                  const isSubSelected = selectedSubCategory === sub.key;
                  const subCount = getSubCategoryCount(sub.key);

                  return (
                    <button
                      key={sub.key}
                      type="button"
                      onClick={() => setSelectedSubCategory(isSubSelected ? "all" : sub.key)}
                      className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs whitespace-nowrap transition ${
                        isSubSelected
                          ? "bg-sky-600 text-white font-semibold shadow-xs"
                          : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                    >
                      <SubIcon className="h-3.5 w-3.5 shrink-0" />
                      <span>{sub.label}</span>
                      <span className={`text-xs ml-0.5 ${isSubSelected ? "text-white/90" : "text-slate-500"}`}>
                        ({subCount})
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Course Grid */}
          {loading ? (
            <div className="flex h-64 items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-sky-600 border-t-transparent" />
            </div>
          ) : filteredCourses.length === 0 ? (
            <Card className="border-slate-200 p-12 text-center space-y-3">
              <BookOpen className="h-10 w-10 mx-auto text-slate-400" />
              <div className="text-base font-bold text-slate-900">No courses found</div>
              <p className="text-xs text-slate-500">
                Try selecting another category or clearing your search term.
              </p>
              <Button
                onClick={() => {
                  setSelectedGroup("all");
                  setSelectedSubCategory("all");
                  setSearchQuery("");
                }}
                variant="outline"
                className="rounded-xl text-xs"
              >
                Reset Filters
              </Button>
            </Card>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {filteredCourses.map((course) => {
                const enr = (course as any).userEnrollment;
                const isBookmarked = (course as any).isBookmarked;

                return (
                  <Card
                    key={course.id}
                    className="group flex flex-col justify-between overflow-hidden border-slate-200/90 transition hover:border-sky-300 hover:shadow-xl shadow-xs"
                  >
                    <div>
                      {/* Cover Image & Category Badges */}
                      <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
                        <img
                          src={course.coverImage}
                          alt={course.title}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-black/20" />

                        {/* Top Overlay Badges */}
                        <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                          <Badge className="bg-[#071b42]/90 backdrop-blur-md text-white text-xs font-semibold px-2.5 py-1 border-0">
                            {course.categoryLabel}
                          </Badge>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleBookmark(course.id);
                            }}
                            className={`flex h-8 w-8 items-center justify-center rounded-full bg-white/90 backdrop-blur-md transition hover:scale-110 ${
                              isBookmarked ? "text-rose-600" : "text-slate-600 hover:text-rose-500"
                            }`}
                          >
                            <Bookmark className={`h-4 w-4 ${isBookmarked ? "fill-rose-600" : ""}`} />
                          </button>
                        </div>

                        {/* Bottom Overlay Info */}
                        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-white/90 font-medium">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" /> {course.duration}
                          </span>
                          <span className="bg-black/40 px-2 py-0.5 rounded-md backdrop-blur-xs">
                            {course.difficultyLevel}
                          </span>
                        </div>
                      </div>

                      <CardHeader className="p-5 pb-3">
                        <button
                          type="button"
                          onClick={() => setActiveCourseId(course.id)}
                          className="text-left"
                        >
                          <CardTitle className="text-base sm:text-lg font-bold text-slate-900 group-hover:text-sky-700 transition line-clamp-2">
                            {course.title}
                          </CardTitle>
                        </button>
                        <CardDescription className="text-xs text-slate-500 line-clamp-2 mt-1">
                          {course.description}
                        </CardDescription>
                      </CardHeader>

                      {/* Instructor & Rating Row */}
                      <div className="px-5 py-2 flex items-center justify-between text-xs text-slate-600 border-t border-slate-100">
                        <span className="font-medium text-slate-800 truncate">
                          {course.instructor.name}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          <span className="font-bold text-slate-900">{course.rating.toFixed(1)}</span>
                          <span className="text-slate-400 text-xs">({course.reviewCount})</span>
                        </div>
                      </div>
                    </div>

                    {/* Card Footer: Enroll / Resume Action */}
                    <CardContent className="p-5 pt-3">
                      {enr ? (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                            <span>Progress</span>
                            <span>{enr.progressPct}%</span>
                          </div>
                          <Progress value={enr.progressPct} className="h-1.5 bg-slate-100" />
                          <Button
                            onClick={() => setActiveCourseId(course.id)}
                            className="w-full mt-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-semibold text-xs h-10 shadow-sm"
                          >
                            <Play className="mr-1.5 h-3.5 w-3.5 fill-white" /> Continue Learning
                          </Button>
                        </div>
                      ) : (
                        <Button
                          onClick={() => handleEnroll(course.id)}
                          className="w-full rounded-xl bg-[#071b42] hover:bg-[#0b2554] text-white font-semibold text-xs h-10 shadow-sm"
                        >
                          Enroll in Course <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Enrolled Courses */}
      {activeTab === "enrolled" && (
        <div className="space-y-6">
          {enrolledCourses.length === 0 ? (
            <Card className="border-slate-200 p-12 text-center space-y-3">
              <GraduationCap className="h-10 w-10 mx-auto text-slate-400" />
              <div className="text-base font-bold text-slate-900">No active enrolments yet</div>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Explore our catalog of 11 industry specializations and enroll to start tracking your progress.
              </p>
              <Button onClick={() => setActiveTab("catalog")} className="rounded-xl bg-[#071b42] text-xs">
                Explore Course Catalog
              </Button>
            </Card>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {enrolledCourses.map((course) => {
                const enr = (course as any).userEnrollment;
                return (
                  <Card key={course.id} className="border-slate-200 shadow-xs flex flex-col justify-between">
                    <CardHeader className="p-5 pb-3">
                      <Badge className="w-fit bg-sky-100 text-sky-800 text-xs font-semibold px-2 py-0.5 border-0">
                        {course.categoryLabel}
                      </Badge>
                      <CardTitle className="text-base font-bold text-slate-900 mt-2 line-clamp-1">
                        {course.title}
                      </CardTitle>
                      <div className="text-xs text-slate-500">{course.instructor.name}</div>
                    </CardHeader>
                    <CardContent className="p-5 pt-0 space-y-3">
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold text-slate-700">
                          <span>Curriculum Progress</span>
                          <span>{enr.progressPct}%</span>
                        </div>
                        <Progress value={enr.progressPct} className="h-2 bg-slate-100" />
                      </div>

                      <Button
                        onClick={() => setActiveCourseId(course.id)}
                        className="w-full rounded-xl bg-[#071b42] hover:bg-[#0b2554] text-white text-xs h-10 font-semibold"
                      >
                        <Play className="mr-1.5 h-3.5 w-3.5 fill-white" /> Open Classroom
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Bookmarks */}
      {activeTab === "bookmarks" && (
        <div className="space-y-6">
          {bookmarkedCourses.length === 0 ? (
            <Card className="border-slate-200 p-12 text-center space-y-3">
              <Bookmark className="h-10 w-10 mx-auto text-slate-400" />
              <div className="text-base font-bold text-slate-900">No bookmarked courses</div>
              <p className="text-xs text-slate-500">
                Click the bookmark icon on any course card to save it for later review.
              </p>
            </Card>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {bookmarkedCourses.map((course) => (
                <Card key={course.id} className="border-slate-200 shadow-xs">
                  <CardHeader className="p-5">
                    <Badge variant="outline" className="w-fit text-xs font-semibold px-2 py-0.5">
                      {course.categoryLabel}
                    </Badge>
                    <CardTitle className="text-base font-bold text-slate-900 mt-1 line-clamp-2">
                      {course.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-5 pt-0">
                    <Button
                      onClick={() => setActiveCourseId(course.id)}
                      className="w-full rounded-xl bg-[#071b42] text-white text-xs font-semibold"
                    >
                      View Course
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: 1-on-1 Mentorship */}
      {activeTab === "mentorship" && <MentorshipPortal user={user} />}

      {/* Tab 5: Accredited Certificates */}
      {activeTab === "certificates" && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-amber-200 bg-amber-50/60 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-md">
                <Award className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-amber-950">
                  Accredited Rox Tech Certifications
                </h3>
                <p className="text-xs text-amber-900">
                  Certificates are automatically generated upon passing quizzes and completing curriculum capstones.
                </p>
              </div>
            </div>

            <a
              href="/verify-certificate"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-bold text-amber-950 shadow-xs hover:bg-amber-100/50 whitespace-nowrap"
            >
              Public Verification Desk <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </a>
          </div>

          {completedCourses.length === 0 ? (
            <Card className="border-slate-200 p-12 text-center space-y-3">
              <Award className="h-10 w-10 mx-auto text-slate-400" />
              <div className="text-base font-bold text-slate-900">No certificates issued yet</div>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Complete all lessons in a course to claim your cryptographic certificate of academic mastery.
              </p>
            </Card>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2">
              {completedCourses.map((c) => (
                <Card key={c.id} className="border-slate-200 p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <Badge className="bg-emerald-600 text-white text-xs font-semibold px-2.5 py-0.5">Certified Graduate</Badge>
                    <span className="text-xs font-mono text-slate-400">100% Mastery</span>
                  </div>
                  <div>
                    <h4 className="text-lg font-bold text-slate-900">{c.title}</h4>
                    <div className="text-xs text-slate-500 mt-0.5">Faculty: {c.instructor.name}</div>
                  </div>
                  <Button
                    onClick={() => setActiveCourseId(c.id)}
                    className="w-full rounded-xl bg-[#071b42] text-white text-xs font-semibold"
                  >
                    <Award className="mr-1.5 h-4 w-4" /> Open Certificate Viewer
                  </Button>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 6: Learning Stats & History */}
      {activeTab === "history" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="border-slate-200 p-6 text-center space-y-1">
              <div className="text-3xl font-extrabold text-[#071b42]">{enrolledCourses.length}</div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Courses Enrolled
              </div>
            </Card>

            <Card className="border-slate-200 p-6 text-center space-y-1">
              <div className="text-3xl font-extrabold text-emerald-600">{completedCourses.length}</div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Certificates Earned
              </div>
            </Card>

            <Card className="border-slate-200 p-6 text-center space-y-1">
              <div className="text-3xl font-extrabold text-sky-600">
                {enrolledCourses.reduce((acc, c) => acc + (c as any).userEnrollment?.progressPct, 0) || 0}
              </div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Cumulative Progress Pts
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Global AI Learning Tutor Modal */}
      {showGlobalAiTutor && (
        <AiLearningAssistant
          isOpen={showGlobalAiTutor}
          onClose={() => setShowGlobalAiTutor(false)}
        />
      )}
    </div>
  );
}
