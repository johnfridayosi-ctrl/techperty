// Learning Academy Constants & Course Catalog

export interface LmsQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctOptionIndex: number;
  explanation: string;
}

export interface LmsQuiz {
  id: string;
  courseId: string;
  lessonId?: string;
  title: string;
  passingScorePct: number;
  questions: LmsQuizQuestion[];
}

export interface LmsAssignment {
  id: string;
  courseId: string;
  lessonId?: string;
  title: string;
  instructions: string;
  deliverables: string[];
  rubric: string[];
}

export interface LmsLesson {
  id: string;
  moduleId: string;
  courseId: string;
  title: string;
  description: string;
  orderIndex: number;
  durationMinutes: number;
  type: "video" | "reading" | "quiz" | "assignment" | "assessment";
  videoUrl?: string;
  readingContent?: string;
  quiz?: LmsQuiz;
  assignment?: LmsAssignment;
}

export interface LmsModule {
  id: string;
  courseId: string;
  title: string;
  description: string;
  orderIndex: number;
  lessons: LmsLesson[];
}

export interface LmsCourse {
  id: string;
  slug: string;
  title: string;
  category: CourseCategoryKey;
  categoryLabel: string;
  description: string;
  instructor: {
    name: string;
    title: string;
    avatarUrl?: string;
    organization: string;
  };
  coverImage: string;
  learningObjectives: string[];
  difficultyLevel: "Beginner" | "Intermediate" | "Advanced" | "Master";
  duration: string;
  durationMinutes: number;
  modules: LmsModule[];
  assessment?: LmsQuiz;
  rating: number;
  reviewCount: number;
  enrolledCount: number;
  certificateEligible: boolean;
  published: boolean;
}

export interface LmsEnrollment {
  id: string;
  userId: number;
  courseId: string;
  progressPct: number;
  lastLessonId?: string;
  completedLessonIds: string[];
  quizScores: Record<string, { score: number; passed: boolean; completedAt: string }>;
  assignmentSubmissions: Record<string, { content: string; fileUrl?: string; status: "submitted" | "reviewed"; grade?: number; feedback?: string; submittedAt: string }>;
  certificateId?: string;
  enrolledAt: string;
  completedAt?: string;
}

export interface LmsCertificate {
  id: string;
  certificateId: string;
  userId: number;
  memberName: string;
  courseId: string;
  courseName: string;
  completionDate: string;
  issuingOrganisation: string;
  verificationUrl: string;
  instructorName: string;
  gradeOrHonor?: string;
}

export interface MentorService {
  id: string;
  name: string;
  duration: string;
  description: string;
  price: string;
}

export interface MentorReview {
  author: string;
  role: string;
  comment: string;
  rating: number;
  date: string;
}

export interface MentorProfile {
  id: string;
  name: string;
  title: string;
  avatarUrl: string;
  organization: string;
  expertise: string[];
  biography: string;
  experience: string;
  availability: string;
  services: MentorService[];
  pricing: string;
  rating: number;
  reviewsCount: number;
  reviews: MentorReview[];
}

export interface MentorshipBooking {
  id: string;
  userId: number;
  mentorId: string;
  mentorName: string;
  service: string;
  date: string;
  timeSlot: string;
  agenda: string;
  contactChannel: string;
  status: "requested" | "confirmed" | "completed" | "cancelled";
  createdAt: string;
}

export interface CourseReview {
  id: string;
  courseId: string;
  userId: number;
  userName: string;
  userRole?: string;
  rating: number;
  comment: string;
  createdAt: string;
}

// 11 Core Course Categories requested by the User
export const COURSE_CATEGORIES = [
  {
    key: "ai",
    label: "Artificial intelligence",
    icon: "BrainCircuit",
    color: "from-sky-500 to-blue-600",
    description: "Generative AI, neural workflows, autonomous agents, and production LLMs.",
  },
  {
    key: "software_dev",
    label: "Software development",
    icon: "Code2",
    color: "from-blue-600 to-indigo-700",
    description: "Modern full-stack web, cloud microservices, TypeScript, APIs, and scalable architectures.",
  },
  {
    key: "digital_marketing",
    label: "Digital marketing",
    icon: "Megaphone",
    color: "from-purple-600 to-pink-600",
    description: "Performance acquisition, high-converting copy, paid media, organic growth, and SEO.",
  },
  {
    key: "entrepreneurship",
    label: "Entrepreneurship",
    icon: "Rocket",
    color: "from-amber-500 to-orange-600",
    description: "Venture building, product-market fit, unit economics, fundraising, and pitch decks.",
  },
  {
    key: "business_automation",
    label: "Business automation",
    icon: "Cpu",
    color: "from-cyan-500 to-teal-600",
    description: "No-code/low-code pipelines, robotic process automation, CRM synchronization, and webhook bots.",
  },
  {
    key: "financial_literacy",
    label: "Financial literacy",
    icon: "Coins",
    color: "from-emerald-500 to-green-600",
    description: "Cash flow control, treasury management, capital allocation, investments, and accounting.",
  },
  {
    key: "business_management",
    label: "Business management",
    icon: "Briefcase",
    color: "from-slate-700 to-slate-900",
    description: "Operational excellence, KPI tracking, SOP frameworks, and business continuity systems.",
  },
  {
    key: "productivity",
    label: "Productivity",
    icon: "Zap",
    color: "from-yellow-500 to-amber-600",
    description: "Deep work architectures, second brain systems, executive focus, and high-velocity execution.",
  },
  {
    key: "technology_innovation",
    label: "Technology innovation",
    icon: "Sparkles",
    color: "from-violet-600 to-purple-800",
    description: "Emerging computing paradigms, hardware-software synergy, edge IoT, and decentralised tech.",
  },
  {
    key: "e_commerce",
    label: "E-commerce",
    icon: "ShoppingBag",
    color: "from-rose-500 to-red-600",
    description: "Direct-to-consumer store architectures, cross-border payments, logistics, and conversion rate optimization.",
  },
  {
    key: "leadership",
    label: "Leadership",
    icon: "Crown",
    color: "from-indigo-600 to-violet-700",
    description: "High-performance team culture, executive communication, conflict mediation, and vision delivery.",
  },
] as const;

