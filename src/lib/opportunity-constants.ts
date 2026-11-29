export type OpportunityCategoryId =
  | "employment"
  | "internships"
  | "freelancing"
  | "grants"
  | "scholarships"
  | "business_funding"
  | "contracts"
  | "tenders"
  | "startup_programmes"
  | "business_partnerships"
  | "technology_opportunities"
  | "equipment_opportunities"
  | "international_opportunities"
  | "professional_training"
  | "utility_machines"; // Backward compatibility

export interface OpportunityCategory {
  id: OpportunityCategoryId;
  label: string;
  iconName: string;
  description: string;
  badgeColor: string;
}

export const OPPORTUNITY_CATEGORIES: OpportunityCategory[] = [
  {
    id: "employment",
    label: "Employment",
    iconName: "Briefcase",
    description: "Full-time, part-time & executive roles across tech, engineering & operations",
    badgeColor: "bg-blue-100 text-blue-800 border-blue-200",
  },
  {
    id: "internships",
    label: "Internships",
    iconName: "GraduationCap",
    description: "Paid graduate apprenticeships, technical internships & trainee programs",
    badgeColor: "bg-indigo-100 text-indigo-800 border-indigo-200",
  },
  {
    id: "freelancing",
    label: "Freelancing",
    iconName: "Laptop",
    description: "Independent contracting, consulting gigs & fractional executive projects",
    badgeColor: "bg-cyan-100 text-cyan-800 border-cyan-200",
  },
  {
    id: "grants",
    label: "Grants",
    iconName: "Award",
    description: "Non-dilutive founder, research, community & innovation cash grants",
    badgeColor: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
  {
    id: "scholarships",
    label: "Scholarships",
    iconName: "BookOpen",
    description: "Academic fellowships, university tuition coverage & study research awards",
    badgeColor: "bg-violet-100 text-violet-800 border-violet-200",
  },
  {
    id: "business_funding",
    label: "Business funding",
    iconName: "DollarSign",
    description: "Pre-seed angel capital, venture debt facilities & equity investments",
    badgeColor: "bg-green-100 text-green-800 border-green-200",
  },
  {
    id: "contracts",
    label: "Contracts",
    iconName: "FileText",
    description: "Corporate procurement, vendor service orders & enterprise engagements",
    badgeColor: "bg-amber-100 text-amber-800 border-amber-200",
  },
  {
    id: "tenders",
    label: "Tenders",
    iconName: "Building",
    description: "Public sector RFPs, commercial bids & institutional infrastructure tenders",
    badgeColor: "bg-orange-100 text-orange-800 border-orange-200",
  },
  {
    id: "startup_programmes",
    label: "Startup programmes",
    iconName: "Rocket",
    description: "Incubators, venture studios, growth accelerators & residency labs",
    badgeColor: "bg-purple-100 text-purple-800 border-purple-200",
  },
  {
    id: "business_partnerships",
    label: "Business partnerships",
    iconName: "Handshake",
    description: "Joint ventures, co-marketing pacts, distribution channels & reseller rights",
    badgeColor: "bg-teal-100 text-teal-800 border-teal-200",
  },
  {
    id: "technology_opportunities",
    label: "Technology opportunities",
    iconName: "Cpu",
    description: "Cloud compute credits, GPU cluster pools, developer APIs & beta SDKs",
    badgeColor: "bg-sky-100 text-sky-800 border-sky-200",
  },
  {
    id: "equipment_opportunities",
    label: "Equipment opportunities",
    iconName: "Wrench",
    description: "Industrial machinery co-ownership, hardware leasing & tooling subsidies",
    badgeColor: "bg-stone-100 text-stone-800 border-stone-200",
  },
  {
    id: "international_opportunities",
    label: "International opportunities",
    iconName: "Globe",
    description: "Overseas tech visas, global summit delegations & cross-border fellowships",
    badgeColor: "bg-rose-100 text-rose-800 border-rose-200",
  },
  {
    id: "professional_training",
    label: "Professional training",
    iconName: "Sparkles",
    description: "Accredited masterclasses, professional certifications & executive bootcamps",
    badgeColor: "bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200",
  },
];

export type ApplicationTrackingStatus =
  | "discovered"
  | "saved"
  | "application_started"
  | "submitted"
  | "under_review"
  | "successful"
  | "unsuccessful";

export interface TrackingStageInfo {
  id: ApplicationTrackingStatus;
  label: string;
  stepNumber: number;
  description: string;
  color: string;
}

export const APPLICATION_TRACKING_STAGES: TrackingStageInfo[] = [
  {
    id: "discovered",
    label: "Discovered",
    stepNumber: 1,
    description: "Identified on Opportunity Radar and reviewed criteria",
    color: "bg-slate-100 text-slate-700 border-slate-300",
  },
  {
    id: "saved",
    label: "Saved",
    stepNumber: 2,
    description: "Bookmarked in personal radar for preparation",
    color: "bg-blue-100 text-blue-700 border-blue-300",
  },
  {
    id: "application_started",
    label: "Application Started",
    stepNumber: 3,
    description: "Drafting responses, gathering documents & preparing requirements",
    color: "bg-amber-100 text-amber-800 border-amber-300",
  },
  {
    id: "submitted",
    label: "Submitted",
    stepNumber: 4,
    description: "Application dispatched via official portal or partner desk",
    color: "bg-purple-100 text-purple-800 border-purple-300",
  },
  {
    id: "under_review",
    label: "Under Review",
    stepNumber: 5,
    description: "Application being assessed by selection committee or employer",
    color: "bg-cyan-100 text-cyan-800 border-cyan-300",
  },
  {
    id: "successful",
    label: "Successful",
    stepNumber: 6,
    description: "Offer extended, grant awarded, or contract approved",
    color: "bg-emerald-100 text-emerald-800 border-emerald-300",
  },
  {
    id: "unsuccessful",
    label: "Unsuccessful",
    stepNumber: 7,
    description: "Not selected for this cohort (feedback logged for next cycle)",
    color: "bg-rose-100 text-rose-800 border-rose-300",
  },
];

export interface ApplicationDocument {
  id: string;
  name: string;
  fileUrl: string;
  fileType: string;
  fileSize: string;
  uploadedAt: string;
}

export interface OpportunityItem {
  id: string | number;
  title: string;
  description: string;
  organization: string;
  category: OpportunityCategoryId;
  categoryLabel: string;
  location: string;
  isRemote?: boolean;
  eligibility: string[];
  requiredQualifications: string[];
  financialValue: string;
  applicationFee: string;
  deadline: string;
  closingDate: string; // ISO date format for calendar filtering
  publicationDate: string;
  requiredDocuments: string[];
  applicationInstructions: string;
  officialUrl: string;
  contactDetails: string;
  verificationStatus: "platform_verified" | "partner_verified" | "community_vetted";
  applyType: "internal" | "external" | "both";
  featured?: boolean;
  skills: string[];
  // Backwards compatibility for existing co-ownership machine pledges
  utilityData?: {
    estimatedCost: number;
    minParticipation: number;
    participationUnits: number;
    currentFunding: number;
    requiredFunding: number;
    ownershipStructure: string;
    operatingModel: string;
    risks: string;
    disclosures: string;
    rawRecord?: any;
  };
}

export interface OpportunityTrackerRecord {
  id?: number;
  opportunityId: string;
  userId: number;
  status: ApplicationTrackingStatus;
  selfReportedOutcome: string;
  isVerifiedOutcome: boolean;
  verifiedBy?: string | null;
  verifiedAt?: string | null;
  documents: ApplicationDocument[];
  notes: string;
  reminderDate?: string | null;
  submittedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

// 14 rich, verified seed opportunities covering all 14 requested categories
export const SEEDED_OPPORTUNITIES: OpportunityItem[] = [
  {
    id: "opp_emp_01",
    title: "Lead Distributed Systems Engineer (Fintech & Ledger Core)",
    description: "Join a top-tier African digital infrastructure enterprise to architect high-throughput transaction routing, idempotent payment settlement ledgers, and fault-tolerant microservices. You will collaborate directly with the CTO and platform leads.",
    organization: "PayMatrix Global Infrastructure",
    category: "employment",
    categoryLabel: "Employment",
    location: "Lagos, Nigeria (Hybrid)",
    isRemote: false,
    eligibility: [
      "Active Techperty Community Member",
      "Authorized to work in Nigeria or relocate to Lagos",
      "Track record in production financial or distributed software systems",
    ],
    requiredQualifications: [
      "Bachelor's or Master's in Computer Science, Software Engineering, or equivalent experience",
      "5+ years engineering with TypeScript, Node.js, Go, or Python",
      "Solid mastery of ACID database transactions, Redis queues, and Docker containerization",
      "Experience with automated CI/CD and production monitoring (Prometheus/Grafana)",
    ],
    financialValue: "₦1,200,000 – ₦1,800,000 / month + Equity & Health HMO",
    applicationFee: "Free / None",
    deadline: "Dec 28, 2026",
    closingDate: "2026-12-28",
    publicationDate: "Nov 20, 2026",
    requiredDocuments: [
      "Updated Curriculum Vitae (CV / Resume)",
      "Technical Portfolio or GitHub Profile Link",
      "Brief Statement of System Architecture Experience",
    ],
    applicationInstructions: "Submit your updated CV, link to your GitHub repository, and an architecture case study. Shortlisted candidates undergo a 45-minute technical system design walkthrough followed by an offer interview.",
    officialUrl: "https://paymatrix.io/careers/lead-distributed-systems",
    contactDetails: "careers@paymatrix.io · +234 1 888 4920",
    verificationStatus: "partner_verified",
    applyType: "both",
    featured: true,
    skills: ["TypeScript", "Distributed Systems", "PostgreSQL", "Docker", "Redis"],
  },
  {
    id: "opp_int_02",
    title: "AI Product & Data Engineering Apprenticeship Cohort 2027",
    description: "6-month structured rotational apprenticeship with intensive mentorship, hands-on production deployment rotations, and direct conversion pathway into full-time roles. Apprentices work on real customer data pipelines and voice AI bots.",
    organization: "Rox Technologies Innovation Labs",
    category: "internships",
    categoryLabel: "Internships",
    location: "Lagos / Remote",
    isRemote: true,
    eligibility: [
      "Enrolled in or recently graduated from a recognized higher institution (or certified self-taught bootcamp)",
      "Completed at least 2 courses in the Techperty Academy",
      "Available full-time (40 hours/week) for the 6-month duration",
    ],
    requiredQualifications: [
      "Foundational coding ability in Python or JavaScript/TypeScript",
      "Familiarity with SQL relational database queries and API endpoints",
      "Hunger for practical system building, rapid debugging, and documentation",
    ],
    financialValue: "₦250,000 / month stipend + Laptop allowance & Cloud Credits",
    applicationFee: "Free / None",
    deadline: "Jan 10, 2027",
    closingDate: "2027-01-10",
    publicationDate: "Nov 15, 2026",
    requiredDocuments: [
      "Academic Transcript or Proof of Graduation / Certification",
      "Techperty Profile Link or Unique ROX ID",
      "One Project Sample (Code Repo or Live Demo)",
    ],
    applicationInstructions: "Submit your application with your ROX ID and GitHub repo. Selected applicants complete a 72-hour practical data pipeline take-home challenge before final onboarding.",
    officialUrl: "https://roxtechnologies.com/apprenticeship-2027",
    contactDetails: "talent@roxtechnologies.com · Slack: #rox-apprenticeship",
    verificationStatus: "platform_verified",
    applyType: "both",
    featured: true,
    skills: ["Python", "Data Pipelines", "FastAPI", "SQL", "Git"],
  },
  {
    id: "opp_fre_03",
    title: "Fractional Lead Security Auditor & Smart Contract Reviewer",
    description: "Short-term advisory engagement to perform automated vulnerability analysis, access control review, and threat modeling for an institutional fintech gateway before mainnet launch.",
    organization: "Sovereign Trust Web3 Group",
    category: "freelancing",
    categoryLabel: "Freelancing",
    location: "Worldwide (Remote)",
    isRemote: true,
    eligibility: [
      "Demonstrated history of discovering and documenting security vulnerabilities or CVEs",
      "Ability to complete comprehensive audit reports within a 3-week window",
    ],
    requiredQualifications: [
      "3+ years in application penetration testing, cryptographic security, or smart contract audits",
      "Proficiency with static analysis tools (Slither, Mythril, OWASP ZAP, SonarQube)",
    ],
    financialValue: "$8,500 – $14,000 per audit milestone (USD or Crypto Settlement)",
    applicationFee: "Free / None",
    deadline: "Dec 22, 2026",
    closingDate: "2026-12-22",
    publicationDate: "Nov 25, 2026",
    requiredDocuments: [
      "Past Public Audit Reports or Bug Bounty Profiles (HackerOne/Immunefi)",
      "Consultancy Capability Statement",
    ],
    applicationInstructions: "Submit your audit credentials and 2 prior reports via the official portal. Interviews are held on Google Meet within 48 hours of review.",
    officialUrl: "https://sovereigntrust.io/audits/contract-rfp",
    contactDetails: "security@sovereigntrust.io · Signal: +1 415 902 3811",
    verificationStatus: "partner_verified",
    applyType: "external",
    featured: false,
    skills: ["AppSec", "Cryptography", "Penetration Testing", "Audit Reports"],
  },
  {
    id: "opp_gra_04",
    title: "Rox Technologies AI & Local Commerce Founder Grant",
    description: "Direct equity-free micro-grants for early-stage African tech builders and business owners automating regional supply chains, market commerce, and financial reconciliation. Cash support is combined with enterprise cloud vouchers.",
    organization: "Rox Technologies Ecosystem Desk",
    category: "grants",
    categoryLabel: "Grants",
    location: "Pan-Africa / Remote",
    isRemote: true,
    eligibility: [
      "Active Techperty Standard or Pro Tier Member",
      "Registered business or demonstrated working prototype/MVP",
      "Operating in Nigeria, Kenya, Ghana, Rwanda, or South Africa",
    ],
    requiredQualifications: [
      "Clear product vision addressing local business friction",
      "Commitment to public milestone reports in the Techperty community forum",
    ],
    financialValue: "₦3,500,000 Equity-Free Grant + $10,000 Cloud Infrastructure",
    applicationFee: "Free / None",
    deadline: "Jan 31, 2027",
    closingDate: "2027-01-31",
    publicationDate: "Nov 01, 2026",
    requiredDocuments: [
      "3-Page Pitch Deck or Product Specification Document",
      "2-Minute Loom/Video Prototype Demonstration",
      "Budget Breakdown & Milestone Roadmap",
    ],
    applicationInstructions: "Submit your video link, deck, and budget breakdown directly through the internal Opportunity Radar tracker or the Rox portal. Grant decisions are announced monthly.",
    officialUrl: "https://roxtechnologies.com/grants",
    contactDetails: "grants@roxtechnologies.com · WhatsApp: +234 913 464 7314",
    verificationStatus: "platform_verified",
    applyType: "both",
    featured: true,
    skills: ["AI Automation", "Product Strategy", "Fintech", "SME Tools"],
  },
  {
    id: "opp_sch_05",
    title: "Pan-African Advanced AI & Robotics Postgraduate Fellowship",
    description: "Full scholarship covering tuition, lab access, and living stipend for exceptional African engineers pursuing advanced research in physical computing, robotics control, and machine learning.",
    organization: "African Institute for Advanced Technology",
    category: "scholarships",
    categoryLabel: "Scholarships",
    location: "Kigali, Rwanda / Hybrid",
    isRemote: false,
    eligibility: [
      "Citizen of an African Union member nation",
      "Under 35 years of age at the time of application",
      "Committed to 2-year post-fellowship technology work in Africa",
    ],
    requiredQualifications: [
      "First Class or Second Class Upper Honours in Engineering, Physics, or Mathematics",
      "GRE / GATE scores or validated research thesis abstract",
    ],
    financialValue: "$28,000 Full Tuition + $1,200/mo Living Stipend + Health Insurance",
    applicationFee: "Free / None",
    deadline: "Feb 15, 2027",
    closingDate: "2027-02-15",
    publicationDate: "Nov 10, 2026",
    requiredDocuments: [
      "Certified Degree Certificate and Official Academic Transcripts",
      "Two Academic or Industry Letters of Recommendation",
      "1,000-Word Statement of Research Purpose",
    ],
    applicationInstructions: "Complete the online application form and upload scanned official transcripts. Semi-finalists undergo an oral defense of their research statement.",
    officialUrl: "https://aiat.edu.rw/fellowships/2027",
    contactDetails: "admissions@aiat.edu.rw · +250 788 349 201",
    verificationStatus: "partner_verified",
    applyType: "external",
    featured: false,
    skills: ["Robotics", "Deep Learning", "Embedded Systems", "Mathematics"],
  },
  {
    id: "opp_fun_06",
    title: "Seed Capital Investment Pool for Hardware & Supply Chain Tech",
    description: "Early-stage equity capital for hardware-enabled logistics, solar cold-chain facilities, and precision agricultural equipment builders with recurring customer traction.",
    organization: "Catalyst Africa Ventures",
    category: "business_funding",
    categoryLabel: "Business funding",
    location: "West & East Africa",
    isRemote: true,
    eligibility: [
      "Incorporated entity with active CAC / Registrar of Companies filings",
      "Minimum monthly recurring revenue (MRR) of ₦2,000,000 or verified pilot contracts",
      "At least two full-time co-founders",
    ],
    requiredQualifications: [
      "Audited or verified management financial accounts",
      "Clear defensibility, hardware IP, or distribution advantage",
    ],
    financialValue: "$50,000 – $250,000 Seed Equity / Convertible Note",
    applicationFee: "Free / None",
    deadline: "Jan 25, 2027",
    closingDate: "2027-01-25",
    publicationDate: "Nov 18, 2026",
    requiredDocuments: [
      "Company Investment Deck & Cap Table",
      "12-Month Historical Profit & Loss Sheet",
      "Customer Testimonials or Signed Letters of Intent (LOIs)",
    ],
    applicationInstructions: "Submit cap table and pitch deck through the Catalyst deal room. Investment Committee convenes bi-weekly.",
    officialUrl: "https://catalystafricaventures.com/dealroom",
    contactDetails: "deals@catalystafricaventures.com",
    verificationStatus: "partner_verified",
    applyType: "both",
    featured: true,
    skills: ["Venture Capital", "Financial Modeling", "Cap Table", "Hardware"],
  },
  {
    id: "opp_con_07",
    title: "Enterprise Fleet Telematics & IoT Gateway Deployment Contract",
    description: "Corporate vendor contract to install, calibrate, and support 150 real-time GPS and temperature telematics modules across interstate cold-chain distribution trucks.",
    organization: "Trans-Sahara Logistics Consortium",
    category: "contracts",
    categoryLabel: "Contracts",
    location: "Lagos & Port Harcourt, Nigeria",
    isRemote: false,
    eligibility: [
      "Registered CAC business entity with Tax Clearance Certificate",
      "Demonstrated ability to deploy certified field technicians across Lagos & Rivers state",
    ],
    requiredQualifications: [
      "Proven delivery of at least 2 enterprise IoT or telematics contracts",
      "Standard SLA guarantee of 4-hour on-site maintenance response",
    ],
    financialValue: "₦18,500,000 Annual Service & Hardware Maintenance Contract",
    applicationFee: "₦10,000 Tender Document Fee",
    deadline: "Dec 30, 2026",
    closingDate: "2026-12-30",
    publicationDate: "Nov 22, 2026",
    requiredDocuments: [
      "CAC Certificate of Incorporation & Status Report",
      "3-Year Tax Clearance Certificate",
      "Technical Proposal with Hardware Architecture Diagram",
      "Commercial Financial Bid Schedule",
    ],
    applicationInstructions: "Pay the document fee and download the tender technical dossier from the vendor portal. Submit sealed commercial bids before 4:00 PM on closing date.",
    officialUrl: "https://transsaharagroup.com/procurement/telematics-2026",
    contactDetails: "procurement@transsaharagroup.com · +234 803 992 0182",
    verificationStatus: "partner_verified",
    applyType: "external",
    featured: false,
    skills: ["IoT Telematics", "Hardware Deployment", "SLA Support", "Fleet Tracking"],
  },
  {
    id: "opp_ten_08",
    title: "Regional Renewable Mini-Grid Automated Metering Infrastructure Tender",
    description: "Public-private procurement tender for supply, cloud metering backend setup, and 12-month operational auditing of smart electricity meters for 3 semi-urban industrial clusters.",
    organization: "Rural Electrification Agency Partner Desk",
    category: "tenders",
    categoryLabel: "Tenders",
    location: "Oyo & Ogun State, Nigeria",
    isRemote: false,
    eligibility: [
      "Nigerian registered energy, electrical, or software engineering company",
      "NEMSA certification or accredited technical metering partners",
    ],
    requiredQualifications: [
      "Evidence of prior mini-grid or power metering deployments exceeding 500 nodes",
      "Audited financial statements for the past two fiscal years",
    ],
    financialValue: "₦45,000,000 Turnkey Procurement & Implementation",
    applicationFee: "₦25,000 Non-refundable Bid Submission Fee",
    deadline: "Jan 18, 2027",
    closingDate: "2027-01-18",
    publicationDate: "Nov 12, 2026",
    requiredDocuments: [
      "NEMSA Certified Technical Licenses",
      "Evidence of Pension Remittance (PENCOM) & ITF Compliance",
      "Detailed Bill of Engineering Measurement & Evaluation (BEME)",
    ],
    applicationInstructions: "Submit two physical copies of technical and commercial bids to the Tenders Board in Abuja and upload digital PDF copies on the REA portal.",
    officialUrl: "https://rea.gov.ng/tenders/ami-infrastructure",
    contactDetails: "tenders@rea.gov.ng · +234 9 461 7000",
    verificationStatus: "community_vetted",
    applyType: "external",
    featured: false,
    skills: ["Smart Metering", "Renewable Energy", "BEME", "Power Systems"],
  },
  {
    id: "opp_sta_09",
    title: "Rox Tech Foundry Accelerator: Autumn 2027 Residency",
    description: "12-week intensive founder bootcamp providing product engineering sprints, customer acquisition advisory, regulatory filing guidance, and Demo Day access to 40+ angel and institutional syndicates.",
    organization: "Rox Tech Foundry & Ventures",
    category: "startup_programmes",
    categoryLabel: "Startup programmes",
    location: "Lagos, Nigeria / Hybrid",
    isRemote: true,
    eligibility: [
      "Founding team with at least one technical software/hardware engineer",
      "Committed to building a scalable technology or automated business",
      "Ready to participate in weekly mastermind critiques and founder workshops",
    ],
    requiredQualifications: [
      "Functional prototype or live MVP with initial user validation",
      "Full-time commitment of at least one key co-founder during residency",
    ],
    financialValue: "₦10,000,000 Founder Capital + Co-working Desk & Legal Pack",
    applicationFee: "Free / None",
    deadline: "Jan 20, 2027",
    closingDate: "2027-01-20",
    publicationDate: "Nov 08, 2026",
    requiredDocuments: [
      "Product Pitch Deck (Max 12 Slides)",
      "Co-founder Bios and LinkedIn Profiles",
      "Demonstration Video / Screencast",
    ],
    applicationInstructions: "Submit via the Rox Tech founder portal. Top 15 teams are invited to Selection Day pitches before final cohort selection.",
    officialUrl: "https://roxtech.org/foundry/accelerator",
    contactDetails: "foundry@roxtech.org · Community Desk: #accelerator",
    verificationStatus: "platform_verified",
    applyType: "both",
    featured: true,
    skills: ["Founder Strategy", "Growth Marketing", "Pitching", "Product Sprints"],
  },
  {
    id: "opp_par_10",
    title: "Pan-African SME SaaS Distribution & Reseller Partnership",
    description: "Enterprise software partnership offering exclusive territory distribution rights, 30% recurring margin commissions, and joint marketing spend for accounting and inventory software.",
    organization: "LedgerCloud Africa",
    category: "business_partnerships",
    categoryLabel: "Business partnerships",
    location: "Nigeria, Ghana, Kenya",
    isRemote: true,
    eligibility: [
      "Technology consulting, IT services, or business advisory firm",
      "Existing portfolio of at least 25 commercial SME clients",
    ],
    requiredQualifications: [
      "Dedicated account manager or certified implementation specialist",
      "Capacity to deliver first-line customer onboarding and support",
    ],
    financialValue: "Up to ₦4,500,000 Monthly Recurring Commission Revenue Pool",
    applicationFee: "Free / None",
    deadline: "Rolling Admissions",
    closingDate: "2027-12-31",
    publicationDate: "Nov 05, 2026",
    requiredDocuments: [
      "Company Profile and SME Client Portfolio Overview",
      "Signed Mutual Non-Disclosure Agreement (MNDA)",
    ],
    applicationInstructions: "Register as an authorized partner on the partner desk. An onboarding director will contact you within 2 business days to issue partner credentials.",
    officialUrl: "https://ledgercloud.africa/partners/reseller",
    contactDetails: "partners@ledgercloud.africa · +234 1 902 4410",
    verificationStatus: "partner_verified",
    applyType: "both",
    featured: false,
    skills: ["B2B Sales", "SaaS Reselling", "Account Management", "Client Onboarding"],
  },
  {
    id: "opp_tec_11",
    title: "High-Performance Cloud GPU Compute & LLM Fine-Tuning Credits",
    description: "Access dedicated NVIDIA H100 and A100 GPU cluster hours to train, fine-tune, and deploy localized machine learning models, voice assistants, and computer vision algorithms.",
    organization: "Apex Compute Cluster Partner Lab",
    category: "technology_opportunities",
    categoryLabel: "Technology opportunities",
    location: "Global / Cloud API",
    isRemote: true,
    eligibility: [
      "Active Techperty Community Member",
      "Open-source code contribution or verified commercial AI application",
    ],
    requiredQualifications: [
      "Working knowledge of PyTorch, vLLM, HuggingFace, or ONNX runtimes",
      "Well-defined model architecture specification and compute estimation",
    ],
    financialValue: "$15,000 in Direct GPU Cluster Credits + Dedicated Slurm Access",
    applicationFee: "Free / None",
    deadline: "Rolling Admissions",
    closingDate: "2027-06-30",
    publicationDate: "Nov 14, 2026",
    requiredDocuments: [
      "Model Architecture & Training Plan (Max 2 Pages)",
      "GitHub Repo Link or Demo Notebook",
    ],
    applicationInstructions: "Submit your compute grant request with your model architecture doc. Vouchers are disbursed directly to your cluster dashboard within 5 business days.",
    officialUrl: "https://apexcluster.io/grants/ai-research",
    contactDetails: "compute@apexcluster.io",
    verificationStatus: "platform_verified",
    applyType: "both",
    featured: true,
    skills: ["GPU Computing", "PyTorch", "vLLM", "Model Fine-Tuning"],
  },
  {
    id: "opp_equ_12",
    title: "Precision CNC Metal Lathe & Industrial Milling Co-Ownership",
    description: "Industrial equipment syndicate allowing verified Techperty manufacturers and machine operators to acquire co-ownership units in precision computer-numerical-control manufacturing machinery.",
    organization: "Rox Technologies Industrial Hub",
    category: "equipment_opportunities",
    categoryLabel: "Equipment opportunities",
    location: "Ikeja Industrial Zone, Lagos",
    isRemote: false,
    eligibility: [
      "Verified Techperty Member with Standard or Pro tier subscription",
      "Completion of industrial workshop orientation or verified engineering credential",
    ],
    requiredQualifications: [
      "Familiarity with CNC G-code or CAD/CAM designs (AutoCAD, SolidWorks, Fusion 360)",
    ],
    financialValue: "₦8,500,000 Equipment Acquisition Pool (Unit size: ₦250,000)",
    applicationFee: "Free / None",
    deadline: "Jan 12, 2027",
    closingDate: "2027-01-12",
    publicationDate: "Nov 02, 2026",
    requiredDocuments: [
      "Proof of Identity (NIN or International Passport)",
      "Executed Machine Co-Ownership Expression of Interest",
    ],
    applicationInstructions: "Review the technical specifications, operating maintenance schedule, and ownership agreement. Express interest or pledge your participation units.",
    officialUrl: "https://techperty.roxtech.org/workspace?tab=opportunities",
    contactDetails: "industrial@roxtech.org · +234 913 464 7314",
    verificationStatus: "platform_verified",
    applyType: "both",
    featured: true,
    skills: ["CNC Machining", "CAD/CAM", "Manufacturing", "Asset Co-Ownership"],
    utilityData: {
      estimatedCost: 8500000,
      minParticipation: 250000,
      participationUnits: 34,
      currentFunding: 5250000,
      requiredFunding: 8500000,
      ownershipStructure: "Co-ownership trust administered by Rox Technologies Limited",
      operatingModel: "Centralized maintenance, certified operator dispatch & contract manufacturing revenue",
      risks: "Industrial power fluctuations, tooling replacement, client payment lead times",
      disclosures: "Asset participation is subject to certified operating governance agreements.",
    },
  },
  {
    id: "opp_int_13",
    title: "Global Tech Innovator Talent Visa & UK Expansion Fellowship",
    description: "Endorsement support, legal filing stipend, and UK trade mission delegation for exceptional African founders expanding their software and enterprise ventures into European markets.",
    organization: "British-African Tech Chamber",
    category: "international_opportunities",
    categoryLabel: "International opportunities",
    location: "London, UK / Hybrid",
    isRemote: true,
    eligibility: [
      "Founder or key C-level technology executive of a proven business entity",
      "Demonstrated product traction or intellectual property patents",
      "Valid international passport with at least 12 months validity",
    ],
    requiredQualifications: [
      "Proven media coverage, international awards, or institutional investment backing",
      "Documented business expansion roadmap for the UK/European market",
    ],
    financialValue: "£12,000 Endorsement Legal Package + London Demo Day Exhibition",
    applicationFee: "Free / None",
    deadline: "Feb 28, 2027",
    closingDate: "2027-02-28",
    publicationDate: "Nov 16, 2026",
    requiredDocuments: [
      "International Passport Data Page",
      "UK Expansion Plan and Financial Projections",
      "Three Letters of Recommendation from Recognized Tech Industry Leaders",
    ],
    applicationInstructions: "Submit your comprehensive application pack. Selected founders receive 1-on-1 immigration attorney guidance through the official Global Talent Visa endorsement route.",
    officialUrl: "https://brit-africantech.org/fellowship-2027",
    contactDetails: "delegation@brit-africantech.org · London Office: +44 20 7946 0912",
    verificationStatus: "partner_verified",
    applyType: "external",
    featured: true,
    skills: ["Market Expansion", "Immigration Law", "Pitching", "International Trade"],
  },
  {
    id: "opp_trn_14",
    title: "Certified Enterprise Cloud Architect & DevOps Masterclass",
    description: "Executive 8-week virtual immersion training with real-world infrastructure labs covering AWS, Kubernetes, Terraform, and automated security pipelines with fully funded certification exam vouchers.",
    organization: "CloudOps Professional Institute",
    category: "professional_training",
    categoryLabel: "Professional training",
    location: "Virtual Classroom / Weekend Sessions",
    isRemote: true,
    eligibility: [
      "Active Techperty Community Member",
      "At least 1 year of software development or IT system administration experience",
    ],
    requiredQualifications: [
      "Basic Linux command line fluency and networking concepts (TCP/IP, DNS)",
    ],
    financialValue: "₦650,000 Course Value (100% Fully Subsidized for Verified Members)",
    applicationFee: "Free / None",
    deadline: "Dec 31, 2026",
    closingDate: "2026-12-31",
    publicationDate: "Nov 04, 2026",
    requiredDocuments: [
      "Techperty Member Profile Verification",
      "Short Letter of Motivation (Why you want to specialize in Cloud Architecture)",
    ],
    applicationInstructions: "Enroll through the Techperty Academy integration or submit your application ticket. Cohort starts on the first Saturday of January.",
    officialUrl: "https://cloudopsinstitute.org/masterclass/2027",
    contactDetails: "admissions@cloudopsinstitute.org · WhatsApp: +234 812 345 6789",
    verificationStatus: "platform_verified",
    applyType: "both",
    featured: false,
    skills: ["Kubernetes", "AWS", "Terraform", "CI/CD", "Linux"],
  },
];
