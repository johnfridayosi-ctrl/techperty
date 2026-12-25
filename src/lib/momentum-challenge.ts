export interface ChallengeDaySpec {
  day: number;
  title: string;
  concept: string;
  action: string;
  question: string;
  points: number;
  badge?: string;
  badgeSlug?: string;
  requiresKeyword?: string;
  relevantHints: string[];
}

export interface MomentumCoachMessage {
  id: string;
  role: "coach" | "user";
  text: string;
  day?: number;
  pointsAwarded?: number;
  badgeUnlocked?: string;
  createdAt: string;
}

export interface MomentumChallengeState {
  user_name: string;
  current_day: number;
  total_points: number;
  challenge_complete: boolean;
  awaiting_name: boolean;
  day_presented: number;
  completed_days: number[];
  badges: string[];
  messages: MomentumCoachMessage[];
}

export const MOMENTUM_CHALLENGE_DAYS: ChallengeDaySpec[] = [
  {
    day: 1,
    title: "The Friction Audit",
    concept: "Find the 1 hour you’re wasting every day.",
    action: "Identify your biggest repetitive, low-value task.",
    question:
      "What is the #1 repetitive task or time-waster you identified in your business or workflow this week?",
    points: 50,
    relevantHints: [
      "task",
      "manual",
      "repeat",
      "repetitive",
      "hour",
      "time",
      "reply",
      "email",
      "whatsapp",
      "invoice",
      "data",
      "entry",
      "excel",
      "sheet",
      "report",
      "schedule",
      "post",
      "order",
      "customer",
      "follow",
      "admin",
      "copy",
      "workflow",
      "business",
    ],
  },
  {
    day: 2,
    title: "The Auto-Reply System",
    concept: "Automate customer replies with free AI.",
    action: "Generate and save 3 AI quick-reply templates.",
    question:
      "Which platform (e.g., WhatsApp, Instagram, Email) did you set up your new AI quick-replies on, and what was one specific question you automated?",
    points: 50,
    relevantHints: [
      "whatsapp",
      "instagram",
      "email",
      "gmail",
      "dm",
      "facebook",
      "telegram",
      "slack",
      "website",
      "chat",
      "reply",
      "template",
      "faq",
      "price",
      "pricing",
      "delivery",
      "hours",
      "order",
      "support",
      "ai",
      "chatgpt",
      "automated",
    ],
  },
  {
    day: 3,
    title: "The Visual Brand Sprint",
    concept: "Create a week of content in 15 minutes.",
    action: "Use Canva or a free AI tool to make one branded asset.",
    question:
      "Briefly describe the visual asset you created today and what free tool you used to make it.",
    points: 50,
    relevantHints: [
      "canva",
      "ai",
      "flyer",
      "poster",
      "carousel",
      "banner",
      "logo",
      "post",
      "video",
      "image",
      "graphic",
      "design",
      "template",
      "brand",
      "capcut",
      "figma",
      "adobe",
      "bing",
      "midjourney",
      "gemini",
      "chatgpt",
      "dall",
      "social",
    ],
  },
  {
    day: 4,
    title: "The Financial Leak Plug",
    concept: "Track your money without the headache.",
    action: "Review last week's transactions and categorize them.",
    question:
      "What was one quick financial insight or surprise you noticed when you looked at your recent transactions?",
    points: 50,
    relevantHints: [
      "spend",
      "spent",
      "expense",
      "cost",
      "fee",
      "bank",
      "money",
      "cash",
      "subscription",
      "transfer",
      "delivery",
      "data",
      "airtime",
      "profit",
      "margin",
      "budget",
      "leak",
      "category",
      "categorize",
      "transaction",
      "naira",
      "save",
      "saving",
      "tool",
      "food",
      "fuel",
    ],
  },
  {
    day: 5,
    title: "The Logistics Optimizer",
    concept: "Stop losing margins on deliveries.",
    action: "Review the GIG Logistics Techperty Partner Perk.",
    question:
      "Did you check out the GIG Logistics priority rates in your Techperty perks tab? Reply with 'Claimed' and any quick thought on how it helps your business.",
    points: 50,
    badge: "Partner Perk Badge",
    badgeSlug: "partner-perk",
    requiresKeyword: "claimed",
    relevantHints: [
      "claimed",
      "gig",
      "logistics",
      "delivery",
      "deliveries",
      "shipping",
      "rate",
      "rates",
      "margin",
      "discount",
      "dispatch",
      "customer",
      "order",
      "perk",
      "perks",
      "fast",
      "cost",
    ],
  },
  {
    day: 6,
    title: "Build in Public",
    concept: "Your network is your net worth.",
    action: "Share your progress on LinkedIn, X, or WhatsApp.",
    question:
      "Paste the link to your post, or just tell me in one sentence what you shared with your network today!",
    points: 100,
    relevantHints: [
      "http",
      "linkedin",
      "twitter",
      "x.com",
      "whatsapp",
      "status",
      "shared",
      "posted",
      "post",
      "update",
      "progress",
      "ai",
      "automation",
      "challenge",
      "network",
      "built",
      "building",
      "learned",
      "workflow",
      "business",
    ],
  },
  {
    day: 7,
    title: "The Asset Mindset & The Drop",
    concept: "From Operator to Owner.",
    action: "Review the Utility Machine Co-Ownership Brief.",
    question:
      "Congratulations on making it to Day 7! What is your biggest takeaway from this week, and are you ready to explore the upcoming Utility Asset Co-ownership drop?",
    points: 200,
    badge: "Momentum Builder Badge",
    badgeSlug: "momentum-builder",
    relevantHints: [
      "takeaway",
      "ready",
      "yes",
      "asset",
      "utility",
      "owner",
      "ownership",
      "machine",
      "automate",
      "automation",
      "habit",
      "system",
      "week",
      "ai",
      "pool",
      "drop",
      "co-ownership",
      "learned",
      "growth",
      "compound",
    ],
  },
];