export type CourseCategoryKey = (typeof COURSE_CATEGORIES)[number]["key"];

export interface CourseCategoryGroup {
  id: "all" | "business" | "tech_ai" | "automation" | "growth";
  label: string;
  shortLabel: string;
  icon: string;
  description: string;
  categoryKeys: CourseCategoryKey[];
}

export const COURSE_CATEGORY_GROUPS: CourseCategoryGroup[] = [
  {
    id: "business",
    label: "Business & Commerce",
    shortLabel: "Business",
    icon: "Briefcase",
    description: "Commerce, corporate finance, venture building, and business management.",
    categoryKeys: ["business_management", "financial_literacy", "e_commerce", "entrepreneurship"],
  },
  {
    id: "tech_ai",
    label: "Technology & AI",
    shortLabel: "Tech & AI",
    icon: "BrainCircuit",
    description: "Artificial intelligence, software engineering, and technological innovation.",
    categoryKeys: ["ai", "software_dev", "technology_innovation"],
  },
  {
    id: "automation",
    label: "Automation & Systems",
    shortLabel: "Automation",
    icon: "Cpu",
    description: "Workflow automation, API pipelines, and executive productivity.",
    categoryKeys: ["business_automation", "productivity"],
  },
  {
    id: "growth",
    label: "Marketing & Leadership",
    shortLabel: "Marketing",
    icon: "Megaphone",
    description: "High-ROI digital marketing, conversion funnels, and executive team leadership.",
    categoryKeys: ["digital_marketing", "leadership"],
  },
];

export const INITIAL_MENTORS: MentorProfile[] = [
  {
    id: "mentor-1",
    name: "Engr. Osii Friday",
    title: "Chief Systems Architect & Founder",
    avatarUrl: "/avatars/avatar-1.png",
    organization: "Rox Technologies Limited",
    expertise: ["AI Systems & Autonomous Agents", "Enterprise Cloud Architecture", "Business Model Automation"],
    biography: "Founder of Rox Technologies with over 10 years of pioneering software architectures, distributed microservices, and AI-driven business models across West Africa and global tech ecosystems.",
    experience: "10+ Years Building Scalable Technology Platforms, Fintech Integrations & AI Systems",
    availability: "Tuesdays & Thursdays (3:00 PM – 7:00 PM WAT)",
    pricing: "Complimentary for Gold & Diamond Members · ₦25,000 / Session (Non-Members)",
    rating: 5.0,
    reviewsCount: 38,
    services: [
      {
        id: "srv-1",
        name: "AI & Software Architecture Review",
        duration: "45 mins",
        description: "Deep dive into your codebase, system design, scalability bottlenecks, and autonomous agent integration.",
        price: "Included in Membership",
      },
      {
        id: "srv-2",
        name: "Enterprise Business Automation Roadmap",
        duration: "60 mins",
        description: "Analyze manual operational workflows and construct a repeatable, software-automated operating rhythm.",
        price: "Included in Membership",
      },
    ],
    reviews: [
      {
        author: "Tunde Balogun",
        role: "CTO, AgroMatrix Labs",
        comment: "The architecture review restructured our entire ingestion pipeline. Saved us hundreds of hours and cut database latency in half.",
        rating: 5,
        date: "2 weeks ago",
      },
      {
        author: "Amaka Nnamani",
        role: "Lead Engineer, PayVessel",
        comment: "Osii's guidance on building resilient API endpoints and background schedulers in production is unmatched.",
        rating: 5,
        date: "Last month",
      },
    ],
  },
  {
    id: "mentor-2",
    name: "Dr. Evelyn Adebayo",
    title: "Head of AI Research & Machine Learning",
    avatarUrl: "/avatars/avatar-2.png",
    organization: "DeepStream Africa",
    expertise: ["Machine Learning", "Prompt Engineering", "Predictive Analytics", "Large Language Models"],
    biography: "Ph.D. in Computer Science with a focus on Applied Machine Learning. Consulted for Fortune 500 tech teams and currently leads applied NLP and RAG pipelines for African enterprise datasets.",
    experience: "8+ Years in Applied Machine Learning, Neural Networks & Enterprise Data Science",
    availability: "Mondays & Wednesdays (5:00 PM – 8:00 PM WAT)",
    pricing: "Complimentary for Rox Tech Community Members",
    rating: 4.9,
    reviewsCount: 29,
    services: [
      {
        id: "srv-3",
        name: "AI Model Fine-Tuning & RAG Consultation",
        duration: "45 mins",
        description: "Construct bespoke embeddings, vector search indexes, and custom evaluation harnesses for your app.",
        price: "Free for Members",
      },
      {
        id: "srv-4",
        name: "Data Strategy & Machine Learning Feasibility",
        duration: "45 mins",
        description: "Validate whether your business problem is solvable with modern AI models and identify training data gaps.",
        price: "Free for Members",
      },
    ],
    reviews: [
      {
        author: "Chinedu Okafor",
        role: "Founder, QuickMed Africa",
        comment: "Evelyn helped us design our clinical chatbot's retrieval architecture without hallucinating medical facts.",
        rating: 5,
        date: "3 weeks ago",
      },
    ],
  },
  {
    id: "mentor-3",
    name: "Michael Sterling",
    title: "Venture Partner & Growth Advisor",
    avatarUrl: "/avatars/avatar-3.png",
    organization: "Apex Capital Ventures",
    expertise: ["Venture Capital Fundraising", "Unit Economics", "B2B SaaS Sales", "International Expansion"],
    biography: "Ex-operator and venture investor who has guided over 35 tech startups through seed and Series A rounds totaling over $40M in cross-border capital.",
    experience: "12+ Years in Venture Capital, Angel Investing & Corporate Growth Strategy",
    availability: "Fridays (2:00 PM – 6:00 PM WAT)",
    pricing: "₦35,000 / Session or Free via Diamond Passport",
    rating: 5.0,
    reviewsCount: 24,
    services: [
      {
        id: "srv-5",
        name: "Investor Pitch Deck & Term Sheet Teardown",
        duration: "60 mins",
        description: "Line-by-line review of your deck, financial model, valuation assumptions, and diligence dataroom.",
        price: "Diamond Perk / ₦35k",
      },
      {
        id: "srv-6",
        name: "Enterprise B2B Go-To-Market Masterclass",
        duration: "45 mins",
        description: "Strategies for closing 6-figure enterprise contracts, mapping multi-stakeholder buying committees.",
        price: "Diamond Perk / ₦35k",
      },
    ],
    reviews: [
      {
        author: "Fatima Al-Hassan",
        role: "Co-Founder, PayFlow Global",
        comment: "Michael dismantled our pitch deck and helped us present our traction in a way that landed two term sheets within 30 days.",
        rating: 5,
        date: "2 months ago",
      },
    ],
  },
];

