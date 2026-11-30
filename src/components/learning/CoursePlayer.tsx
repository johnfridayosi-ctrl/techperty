"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Play,
  FileText,
  HelpCircle,
  UploadCloud,
  Award,
  ChevronRight,
  ChevronDown,
  Sparkles,
  Star,
  Send,
  Download,
  ExternalLink,
  BookOpen,
  Clock,
  User,
  ShieldCheck,
  Check,
  Bot,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  LmsCourse,
  LmsModule,
  LmsLesson,
  LmsEnrollment,
  LmsCertificate,
  CourseReview,
} from "@/lib/learning-constants";
import { CertificateViewer } from "./CertificateViewer";
import { AiLearningAssistant } from "./AiLearningAssistant";
import { toast } from "sonner";

interface CoursePlayerProps {
  courseId: string;
  onBack: () => void;
  user?: any;
}

export function CoursePlayer({ courseId, onBack, user }: CoursePlayerProps) {
  const [course, setCourse] = useState<LmsCourse | null>(null);
  const [reviews, setReviews] = useState<CourseReview[]>([]);
  const [enrollment, setEnrollment] = useState<LmsEnrollment | null>(null);
  const [certificate, setCertificate] = useState<LmsCertificate | null>(null);
  const [loading, setLoading] = useState(true);

  // Active lesson state
  const [activeLesson, setActiveLesson] = useState<LmsLesson | null>(null);
  const [activeTab, setActiveTab] = useState<"content" | "quiz" | "assignment" | "reviews">("content");
  const [showAiAssistant, setShowAiAssistant] = useState(false);
  const [showCertificateModal, setShowCertificateModal] = useState(false);

  // Quiz Runner State
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizResult, setQuizResult] = useState<any | null>(null);
  const [quizSubmitting, setQuizSubmitting] = useState(false);

  // Assignment Submitter State
  const [assignmentContent, setAssignmentContent] = useState("");
  const [assignmentFileUrl, setAssignmentFileUrl] = useState("");
  const [assignmentSubmitting, setAssignmentSubmitting] = useState(false);

  // Review Form State
  const [newRating, setNewRating] = useState(5);
  const [newReviewComment, setNewReviewComment] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  // Claim Certificate State
  const [claimingCert, setClaimingCert] = useState(false);

  useEffect(() => {
    loadCourseDetails();
  }, [courseId]);

  const loadCourseDetails = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/learning?action=course-detail&id=${encodeURIComponent(courseId)}`);
      const data = await res.json();
      if (data && data.success && data.course) {
        setCourse(data.course);
        setReviews(data.reviews || []);
        setEnrollment(data.enrollment || null);
        setCertificate(data.certificate || null);

        // Determine starting lesson (resume learning or first lesson)
        if (data.course.modules && data.course.modules.length > 0) {
          const allLessons = data.course.modules.flatMap((m: LmsModule) => m.lessons);
          if (data.enrollment?.lastLessonId) {
            const last = allLessons.find((l: LmsLesson) => l.id === data.enrollment.lastLessonId);
            setActiveLesson(last || allLessons[0]);
          } else {
            setActiveLesson(allLessons[0] || null);
          }
        }
      } else {
        toast.error("Could not load course curriculum.");
      }
    } catch (err) {
      console.error("Course load error:", err);
      toast.error("Error connecting to course player.");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleLessonComplete = async (lesson: LmsLesson) => {
    try {
      const res = await fetch("/api/learning", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "mark-complete",
          courseId,
          lessonId: lesson.id,
        }),
      });
      const data = await res.json();
      if (data && data.success) {
        toast.success(data.message);
        setEnrollment((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            progressPct: data.progressPct,
            completedLessonIds: data.completedLessons,
            lastLessonId: lesson.id,
          };
        });
      } else {
        toast.error(data?.error || "Could not mark lesson complete.");
      }
    } catch (err) {
      toast.error("Network error while updating progress.");
    }
  };

  const handleSubmitQuiz = async (quizId: string) => {
    setQuizSubmitting(true);
    try {
      const res = await fetch("/api/learning", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "submit-quiz",
          courseId,
          quizId,
          answers: quizAnswers,
        }),
      });
      const data = await res.json();
      if (data && data.success) {
        setQuizSubmitted(true);
        setQuizResult(data);
        if (data.passed) {
          toast.success(data.message);
          if (activeLesson) {
            handleToggleLessonComplete(activeLesson);
          }
        } else {
          toast.warning(data.message);
        }
      } else {
        toast.error(data?.error || "Quiz submission failed.");
      }
    } catch (err) {
      toast.error("Error submitting quiz answers.");
    } finally {
      setQuizSubmitting(false);
    }
  };

  const handleSubmitAssignment = async (assignmentId: string) => {
    if (!assignmentContent.trim()) {
      toast.error("Please enter your submission text or architectural blueprint.");
      return;
    }
    setAssignmentSubmitting(true);
    try {
      const res = await fetch("/api/learning", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "submit-assignment",
          courseId,
          assignmentId,
          content: assignmentContent,
          fileUrl: assignmentFileUrl || undefined,
        }),
      });
      const data = await res.json();
      if (data && data.success) {
        toast.success(data.message);
        if (activeLesson) {
          handleToggleLessonComplete(activeLesson);
        }
        loadCourseDetails();
      } else {
        toast.error(data?.error || "Assignment upload failed.");
      }
    } catch (err) {
      toast.error("Network error submitting assignment.");
    } finally {
      setAssignmentSubmitting(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!newReviewComment.trim()) {
      toast.error("Please write a brief comment.");
      return;
    }
    setReviewSubmitting(true);
    try {
      const res = await fetch("/api/learning", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "review",
          courseId,
          rating: newRating,
          comment: newReviewComment,
        }),
      });
      const data = await res.json();
      if (data && data.success) {
        toast.success(data.message);
        setNewReviewComment("");
        loadCourseDetails();
      } else {
        toast.error(data?.error || "Review submission failed.");
      }
    } catch (err) {
      toast.error("Error posting review.");
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleClaimCertificate = async () => {
    setClaimingCert(true);
    try {
      const res = await fetch("/api/learning", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate-certificate",
          courseId,
        }),
      });
      const data = await res.json();
      if (data && data.success && data.certificate) {
        setCertificate(data.certificate);
        setShowCertificateModal(true);
        toast.success("Certificate issued and registered!");
      } else {
        toast.error(data?.error || "Failed to generate certificate.");
      }
    } catch (err) {
      toast.error("Network error claiming certificate.");
    } finally {
      setClaimingCert(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-96 flex-col items-center justify-center space-y-3">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-sky-600 border-t-transparent" />
        <div className="text-sm font-medium text-slate-500">Loading interactive classroom...</div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="text-center py-16 space-y-4">
        <div className="text-lg font-bold text-slate-900">Course not found.</div>
        <Button onClick={onBack} variant="outline" className="rounded-xl">
          <ArrowLeft className="mr-2 h-4 w-4" /> Return to Academy
        </Button>
      </div>
    );
  }

  const allLessons = course.modules.flatMap((m) => m.lessons);
  const currentLessonIndex = activeLesson ? allLessons.findIndex((l) => l.id === activeLesson.id) : 0;
  const isLessonCompleted = (lessonId: string) => Boolean(enrollment?.completedLessonIds?.includes(lessonId));
  const progressPct = enrollment?.progressPct || 0;
  const canClaimCertificate = progressPct >= 80;

  return (
    <div className="space-y-6">
      {/* Top Bar Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <Button
            onClick={onBack}
            variant="ghost"
            size="sm"
            className="rounded-xl hover:bg-slate-100 text-slate-600"
          >
            <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to Academy
          </Button>

          <div className="hidden sm:block h-6 w-px bg-slate-200" />

          <div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs uppercase font-bold text-sky-700 bg-sky-50 border-sky-200 px-2 py-0.5">
                {course.categoryLabel}
              </Badge>
              <span className="text-xs text-slate-400 font-medium">· {course.difficultyLevel}</span>
            </div>
            <h1 className="text-base sm:text-lg font-bold text-slate-900 line-clamp-1">{course.title}</h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Progress Tracker */}
          <div className="hidden md:flex flex-col items-end gap-1">
            <div className="text-xs font-semibold text-slate-700">
              {progressPct}% Completed
            </div>
            <div className="w-32">
              <Progress value={progressPct} className="h-2 bg-slate-100" />
            </div>
          </div>

          {/* Certificate Claim Pill */}
          {certificate ? (
            <Button
              onClick={() => setShowCertificateModal(true)}
              size="sm"
              className="rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-bold text-xs shadow-sm shadow-amber-500/20"
            >
              <Award className="mr-1.5 h-4 w-4" /> View Certificate
            </Button>
          ) : canClaimCertificate ? (
            <Button
              onClick={handleClaimCertificate}
              disabled={claimingCert}
              size="sm"
              className="rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs shadow-sm shadow-emerald-600/20 animate-pulse"
            >
              <Award className="mr-1.5 h-4 w-4" />
              {claimingCert ? "Generating..." : "Claim Certificate"}
            </Button>
          ) : null}

          {/* AI Tutor Toggle */}
          <Button
            onClick={() => setShowAiAssistant(!showAiAssistant)}
            variant="outline"
            size="sm"
            className="rounded-xl border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100 font-medium text-xs shadow-xs"
          >
            <Sparkles className="mr-1.5 h-3.5 w-3.5 text-sky-600" />
            {showAiAssistant ? "Hide AI Tutor" : "Ask AI Tutor"}
          </Button>
        </div>
      </div>

      {/* Main Classroom Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6">
        {/* Left Column: Lesson Content & Interactive Player */}
        <div className="space-y-6">
          {activeLesson ? (
            <Card className="overflow-hidden border-slate-200/90 shadow-sm">
              {/* Video Player Header (if lesson has video) */}
              {activeLesson.videoUrl && (
                <div className="relative aspect-video w-full bg-slate-950">
                  <iframe
                    src={
                      activeLesson.videoUrl.includes("youtube.com") || activeLesson.videoUrl.includes("youtu.be")
                        ? activeLesson.videoUrl.replace("watch?v=", "embed/")
                        : activeLesson.videoUrl
                    }
                    title={activeLesson.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                </div>
              )}

              {/* Lesson Nav & Title Header */}
              <CardHeader className="border-b border-slate-100 bg-slate-50/50 pb-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge className="bg-sky-100 text-sky-800 text-xs font-semibold px-2 py-0.5 border-0">
                        Lesson {currentLessonIndex + 1} of {allLessons.length}
                      </Badge>
                      <span className="flex items-center gap-1 text-xs text-slate-500">
                        <Clock className="h-3 w-3" /> {activeLesson.durationMinutes} mins
                      </span>
                    </div>
                    <CardTitle className="text-xl font-bold text-slate-900">{activeLesson.title}</CardTitle>
                    <CardDescription className="text-xs text-slate-500">
                      {activeLesson.description}
                    </CardDescription>
                  </div>

                  <Button
                    onClick={() => handleToggleLessonComplete(activeLesson)}
                    variant={isLessonCompleted(activeLesson.id) ? "outline" : "default"}
                    size="sm"
                    className={`rounded-xl text-xs font-semibold ${
                      isLessonCompleted(activeLesson.id)
                        ? "border-emerald-300 text-emerald-700 bg-emerald-50 hover:bg-emerald-100"
                        : "bg-[#071b42] text-white hover:bg-[#0b2554]"
                    }`}
                  >
                    {isLessonCompleted(activeLesson.id) ? (
                      <>
                        <CheckCircle2 className="mr-1.5 h-3.5 w-3.5 text-emerald-600" /> Completed
                      </>
                    ) : (
                      <>
                        <Circle className="mr-1.5 h-3.5 w-3.5" /> Mark as Done
                      </>
                    )}
                  </Button>
                </div>

                {/* Sub-Tabs: Notes, Quiz, Assignment */}
                <div className="mt-4 flex gap-2 border-t border-slate-200/60 pt-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab("content")}
                    className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      activeTab === "content"
                        ? "bg-[#071b42] text-white"
                        : "bg-white text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <FileText className="h-3.5 w-3.5" /> Reading Notes
                  </button>

                  {activeLesson.quiz && (
                    <button
                      type="button"
                      onClick={() => setActiveTab("quiz")}
                      className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                        activeTab === "quiz"
                          ? "bg-amber-600 text-white"
                          : "bg-white text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      <HelpCircle className="h-3.5 w-3.5" /> Interactive Quiz
                    </button>
                  )}

                  {activeLesson.assignment && (
                    <button
                      type="button"
                      onClick={() => setActiveTab("assignment")}
                      className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                        activeTab === "assignment"
                          ? "bg-purple-600 text-white"
                          : "bg-white text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      <UploadCloud className="h-3.5 w-3.5" /> Assignment Upload
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setActiveTab("reviews")}
                    className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      activeTab === "reviews"
                        ? "bg-sky-600 text-white"
                        : "bg-white text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <Star className="h-3.5 w-3.5" /> Reviews ({reviews.length})
                  </button>
                </div>
              </CardHeader>

              {/* Lesson Body Content */}
              <CardContent className="p-6">
                {activeTab === "content" && (
                  <div className="space-y-6">
                    {activeLesson.readingContent ? (
                      <div className="prose prose-slate max-w-none text-sm leading-relaxed whitespace-pre-line">
                        {activeLesson.readingContent}
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-slate-100 bg-slate-50 p-6 text-center text-sm text-slate-500">
                        Watch the lecture above to absorb the core concepts, then complete the quiz to verify your progress.
                      </div>
                    )}

                    {/* Lesson Navigation Bottom Controls */}
                    <div className="flex items-center justify-between border-t border-slate-100 pt-6">
                      <Button
                        disabled={currentLessonIndex === 0}
                        onClick={() => setActiveLesson(allLessons[currentLessonIndex - 1])}
                        variant="outline"
                        size="sm"
                        className="rounded-xl text-xs"
                      >
                        Previous Lesson
                      </Button>

                      <Button
                        disabled={currentLessonIndex === allLessons.length - 1}
                        onClick={() => setActiveLesson(allLessons[currentLessonIndex + 1])}
                        className="rounded-xl bg-[#071b42] hover:bg-[#0b2554] text-white text-xs"
                      >
                        Next Lesson <ChevronRight className="ml-1 h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                )}

                {/* Quiz Runner Tab */}
                {activeTab === "quiz" && activeLesson.quiz && (
                  <div className="space-y-6">
                    <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-sm font-bold text-amber-950">{activeLesson.quiz.title}</div>
                          <div className="text-xs text-amber-800 mt-0.5">
                            Minimum Passing Score: {activeLesson.quiz.passingScorePct}%
                          </div>
                        </div>
                        <Badge className="bg-amber-600 text-white text-xs">
                          {activeLesson.quiz.questions.length} Questions
                        </Badge>
                      </div>
                    </div>

                    <div className="space-y-6">
                      {activeLesson.quiz.questions.map((q, qIndex) => (
                        <div key={q.id} className="rounded-2xl border border-slate-200 p-4 space-y-3">
                          <div className="font-semibold text-slate-900 text-sm">
                            {qIndex + 1}. {q.question}
                          </div>

                          <div className="space-y-2">
                            {q.options.map((opt, optIndex) => {
                              const isSelected = quizAnswers[q.id] === optIndex;
                              const isSubmitted = quizSubmitted;
                              const isCorrect = q.correctOptionIndex === optIndex;

                              let optClass = "border-slate-200 hover:border-slate-300 hover:bg-slate-50";
                              if (isSelected) optClass = "border-sky-500 bg-sky-50/60 ring-1 ring-sky-400";
                              if (isSubmitted && isCorrect) optClass = "border-emerald-500 bg-emerald-50 text-emerald-900 font-medium";
                              if (isSubmitted && isSelected && !isCorrect) optClass = "border-rose-400 bg-rose-50 text-rose-900";

                              return (
                                <button
                                  key={optIndex}
                                  type="button"
                                  onClick={() => {
                                    if (!quizSubmitted) {
                                      setQuizAnswers((prev) => ({ ...prev, [q.id]: optIndex }));
                                    }
                                  }}
                                  className={`w-full text-left rounded-xl border p-3 text-xs transition flex items-start gap-2.5 ${optClass}`}
                                >
                                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-slate-300 text-xs font-bold">
                                    {String.fromCharCode(65 + optIndex)}
                                  </span>
                                  <span className="flex-1 mt-0.5">{opt}</span>
                                  {isSubmitted && isCorrect && (
                                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                                  )}
                                </button>
                              );
                            })}
                          </div>

                          {quizSubmitted && (
                            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
                              <span className="font-semibold text-slate-800">Explanation:</span> {q.explanation}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                      {quizSubmitted ? (
                        <Button
                          onClick={() => {
                            setQuizSubmitted(false);
                            setQuizAnswers({});
                            setQuizResult(null);
                          }}
                          variant="outline"
                          size="sm"
                          className="rounded-xl text-xs"
                        >
                          Retake Quiz
                        </Button>
                      ) : (
                        <Button
                          onClick={() => handleSubmitQuiz(activeLesson.quiz!.id)}
                          disabled={quizSubmitting || Object.keys(quizAnswers).length < activeLesson.quiz.questions.length}
                          className="rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs ml-auto"
                        >
                          {quizSubmitting ? "Grading..." : "Submit Answers for Evaluation"}
                        </Button>
                      )}
                    </div>
                  </div>
                )}

                {/* Assignment Uploader Tab */}
                {activeTab === "assignment" && activeLesson.assignment && (
                  <div className="space-y-6">
                    <div className="rounded-2xl border border-purple-200 bg-purple-50/60 p-4 space-y-2">
                      <div className="text-sm font-bold text-purple-950">{activeLesson.assignment.title}</div>
                      <p className="text-xs text-purple-900 leading-relaxed">
                        {activeLesson.assignment.instructions}
                      </p>
                    </div>

                    {/* Deliverables Checklist */}
                    <div className="space-y-2">
                      <div className="text-xs font-bold text-slate-800 uppercase tracking-wider">Required Deliverables:</div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {activeLesson.assignment.deliverables.map((d, i) => (
                          <div key={i} className="flex items-start gap-2 rounded-xl border border-slate-200 p-3 text-xs text-slate-700">
                            <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{d}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Submission Textarea & File URL */}
                    <div className="space-y-3">
                      <label className="text-xs font-semibold text-slate-800">
                        Paste Project Blueprint, Code Snippet, or Solution Text:
                      </label>
                      <Textarea
                        rows={6}
                        value={assignmentContent}
                        onChange={(e) => setAssignmentContent(e.target.value)}
                        placeholder="Enter your system design, tool schemas, or assignment notes here..."
                        className="rounded-xl border-slate-200 text-xs sm:text-sm font-mono"
                      />

                      <label className="text-xs font-semibold text-slate-800 block">
                        Optional Project File URL (GitHub Repo, Google Drive, or PDF):
                      </label>
                      <Input
                        value={assignmentFileUrl}
                        onChange={(e) => setAssignmentFileUrl(e.target.value)}
                        placeholder="https://github.com/... or https://drive.google.com/..."
                        className="rounded-xl border-slate-200 text-xs"
                      />
                    </div>

                    <Button
                      onClick={() => handleSubmitAssignment(activeLesson.assignment!.id)}
                      disabled={assignmentSubmitting}
                      className="w-full rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold text-xs shadow-sm"
                    >
                      {assignmentSubmitting ? "Uploading & Reviewing..." : "Upload Assignment for Review"}
                    </Button>
                  </div>
                )}

                {/* Reviews Tab */}
                {activeTab === "reviews" && (
                  <div className="space-y-6">
                    {/* Write Review Form */}
                    <div className="rounded-2xl border border-slate-200 p-4 space-y-3 bg-slate-50/50">
                      <div className="text-sm font-bold text-slate-900">Share Your Experience</div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-500">Rating:</span>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setNewRating(star)}
                            className="p-1 text-amber-400 hover:scale-110 transition"
                          >
                            <Star
                              className={`h-5 w-5 ${
                                star <= newRating ? "fill-amber-400 text-amber-400" : "text-slate-300"
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                      <Textarea
                        rows={3}
                        value={newReviewComment}
                        onChange={(e) => setNewReviewComment(e.target.value)}
                        placeholder="What did you learn? How has this curriculum helped your projects?"
                        className="rounded-xl border-slate-200 text-xs"
                      />
                      <Button
                        onClick={handleSubmitReview}
                        disabled={reviewSubmitting || !newReviewComment.trim()}
                        size="sm"
                        className="rounded-xl bg-[#071b42] text-white text-xs font-semibold"
                      >
                        {reviewSubmitting ? "Posting..." : "Submit Review"}
                      </Button>
                    </div>

                    {/* Existing Reviews List */}
                    <div className="space-y-3">
                      {reviews.length === 0 ? (
                        <div className="text-center py-6 text-xs text-slate-400">
                          Be the first to review this course!
                        </div>
                      ) : (
                        reviews.map((rv) => (
                          <div key={rv.id} className="rounded-2xl border border-slate-100 p-4 space-y-1.5 bg-white shadow-xs">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-slate-900">{rv.userName}</span>
                              <div className="flex items-center gap-0.5">
                                {[...Array(rv.rating)].map((_, i) => (
                                  <Star key={i} className="h-3 w-3 fill-amber-400 text-amber-400" />
                                ))}
                              </div>
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed">{rv.comment}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="text-center py-16 text-slate-500">Select a lesson to begin.</div>
          )}
        </div>

        {/* Right Column: Curriculum Accordion & Module Tree */}
        <div className="space-y-6">
          <Card className="border-slate-200/90 shadow-sm">
            <CardHeader className="pb-3 border-b border-slate-100">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-bold text-slate-900">Course Curriculum</CardTitle>
                <Badge variant="outline" className="text-xs font-semibold px-2 py-0.5">
                  {allLessons.length} Lessons
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-3 space-y-4 max-h-[680px] overflow-y-auto">
              {course.modules.map((mod, modIndex) => (
                <div key={mod.id} className="space-y-1.5">
                  <div className="px-2 py-1 text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center justify-between">
                    <span>{mod.title}</span>
                    <span className="text-xs text-slate-400 font-normal">
                      {mod.lessons.length} topics
                    </span>
                  </div>

                  <div className="space-y-1">
                    {mod.lessons.map((les) => {
                      const isActive = activeLesson?.id === les.id;
                      const isDone = isLessonCompleted(les.id);

                      return (
                        <button
                          key={les.id}
                          type="button"
                          onClick={() => {
                            setActiveLesson(les);
                            setActiveTab("content");
                          }}
                          className={`w-full text-left rounded-xl p-2.5 text-xs transition flex items-center justify-between gap-2.5 ${
                            isActive
                              ? "bg-[#071b42] text-white shadow-xs font-semibold"
                              : "hover:bg-slate-100 text-slate-700"
                          }`}
                        >
                          <div className="flex items-center gap-2 line-clamp-1">
                            {isDone ? (
                              <CheckCircle2
                                className={`h-4 w-4 shrink-0 ${isActive ? "text-emerald-300" : "text-emerald-600"}`}
                              />
                            ) : (
                              <Circle
                                className={`h-4 w-4 shrink-0 ${isActive ? "text-white/60" : "text-slate-300"}`}
                              />
                            )}
                            <span className="truncate">{les.title}</span>
                          </div>

                          <div className="flex items-center gap-1 shrink-0 text-xs font-medium">
                            {les.type === "video" && <Play className="h-3 w-3" />}
                            {les.type === "quiz" && <HelpCircle className="h-3 w-3" />}
                            {les.type === "assignment" && <UploadCloud className="h-3 w-3" />}
                            <span>{les.durationMinutes}m</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Instructor Bio Card */}
          <Card className="border-slate-200/90 shadow-sm bg-gradient-to-br from-slate-50 to-white">
            <CardContent className="p-4 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Lead Faculty</div>
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-100 text-sky-800 font-bold text-sm">
                  {course.instructor.name.split(" ").map((n) => n[0]).join("")}
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">{course.instructor.name}</div>
                  <div className="text-xs text-slate-500">{course.instructor.title}</div>
                  <div className="text-xs font-medium text-sky-600">{course.instructor.organization}</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Embedded or Slide-over AI Assistant */}
      {showAiAssistant && (
        <AiLearningAssistant
          courseTitle={course.title}
          lessonTitle={activeLesson?.title}
          lessonContent={activeLesson?.readingContent || activeLesson?.description}
          isOpen={showAiAssistant}
          onClose={() => setShowAiAssistant(false)}
        />
      )}

      {/* Certificate Modal */}
      {showCertificateModal && certificate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <CertificateViewer
              certificate={certificate}
              onClose={() => setShowCertificateModal(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
