import { NextRequest, NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/rate-limit";
import { withIdempotency } from "@/lib/idempotency";
import {
  getLmsCourses,
  getLmsCourseDetail,
  enrollInCourse,
  markLessonComplete,
  submitQuiz,
  submitAssignment,
  toggleBookmarkCourse,
  submitCourseReview,
  generateCertificate,
  getPublicCertificate,
  getMentors,
  bookMentorshipSession,
  getMyMentorshipBookings,
  askAiLearningAssistant,
} from "@/actions/learning";

export async function GET(request: NextRequest) {
  try {
    const rateLimited = enforceRateLimit(request, "learning-get", "api");
    if (rateLimited) return rateLimited;

    const { searchParams } = new URL(request.url);
    const action = searchParams.get("action") || "courses";

    if (action === "courses") {
      const category = searchParams.get("category") || undefined;
      const courses = await getLmsCourses(category);
      return NextResponse.json({ success: true, courses });
    }

    if (action === "course-detail") {
      const id = searchParams.get("id");
      if (!id) return NextResponse.json({ success: false, error: "Course id required." }, { status: 400 });
      const detail = await getLmsCourseDetail(id);
      return NextResponse.json({ success: true, ...detail });
    }

    if (action === "verify-certificate") {
      const id = searchParams.get("id");
      if (!id) return NextResponse.json({ success: false, error: "Certificate id required." }, { status: 400 });
      const cert = await getPublicCertificate(id);
      return NextResponse.json({ success: Boolean(cert), certificate: cert });
    }

    if (action === "mentors") {
      const mentors = await getMentors();
      return NextResponse.json({ success: true, mentors });
    }

    if (action === "my-bookings") {
      const bookings = await getMyMentorshipBookings();
      return NextResponse.json({ success: true, bookings });
    }

    return NextResponse.json({ success: false, error: `Unknown action: ${action}` }, { status: 400 });
  } catch (error: any) {
    console.error("[api/learning GET error]", error);
    return NextResponse.json({ success: false, error: error.message || "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const rateLimited = enforceRateLimit(request, "learning-post", "api");
    if (rateLimited) return rateLimited;

    const body = await request.json().catch(() => ({}));
    const { action } = body;

    return withIdempotency(request, `learning:${action || "unknown"}`, body, async () => {

    if (action === "enroll") {
      const { courseId } = body;
      const res = await enrollInCourse(courseId);
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "mark-complete") {
      const { courseId, lessonId } = body;
      const res = await markLessonComplete(courseId, lessonId);
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "submit-quiz") {
      const { courseId, quizId, answers } = body;
      const res = await submitQuiz(courseId, quizId, answers || {});
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "submit-assignment") {
      const { courseId, assignmentId, content, fileUrl } = body;
      const res = await submitAssignment(courseId, assignmentId, content, fileUrl);
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "bookmark") {
      const { courseId } = body;
      const res = await toggleBookmarkCourse(courseId);
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "review") {
      const { courseId, rating, comment } = body;
      const res = await submitCourseReview(courseId, rating, comment);
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "generate-certificate") {
      const { courseId } = body;
      const res = await generateCertificate(courseId);
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "book-mentor") {
      const res = await bookMentorshipSession(body);
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "ai-assistant") {
      const res = await askAiLearningAssistant(body);
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    return NextResponse.json({ success: false, error: `Invalid action: ${action}` }, { status: 400 });
    });
  } catch (error: any) {
    console.error("[api/learning POST error]", error);
    return NextResponse.json({ success: false, error: error.message || "Internal server error" }, { status: 500 });
  }
}