// Comprehensive Seed Courses Covering All 11 Categories
export const INITIAL_COURSES: LmsCourse[] = [
  // 1. Artificial Intelligence
  {
    id: "course-ai-101",
    slug: "practical-ai-agents-autonomous-workflows",
    title: "Practical AI Agents & Autonomous Workflows for Modern Builders",
    category: "ai",
    categoryLabel: "Artificial intelligence",
    description: "Master the architecture, prompting paradigms, and tool-use mechanics behind autonomous multi-agent systems and real-world production LLM workflows.",
    instructor: {
      name: "Engr. Osii Friday",
      title: "Chief Systems Architect",
      organization: "Rox Technologies Limited",
    },
    coverImage: "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1200&q=80",
    learningObjectives: [
      "Understand the internal mechanics of LLM reasoning, context windows, and token economics.",
      "Design autonomous agent loops with persistent memory and dynamic tool execution.",
      "Integrate vector search, embeddings, and RAG pipelines for real-time proprietary data retrieval.",
      "Deploy robust guardrails, validation schemas, and self-correcting error loops.",
    ],
    difficultyLevel: "Intermediate",
    duration: "6 Hours · 3 Modules",
    durationMinutes: 360,
    rating: 4.95,
    reviewCount: 84,
    enrolledCount: 312,
    certificateEligible: true,
    published: true,
    modules: [
      {
        id: "mod-ai-1",
        courseId: "course-ai-101",
        title: "Module 1: Foundations of Agentic Architecture",
        description: "Deconstruct the shift from static text generation to autonomous reasoning and execution loops.",
        orderIndex: 1,
        lessons: [
          {
            id: "les-ai-1",
            moduleId: "mod-ai-1",
            courseId: "course-ai-101",
            title: "Lesson 1: The Core Agent Loop: Perception, Reasoning & Action",
            description: "Explore the ReAct pattern, plan-and-solve paradigms, and how frontier LLMs interpret structured instructions.",
            orderIndex: 1,
            durationMinutes: 25,
            type: "video",
            videoUrl: "https://www.youtube.com/watch?v=2eWuYf-aZE4",
            readingContent: `# The Core Agent Loop: Perception, Reasoning & Action

In traditional software systems, deterministic logic dictates every branch. With AI agents, we leverage probabilistic reasoning to navigate open-ended tasks.

### 1. The ReAct Architecture
The ReAct (Reasoning + Acting) pattern enables an LLM to:
- **Thought**: Analyze the current environment state and user objective.
- **Action**: Select an external tool or API to invoke.
- **Observation**: Ingest the tool's output and update its belief state.

\`\`\`typescript
interface AgentStep {
  thought: string;
  toolCall?: { name: string; args: Record<string, unknown> };
  observation?: unknown;
}
\`\`\`

### 2. State & Context Management
Managing conversation history efficiently prevents token exhaustion. Sliding window buffers, contextual summaries, and vector memory allow long-running agents to execute without losing continuity.`,
          },
          {
            id: "les-ai-2",
            moduleId: "mod-ai-1",
            courseId: "course-ai-101",
            title: "Lesson 2: Dynamic Tool Calling & Structured Outputs",
            description: "Learn how function calling schemas and JSON mode guarantee zero-hallucination outputs.",
            orderIndex: 2,
            durationMinutes: 35,
            type: "reading",
            readingContent: `# Dynamic Tool Calling & Schema Contracts

When deploying agents in production environments, unformatted text generation is hazardous. We require strict JSON schemas and deterministic contracts.

### The Role of Function Declarations
Function declarations define what parameters an agent may supply. By enforcing strict type validations with Zod or TypeScript, invalid parameter inputs are rejected before execution.

### Error Recovery Protocols
When an API returns an error:
1. Feed the raw error payload back into the context window.
2. Instruct the model to analyze the failure root cause.
3. Allow the model to regenerate alternate parameters or notify the human operator.`,
          },
          {
            id: "les-ai-3",
            moduleId: "mod-ai-1",
            courseId: "course-ai-101",
            title: "Knowledge Check: Agent Foundations Quiz",
            description: "Verify your mastery of ReAct loops, context bounds, and tool calling contracts.",
            orderIndex: 3,
            durationMinutes: 15,
            type: "quiz",
            quiz: {
              id: "quiz-ai-1",
              courseId: "course-ai-101",
              lessonId: "les-ai-3",
              title: "Agent Foundations Quiz",
              passingScorePct: 80,
              questions: [
                {
                  id: "q-ai-1",
                  question: "What does the ReAct pattern stand for in agentic design?",
                  options: [
                    "Reactive Action Trees",
                    "Reasoning and Acting",
                    "Recursive Activation Networks",
                    "Real-Time Actor-Critic Systems",
                  ],
                  correctOptionIndex: 1,
                  explanation: "ReAct stands for Reasoning and Acting, combining chain-of-thought reasoning with real-world tool execution.",
                },
                {
                  id: "q-ai-2",
                  question: "Why are structured schema contracts (e.g. JSON Schema / Zod) critical for tool calling?",
                  options: [
                    "They make the LLM generate faster responses.",
                    "They guarantee deterministic, typed payloads preventing runtime execution errors.",
                    "They reduce the cost of GPU inference to zero.",
                    "They eliminate the need for an API key.",
                  ],
                  correctOptionIndex: 1,
                  explanation: "Structured schemas ensure the arguments generated by the model strictly match the parameters expected by your backend APIs.",
                },
                {
                  id: "q-ai-3",
                  question: "What should an agent do when a tool execution fails with a runtime error?",
                  options: [
                    "Terminate the entire application immediately.",
                    "Append the error payload into the prompt context to self-correct.",
                    "Ignore the error and pretend the task completed successfully.",
                    "Retry the identical faulty parameters in an infinite loop.",
                  ],
                  correctOptionIndex: 1,
                  explanation: "Injecting the observation error back into the agent context enables it to inspect the mistake and self-correct with updated arguments.",
                },
              ],
            },
          },
        ],
      },
      {
        id: "mod-ai-2",
        courseId: "course-ai-101",
        title: "Module 2: Practical Implementation & Capstone",
        description: "Build an end-to-end multi-step agent workflow and complete the certification assignment.",
        orderIndex: 2,
        lessons: [
          {
            id: "les-ai-4",
            moduleId: "mod-ai-2",
            courseId: "course-ai-101",
            title: "Lesson 4: Deploying Multi-Agent Swarms with Shared Memory",
            description: "How to orchestrate researcher, author, and reviewer agents working cooperatively.",
            orderIndex: 1,
            durationMinutes: 40,
            type: "video",
            videoUrl: "https://www.youtube.com/watch?v=7Pq-S557XQU",
            readingContent: `# Orchestrating Multi-Agent Swarms

Complex problems frequently exceed the working memory of a single agent. Breaking down work across specialized agents yields significantly higher fidelity:
- **Researcher Agent**: Explores documentation and collects factual context.
- **Architect / Author Agent**: Synthesizes the findings into actionable code or proposals.
- **Reviewer Agent**: Audits the generated artifacts against security, performance, and correctness standards.`,
          },
          {
            id: "les-ai-5",
            moduleId: "mod-ai-2",
            courseId: "course-ai-101",
            title: "Capstone Assignment: Build an Autonomous Opportunity Research Agent",
            description: "Design and implement a structured workflow that fetches, analyzes, and scores real-world business opportunities.",
            orderIndex: 2,
            durationMinutes: 60,
            type: "assignment",
            assignment: {
              id: "asg-ai-1",
              courseId: "course-ai-101",
              lessonId: "les-ai-5",
              title: "Autonomous Opportunity Research Agent Blueprint",
              instructions: "Submit your architectural design or code snippet for an agentic pipeline that ingests commercial opportunities, checks eligibility criteria, and outputs a formatted recommendation score.",
              deliverables: [
                "System prompt definitions with persona and safety constraints.",
                "Tool specification schema for searching or querying opportunities.",
                "Error-handling workflow diagram or pseudo-code.",
              ],
              rubric: [
                "Clarity of tool schema contracts (30%)",
                "Robustness of error handling & self-healing loops (35%)",
                "Completeness of the evaluation criteria (35%)",
              ],
            },
          },
        ],
      },
    ],
    assessment: {
      id: "ass-ai-final",
      courseId: "course-ai-101",
      title: "AI Systems Certification Assessment",
      passingScorePct: 80,
      questions: [
        {
          id: "aq-1",
          question: "Which component of an autonomous agent architecture maintains cross-turn state and conversational facts?",
          options: ["Static Temperature", "Persistent Memory & Vector Store", "Max Output Tokens", "DNS Resolver"],
          correctOptionIndex: 1,
          explanation: "Persistent memory combined with vector indices allows the agent to recall facts across multi-turn sessions.",
        },
        {
          id: "aq-2",
          question: "How does RAG (Retrieval-Augmented Generation) prevent LLM hallucinations?",
          options: [
            "By retraining the entire foundational model weights daily.",
            "By retrieving verified chunks from a private knowledge base and grounding the generation prompt.",
            "By turning off attention heads in the transformer.",
            "By deleting all past prompts.",
          ],
          correctOptionIndex: 1,
          explanation: "RAG grounds generation by injecting relevant, verified passages directly into the prompt context.",
        },
        {
          id: "aq-3",
          question: "When orchestrating multi-agent systems, what is the best practice for high-risk write operations?",
          options: [
            "Execute without human oversight.",
            "Human-in-the-loop approval gates before irreversible mutations.",
            "Disable transaction logs.",
            "Run write operations in parallel blindly.",
          ],
          correctOptionIndex: 1,
          explanation: "Human-in-the-loop review ensures that sensitive or irreversible actions (financial, legal, production writes) are validated safely.",
        },
      ],
    },
  },

  // 2. Software Development
  {
    id: "course-dev-201",
    slug: "enterprise-fullstack-typescript-cloud",
    title: "Enterprise Full-Stack TypeScript & Scalable Cloud Architecture",
    category: "software_dev",
    categoryLabel: "Software development",
    description: "Build robust, high-performance web applications using Next.js, TypeScript, PostgreSQL/MySQL, Prisma ORM, and resilient REST/RPC hybrid architectures.",
    instructor: {
      name: "Engr. Osii Friday",
      title: "Chief Systems Architect",
      organization: "Rox Technologies Limited",
    },
    coverImage: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80",
    learningObjectives: [
      "Architect end-to-end type-safe distributed applications.",
      "Design zero-downtime database migrations with Prisma and raw SQL.",
      "Implement resilient API boundaries with dual Server Action + REST fallbacks.",
      "Master session tokens, HMAC cryptography, and role-based access control.",
    ],
    difficultyLevel: "Advanced",
    duration: "8 Hours · 2 Modules",
    durationMinutes: 480,
    rating: 4.98,
    reviewCount: 62,
    enrolledCount: 245,
    certificateEligible: true,
    published: true,
    modules: [
      {
        id: "mod-dev-1",
        courseId: "course-dev-201",
        title: "Module 1: Resilient Application Architecture",
        description: "Construct bulletproof API endpoints, database synchronization, and auth boundaries.",
        orderIndex: 1,
        lessons: [
          {
            id: "les-dev-1",
            moduleId: "mod-dev-1",
            courseId: "course-dev-201",
            title: "Lesson 1: Next.js App Router Architecture & Resilient Server Boundaries",
            description: "Eliminate production RPC hash mismatches using graceful REST fallback layers.",
            orderIndex: 1,
            durationMinutes: 30,
            type: "video",
            videoUrl: "https://www.youtube.com/watch?v=2eWuYf-aZE4",
            readingContent: `# Building Resilient Server Boundaries in Next.js

Server Actions offer convenient syntax, but when client and server builds drift across deployments, direct RPC invocations can trigger opaque errors.

### The Hybrid Fallback Pattern
By providing a standard REST endpoint alongside Server Actions, the frontend can seamlessly fall back if an RPC hash is invalidated. This ensures 100% operational continuity.`,
          },
          {
            id: "les-dev-2",
            moduleId: "mod-dev-1",
            courseId: "course-dev-201",
            title: "Knowledge Check: Architecture & Type Safety Quiz",
            description: "Test your understanding of full-stack reliability, schema validation, and secure authentication.",
            orderIndex: 2,
            durationMinutes: 15,
            type: "quiz",
            quiz: {
              id: "quiz-dev-1",
              courseId: "course-dev-201",
              lessonId: "les-dev-2",
              title: "Architecture & Type Safety Quiz",
              passingScorePct: 80,
              questions: [
                {
                  id: "qd-1",
                  question: "Why should critical enterprise mutations have a REST API fallback alongside Next.js Server Actions?",
                  options: [
                    "REST APIs make CSS load faster.",
                    "It protects users against production RPC hash mismatches after blue-green deployments.",
                    "Prisma does not support Server Actions.",
                    "REST APIs don't require HTTPS.",
                  ],
                  correctOptionIndex: 1,
                  explanation: "When new deployment versions are rolled out, clients holding cached action IDs can fail unless an API route fallback is in place.",
                },
                {
                  id: "qd-2",
                  question: "What is the primary benefit of end-to-end type safety with TypeScript?",
                  options: [
                    "Guaranteed immunity from database outages.",
                    "Compile-time verification that data contracts match between client, server, and database.",
                    "Smaller image file sizes.",
                    "Faster internet speed for end users.",
                  ],
                  correctOptionIndex: 1,
                  explanation: "TypeScript flags data mismatches at build time, preventing runtime undefined errors and broken API integrations.",
                },
              ],
            },
          },
        ],
      },
    ],
  },

  // 3. Digital Marketing
  {
    id: "course-mkt-301",
    slug: "modern-digital-marketing-conversion-funnels",
    title: "High-ROI Digital Marketing & Algorithmic Conversion Funnels",
    category: "digital_marketing",
    categoryLabel: "Digital marketing",
    description: "Learn how to build customer acquisition machines, run high-converting ad campaigns, craft persuasive copy, and optimize conversion funnels.",
    instructor: {
      name: "Michael Sterling",
      title: "Growth Advisor",
      organization: "Apex Capital Ventures",
    },
    coverImage: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80",
    learningObjectives: [
      "Map out multi-touch attribution and high-converting acquisition funnels.",
      "Write direct-response marketing copy that triggers decisive action.",
      "Optimize cost-per-acquisition (CPA) across meta and search channels.",
      "Deploy automated email and WhatsApp nurturing sequences.",
    ],
    difficultyLevel: "Intermediate",
    duration: "5 Hours · 2 Modules",
    durationMinutes: 300,
    rating: 4.9,
    reviewCount: 45,
    enrolledCount: 198,
    certificateEligible: true,
    published: true,
    modules: [
      {
        id: "mod-mkt-1",
        courseId: "course-mkt-301",
        title: "Module 1: The Modern Acquisition Flywheel",
        description: "Master direct-response architecture, traffic arbitrage, and landing page psychology.",
        orderIndex: 1,
        lessons: [
          {
            id: "les-mkt-1",
            moduleId: "mod-mkt-1",
            courseId: "course-mkt-301",
            title: "Lesson 1: Crafting Irresistible Value Propositions",
            description: "How to position your product or service so prospects perceive an order of magnitude higher value than price.",
            orderIndex: 1,
            durationMinutes: 20,
            type: "video",
            videoUrl: "https://www.youtube.com/watch?v=7Pq-S557XQU",
            readingContent: `# The Grand Slam Offer Formula

A compelling offer must maximize perceived value while minimizing friction:
1. **Dream Outcome**: Exactly what ultimate transformation the customer buys.
2. **Perceived Likelihood of Achievement**: Social proof, case studies, and credible guarantees.
3. **Time Delay**: How quickly the customer experiences the first win.
4. **Effort & Sacrifice**: Making onboarding effortless and automated.`,
          },
        ],
      },
    ],
  },

  // 4. Entrepreneurship
  {
    id: "course-ent-401",
    slug: "venture-building-fundraising-mechanics",
    title: "Venture Building & Capital Fundraising Mechanics",
    category: "entrepreneurship",
    categoryLabel: "Entrepreneurship",
    description: "From napkin idea to institutional funding: master cap tables, SAFEs, investor presentations, unit economics, and scalable business design.",
    instructor: {
      name: "Michael Sterling",
      title: "Venture Partner",
      organization: "Apex Capital Ventures",
    },
    coverImage: "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1200&q=80",
    learningObjectives: [
      "Calculate Customer Lifetime Value (LTV), CAC, and payback periods.",
      "Structure Y-Combinator style Post-Money SAFEs and convertible notes.",
      "Pitch institutional angels and venture capitalists with data-backed narratives.",
      "Establish governance, shareholder agreements, and equity vesting schedules.",
    ],
    difficultyLevel: "Advanced",
    duration: "7 Hours · 2 Modules",
    durationMinutes: 420,
    rating: 5.0,
    reviewCount: 52,
    enrolledCount: 180,
    certificateEligible: true,
    published: true,
    modules: [
      {
        id: "mod-ent-1",
        courseId: "course-ent-401",
        title: "Module 1: Institutional Unit Economics",
        description: "Mastering the metrics that venture capitalists evaluate before issuing a term sheet.",
        orderIndex: 1,
        lessons: [
          {
            id: "les-ent-1",
            moduleId: "mod-ent-1",
            courseId: "course-ent-401",
            title: "Lesson 1: The Magic Ratio: LTV to CAC and Net Revenue Retention",
            description: "Why high top-line growth is meaningless without positive contribution margins.",
            orderIndex: 1,
            durationMinutes: 25,
            type: "video",
            videoUrl: "https://www.youtube.com/watch?v=2eWuYf-aZE4",
            readingContent: `# SaaS & Tech Venture Unit Economics

Investors look for predictable, repeatable growth engines:
- **LTV / CAC Ratio**: A healthy venture operates at 3:1 or higher.
- **CAC Payback Period**: Capital-efficient startups recover acquisition costs in under 12 months.
- **Gross Margin**: Software platforms should exceed 70–80% gross margins.`,
          },
        ],
      },
    ],
  },

  // 5. Business Automation
  {
    id: "course-aut-501",
    slug: "business-automation-workflow-systems",
    title: "End-to-End Business Automation & Workflow Systems",
    category: "business_automation",
    categoryLabel: "Business automation",
    description: "Automate repetitive administrative tasks, CRM syncs, customer onboarding, invoice generation, and real-time operational notifications.",
    instructor: {
      name: "Engr. Osii Friday",
      title: "Chief Systems Architect",
      organization: "Rox Technologies Limited",
    },
    coverImage: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80",
    learningObjectives: [
      "Connect webhooks, APIs, and background job queues for 24/7 reliability.",
      "Build self-updating CRM pipelines that trigger transactional communications.",
      "Eliminate human entry errors through automated data validation.",
      "Audit operational bottlenecks and calculate hours reclaimed.",
    ],
    difficultyLevel: "Intermediate",
    duration: "5 Hours · 2 Modules",
    durationMinutes: 300,
    rating: 4.96,
    reviewCount: 39,
    enrolledCount: 167,
    certificateEligible: true,
    published: true,
    modules: [
      {
        id: "mod-aut-1",
        courseId: "course-aut-501",
        title: "Module 1: Event-Driven Automation Pipelines",
        description: "Connecting disparate cloud systems with resilient webhook architectures.",
        orderIndex: 1,
        lessons: [
          {
            id: "les-aut-1",
            moduleId: "mod-aut-1",
            courseId: "course-aut-501",
            title: "Lesson 1: Designing Idempotent Webhook Handlers",
            description: "How to avoid duplicate charges or duplicate emails when third-party services retry.",
            orderIndex: 1,
            durationMinutes: 20,
            type: "reading",
            readingContent: `# Idempotency in Automated Pipelines

Network failures mean webhooks are delivered "at-least-once", not "exactly-once". 

### Implementing Idempotency Keys
1. Extract the unique event ID from the incoming webhook payload.
2. Check if this ID already exists in your processed transactions table.
3. If found, respond with HTTP 200 immediately without re-executing actions.
4. If not found, process the payload and record the transaction atomically.`,
          },
        ],
      },
    ],
  },

  // 6. Financial Literacy
  {
    id: "course-fin-601",
    slug: "corporate-treasury-financial-literacy-founders",
    title: "Corporate Treasury & Financial Literacy for Modern Founders",
    category: "financial_literacy",
    categoryLabel: "Financial literacy",
    description: "Take control of cash flows, working capital management, currency hedging, balance sheet health, and corporate tax compliance.",
    instructor: {
      name: "Michael Sterling",
      title: "Venture Partner",
      organization: "Apex Capital Ventures",
    },
    coverImage: "https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&w=1200&q=80",
    learningObjectives: [
      "Read and analyze balance sheets, cash flow statements, and income statements.",
      "Manage runway, burn rate, and capital expenditure forecasting.",
      "Hedge against foreign exchange volatility and inflation in emerging markets.",
      "Implement multi-signature treasury controls and banking safeguards.",
    ],
    difficultyLevel: "Intermediate",
    duration: "4.5 Hours · 2 Modules",
    durationMinutes: 270,
    rating: 4.88,
    reviewCount: 31,
    enrolledCount: 142,
    certificateEligible: true,
    published: true,
    modules: [
      {
        id: "mod-fin-1",
        courseId: "course-fin-601",
        title: "Module 1: Cash Flow Governance",
        description: "Securing operational solvency and preventing sudden liquidity crunches.",
        orderIndex: 1,
        lessons: [
          {
            id: "les-fin-1",
            moduleId: "mod-fin-1",
            courseId: "course-fin-601",
            title: "Lesson 1: Net Burn vs. Gross Burn & The 18-Month Rule",
            description: "How to project cash outlays accurately and schedule capital infusions.",
            orderIndex: 1,
            durationMinutes: 25,
            type: "video",
            videoUrl: "https://www.youtube.com/watch?v=7Pq-S557XQU",
          },
        ],
      },
    ],
  },

  // 7. Business Management
  {
    id: "course-mgmt-701",
    slug: "operational-excellence-systems-scale",
    title: "Operational Excellence & Systems for Business Scale",
    category: "business_management",
    categoryLabel: "Business management",
    description: "Transform chaotic founder-dependent businesses into self-operating commercial enterprises using Standard Operating Procedures (SOPs) and OKRs.",
    instructor: {
      name: "Engr. Osii Friday",
      title: "Chief Systems Architect",
      organization: "Rox Technologies Limited",
    },
    coverImage: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=1200&q=80",
    learningObjectives: [
      "Write bulletproof SOPs that any team member can execute flawlessly.",
      "Establish Objective and Key Result (OKR) cadences for accountability.",
      "Delegate authority without losing control over quality and budget.",
      "Design disaster recovery and business continuity failovers.",
    ],
    difficultyLevel: "Intermediate",
    duration: "5 Hours · 2 Modules",
    durationMinutes: 300,
    rating: 4.92,
    reviewCount: 28,
    enrolledCount: 135,
    certificateEligible: true,
    published: true,
    modules: [
      {
        id: "mod-mgmt-1",
        courseId: "course-mgmt-701",
        title: "Module 1: Standard Operating Frameworks",
        description: "Documenting core company processes into repeatable playbooks.",
        orderIndex: 1,
        lessons: [
          {
            id: "les-mgmt-1",
            moduleId: "mod-mgmt-1",
            courseId: "course-mgmt-701",
            title: "Lesson 1: Designing Modular SOPs with Checklists",
            description: "The science of error prevention in mission-critical operations.",
            orderIndex: 1,
            durationMinutes: 20,
            type: "video",
            videoUrl: "https://www.youtube.com/watch?v=2eWuYf-aZE4",
          },
        ],
      },
    ],
  },

  // 8. Productivity
  {
    id: "course-prod-801",
    slug: "deep-work-architecture-executive-productivity",
    title: "Deep Work Architecture & Executive Productivity Systems",
    category: "productivity",
    categoryLabel: "Productivity",
    description: "Design cognitive environments for deep work, master time-blocking cadences, build a digital second brain, and achieve radical output with less burnout.",
    instructor: {
      name: "Dr. Evelyn Adebayo",
      title: "Head of AI Research",
      organization: "DeepStream Africa",
    },
    coverImage: "https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1200&q=80",
    learningObjectives: [
      "Implement uninterrupted 90-minute ultradian focus cycles.",
      "Build a reliable digital second brain using PARA organizational principles.",
      "Eliminate context switching and reactive email checking habits.",
      "Automate meeting scheduling and agenda distillation.",
    ],
    difficultyLevel: "Beginner",
    duration: "3.5 Hours · 1 Module",
    durationMinutes: 210,
    rating: 4.97,
    reviewCount: 41,
    enrolledCount: 220,
    certificateEligible: true,
    published: true,
    modules: [
      {
        id: "mod-prod-1",
        courseId: "course-prod-801",
        title: "Module 1: The Neuroscience of Deep Work",
        description: "Maximizing cognitive throughput and shielding attention.",
        orderIndex: 1,
        lessons: [
          {
            id: "les-prod-1",
            moduleId: "mod-prod-1",
            courseId: "course-prod-801",
            title: "Lesson 1: The Cost of Attention Residue",
            description: "Why brief interruptions destroy complex problem-solving abilities.",
            orderIndex: 1,
            durationMinutes: 18,
            type: "reading",
            readingContent: `# Attention Residue in High-Performance Work

When you switch from Task A to Task B, your attention does not follow immediately. A residue of attention remains stuck contemplating the previous task.

### The 90-Minute Focus Protocol
- Block 90-minute windows with zero notifications.
- Define a single binary output required at the end of the block.
- Follow with a 15-minute complete detachment break (walking, hydration, no screens).`,
          },
        ],
      },
    ],
  },

  // 9. Technology Innovation
  {
    id: "course-inn-901",
    slug: "emerging-technologies-iot-decentralised-systems",
    title: "Emerging Technologies: Edge IoT, Utility Machines & Decentralised Networks",
    category: "technology_innovation",
    categoryLabel: "Technology innovation",
    description: "Explore the intersection of physical compute, telemetry sensors, edge AI, automated hardware revenue machines, and decentralised verification.",
    instructor: {
      name: "Engr. Osii Friday",
      title: "Chief Systems Architect",
      organization: "Rox Technologies Limited",
    },
    coverImage: "https://images.unsplash.com/photo-1508739773434-c26b3d09e071?auto=format&fit=crop&w=1200&q=80",
    learningObjectives: [
      "Analyze the economics of physical automated utility machines.",
      "Connect edge microcontrollers and telemetry modules to cloud backends.",
      "Implement cryptographic smart verification for revenue sharing.",
      "Evaluate hardware durability, maintenance cycles, and network resilience.",
    ],
    difficultyLevel: "Intermediate",
    duration: "6 Hours · 2 Modules",
    durationMinutes: 360,
    rating: 4.94,
    reviewCount: 36,
    enrolledCount: 154,
    certificateEligible: true,
    published: true,
    modules: [
      {
        id: "mod-inn-1",
        courseId: "course-inn-901",
        title: "Module 1: Physical Internet of Things & Automated Cash Flow",
        description: "Hardware revenue models and telemetry monitoring.",
        orderIndex: 1,
        lessons: [
          {
            id: "les-inn-1",
            moduleId: "mod-inn-1",
            courseId: "course-inn-901",
            title: "Lesson 1: Telemetry Data Ingestion for Remote Machine Operations",
            description: "Monitoring operational uptime, power consumption, and usage transactions remotely.",
            orderIndex: 1,
            durationMinutes: 24,
            type: "video",
            videoUrl: "https://www.youtube.com/watch?v=7Pq-S557XQU",
          },
        ],
      },
    ],
  },

  // 10. E-Commerce
  {
    id: "course-ecom-1001",
    slug: "global-ecommerce-crossborder-payments",
    title: "Global E-Commerce, Cross-Border Payments & Logistics Scale",
    category: "e_commerce",
    categoryLabel: "E-commerce",
    description: "Build an international direct-to-consumer store, integrate multi-currency checkout gateways, optimize international shipping, and scale revenue.",
    instructor: {
      name: "Michael Sterling",
      title: "Growth Advisor",
      organization: "Apex Capital Ventures",
    },
    coverImage: "https://images.unsplash.com/photo-1556742049-0a67c5574f73?auto=format&fit=crop&w=1200&q=80",
    learningObjectives: [
      "Configure multi-currency payment gateways with local debit/transfer methods.",
      "Minimize abandoned carts with 1-click checkout architectures.",
      "Negotiate 3PL logistics and reduce shipping customs turnaround.",
      "Calculate true landed cost and gross merchandise margin.",
    ],
    difficultyLevel: "Intermediate",
    duration: "5.5 Hours · 2 Modules",
    durationMinutes: 330,
    rating: 4.89,
    reviewCount: 27,
    enrolledCount: 128,
    certificateEligible: true,
    published: true,
    modules: [
      {
        id: "mod-ecom-1",
        courseId: "course-ecom-1001",
        title: "Module 1: Checkout Architecture & Payment Routing",
        description: "Eliminating payment drop-offs across local and international card schemes.",
        orderIndex: 1,
        lessons: [
          {
            id: "les-ecom-1",
            moduleId: "mod-ecom-1",
            courseId: "course-ecom-1001",
            title: "Lesson 1: Multi-Provider Fallback for Payment Gateways",
            description: "How smart routing recovers transactions when primary payment rails fail.",
            orderIndex: 1,
            durationMinutes: 20,
            type: "video",
            videoUrl: "https://www.youtube.com/watch?v=2eWuYf-aZE4",
          },
        ],
      },
    ],
  },

  // 11. Leadership
  {
    id: "course-lead-1101",
    slug: "executive-leadership-high-performance-teams",
    title: "Executive Leadership & Building High-Performance Tech Teams",
    category: "leadership",
    categoryLabel: "Leadership",
    description: "Cultivate high-trust engineering and commercial cultures, master difficult executive conversations, retain top talent, and steer organizational vision.",
    instructor: {
      name: "Dr. Evelyn Adebayo",
      title: "Head of AI Research",
      organization: "DeepStream Africa",
    },
    coverImage: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80",
    learningObjectives: [
      "Foster radical candor and psychological safety in technical teams.",
      "Run productive 1-on-1s and performance coaching reviews.",
      "Navigate crisis management and pivot communication with investors and staff.",
      "Develop executive presence and inspire cross-functional teams toward shared goals.",
    ],
    difficultyLevel: "Master",
    duration: "6 Hours · 2 Modules",
    durationMinutes: 360,
    rating: 4.96,
    reviewCount: 33,
    enrolledCount: 160,
    certificateEligible: true,
    published: true,
    modules: [
      {
        id: "mod-lead-1",
        courseId: "course-lead-1101",
        title: "Module 1: High-Trust Team Culture",
        description: "Setting high standards coupled with high psychological safety.",
        orderIndex: 1,
        lessons: [
          {
            id: "les-lead-1",
            moduleId: "mod-lead-1",
            courseId: "course-lead-1101",
            title: "Lesson 1: The Mechanics of Radical Candor",
            description: "Caring personally while challenging directly to elevate performance.",
            orderIndex: 1,
            durationMinutes: 22,
            type: "video",
            videoUrl: "https://www.youtube.com/watch?v=7Pq-S557XQU",
          },
        ],
      },
    ],
  },
];