export function createInitialChallengeState(): MomentumChallengeState {
  const now = new Date().toISOString();
  return {
    user_name: "",
    current_day: 1,
    total_points: 0,
    challenge_complete: false,
    awaiting_name: true,
    day_presented: 0,
    completed_days: [],
    badges: [],
    messages: [
      {
        id: "coach_welcome_0",
        role: "coach",
        text: "Welcome to the 7-Day Techperty Momentum Challenge! I'm your Techperty Momentum Coach — here to help you build practical AI habits, claim partner advantages, and earn up to +550 Techperty Points toward Utility Asset Co-Ownership.\n\nTo begin our onboarding sprint, what is your name?",
        createdAt: now,
      },
    ],
  };
}

export function formatDayPromptText(spec: ChallengeDaySpec, userName?: string): string {
  const greeting =
    spec.day === 1 && userName
      ? `Awesome to have you here, ${userName}! Let's kick off Day 1.\n\n`
      : `Welcome back${userName ? `, ${userName}` : ""}! Here is Day ${spec.day}.\n\n`;

  const rewardLabel = spec.badge
    ? `+${spec.points} Techperty Points + ${spec.badge}`
    : `+${spec.points} Techperty Points`;

  return (
    `${greeting}` +
    `DAY ${spec.day}: ${spec.title}\n` +
    `Concept: ${spec.concept}\n` +
    `5-Minute Action: ${spec.action}\n` +
    `Reward: ${rewardLabel}\n\n` +
    `Verification Question: "${spec.question}"`
  );
}

export function formatGentleGuidance(spec: ChallengeDaySpec): string {
  const cleanAction = spec.action.replace(/\.$/, "");
  const formattedAction =
    cleanAction.charAt(0).toLowerCase() + cleanAction.slice(1);
  return `No worries! The goal is progress, not perfection. Take 5 minutes right now to ${formattedAction}, then reply with what you found. You've got this!`;
}

export function formatCompletionMessage(userName: string, totalPoints: number): string {
  return `INCREDIBLE WORK, ${userName}! You’ve officially completed the 7-Day Techperty Momentum Challenge. You’ve earned ${totalPoints} points, secured your 'Momentum Builder' badge, and are now officially entered into the next Utility Asset Co-Ownership Draw. Your next move: Upgrade to Standard or Pro to activate your co-ownership eligibility, or claim your partner perks now!`;
}

const NON_ATTEMPT_PHRASES = [
  "didn't do",
  "did not do",
  "haven't done",
  "have not done",
  "not yet",
  "didn't check",
  "did not check",
  "haven't checked",
  "no idea",
  "don't know",
  "dont know",
  "skip this",
  "skip it",
  "will do later",
  "do it tomorrow",
  "nothing yet",
];

export function validateChallengeAttempt(
  rawInput: string,
  spec: ChallengeDaySpec
): { valid: boolean; reason?: string } {
  const text = (rawInput || "").trim();
  const lower = text.toLowerCase();

  if (!text) {
    return { valid: false, reason: "empty" };
  }

  for (const phrase of NON_ATTEMPT_PHRASES) {
    if (lower.includes(phrase)) {
      return { valid: false, reason: "non_attempt" };
    }
  }

  const words = text
    .split(/\s+/)
    .map((w) => w.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, ""))
    .filter(Boolean);

  if (words.length < 10) {
    return { valid: false, reason: "too_short" };
  }

  const uniqueWords = new Set(words.map((w) => w.toLowerCase()));
  if (uniqueWords.size < 5) {
    return { valid: false, reason: "low_effort" };
  }

  if (spec.requiresKeyword && !lower.includes(spec.requiresKeyword.toLowerCase())) {
    return { valid: false, reason: "missing_keyword" };
  }

  const hasUrl = /https?:\/\/\S+/i.test(text);
  const matchesHint = spec.relevantHints.some((hint) => lower.includes(hint));

  // If 10+ distinct real words were written, accept either URL or topical match or substantive multi-word explanation (>= 12 unique words with avg length >= 3)
  const avgWordLen =
    words.reduce((sum, w) => sum + w.length, 0) / Math.max(1, words.length);
  if (!hasUrl && !matchesHint && (uniqueWords.size < 10 || avgWordLen < 3)) {
    return { valid: false, reason: "off_topic" };
  }

  return { valid: true };
}
