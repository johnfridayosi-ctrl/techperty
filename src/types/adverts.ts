export const MAX_ADVERTS = 21;

export interface Advert {
  id: string;
  title: string;
  tagline: string;
  description: string;
  category: string; // "Fintech & Payments" | "Cloud & AI" | "Hardware & Energy" | "Developer Tools" | "Utility Machines" | "Events & Networking" | "Business Services"
  badge: string; // "Featured Partner" | "Community Perk" | "Exclusive Deal" | "Verified Sponsor" | "Event Spotlight" | "Special Offer"
  linkUrl: string;
  ctaText: string;
  sponsorName: string;
  imageUrl?: string | null;
  accentColor?: string; // "orange" | "blue" | "emerald" | "purple" | "amber" | "indigo"
  isActive: boolean;
  priority: number; // 1 to 21
  clicks: number;
  impressions: number;
  createdAt: string;
  updatedAt: string;
}

export const INITIAL_ADVERTS: Advert[] = [
  {
    id: "adv_paystack_01",
    title: "Paystack Startup Fee Rebates",
    tagline: "Process payments across Africa with 0% gateway fees for 90 days",
    description: "Exclusive partnership perk for verified Rox Tech Community members. Accelerate your business launch with automated Paystack recurring billing integration, tokenized card payments, and dedicated developer onboarding support.",
    category: "Fintech & Payments",
    badge: "Featured Partner",
    linkUrl: "https://paystack.com",
    ctaText: "Claim Payment Perk",
    sponsorName: "Paystack Nigeria",
    accentColor: "emerald",
    isActive: true,
    priority: 1,
    clicks: 142,
    impressions: 1840,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "adv_gcp_02",
    title: "Google Cloud $2,000 Founder Credits",
    tagline: "Build scalable cloud systems with zero infrastructure costs",
    description: "Access Google Cloud credits, Vertex AI foundation models, Firebase production tiers, and technical mentorship sessions tailored for early-stage software engineers and platform operators.",
    category: "Cloud & AI",
    badge: "Community Perk",
    linkUrl: "https://cloud.google.com/startup",
    ctaText: "Apply for Credits",
    sponsorName: "Google for Startups",
    accentColor: "blue",
    isActive: true,
    priority: 2,
    clicks: 98,
    impressions: 1420,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "adv_logistics_03",
    title: "GIG Logistics Priority Merchant Rates",
    tagline: "Same-day interstate e-commerce delivery discounts across Nigeria",
    description: "Power your physical merchandise and utility hardware distribution with discounted freight rates, live tracking APIs, and priority pick-up services dedicated to Techperty founders.",
    category: "Business Services",
    badge: "Verified Sponsor",
    linkUrl: "https://giglogistics.com",
    ctaText: "Activate Merchant Rate",
    sponsorName: "GIG Logistics",
    accentColor: "orange",
    isActive: true,
    priority: 3,
    clicks: 64,
    impressions: 980,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 96).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "adv_solar_04",
    title: "5kVA Solar Inverter Bundle with 20% Off",
    tagline: "Uninterrupted 24/7 power backup for tech workstations and hubs",
    description: "Pure sine wave lithium-battery solar setups designed to keep development machines, monitors, and local servers running without national grid interruptions.",
    category: "Hardware & Energy",
    badge: "Special Offer",
    linkUrl: "https://roxtech.org",
    ctaText: "View Hardware Specs",
    sponsorName: "SunPower Africa",
    accentColor: "amber",
    isActive: true,
    priority: 4,
    clicks: 112,
    impressions: 1650,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 120).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "adv_mcp_05",
    title: "Master AI Agent Orchestration Masterclass",
    tagline: "Live Saturday workshop on production LLM tools and sidecars",
    description: "Learn how to build autonomous agentic workflows, custom MCP toolkits, and dynamic orchestration pipelines for client businesses using Claude 3.5 Sonnet and Gemini 2.0 Flash.",
    category: "Developer Tools",
    badge: "Exclusive Deal",
    linkUrl: "https://docs.anthropic.com",
    ctaText: "Explore Curriculum",
    sponsorName: "AI Builders Network",
    accentColor: "purple",
    isActive: true,
    priority: 5,
    clicks: 182,
    impressions: 2100,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 144).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "adv_summit_06",
    title: "Abuja Tech & Innovation Summit 2026",
    tagline: "Over 1,200 founders, tech executives, and government leaders gathering in FCDA",
    description: "Secure your VIP member pass for 2 days of masterclasses, investor pitch sessions, startup exhibitions, and private founder mixers. Special 40% discount for Rox Community members.",
    category: "Events & Networking",
    badge: "Event Spotlight",
    linkUrl: "https://roxtech.org",
    ctaText: "Get VIP Pass",
    sponsorName: "FCDA Innovation Desk",
    accentColor: "indigo",
    isActive: true,
    priority: 6,
    clicks: 240,
    impressions: 2750,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 168).toISOString(),
    updatedAt: new Date().toISOString(),
  },
];
