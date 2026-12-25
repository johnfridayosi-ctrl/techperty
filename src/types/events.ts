export const MAX_EVENTS_BOARD = 10;

export interface EventFlyer {
  id: string;
  title: string;
  subtitle?: string;
  eventDate?: string;
  location?: string;
  flyerUrl: string;
  linkUrl: string;
  ctaText?: string;
  isActive: boolean;
  priority: number;
  clicks: number;
  createdAt: string;
  updatedAt: string;
}

export const INITIAL_EVENT_FLYERS: EventFlyer[] = [
  {
    id: "evt_founder_summit_01",
    title: "7-Day Techperty Momentum Challenge",
    subtitle:
      "Meet your Momentum Coach for a 7-day practical AI & asset-building sprint. Earn +550 Techperty Points, unlock badges, and enter the Utility Asset Co-Ownership Draw.",
    eventDate: "7-Day Interactive Challenge",
    location: "Momentum Coach · +550 Pts",
    flyerUrl: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80",
    linkUrl: "/workspace?tab=momentum-challenge",
    ctaText: "Start Challenge",
    isActive: true,
    priority: 1,
    clicks: 0,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
  },
  {
    id: "evt_tech_clinic_02",
    title: "Rox Technologies Operator & Utility Clinic",
    subtitle: "Live walkthrough of productive asset pools, engineering ops, and founder growth.",
    eventDate: "Thursdays · 4:00 PM WAT",
    location: "Interactive Briefing",
    flyerUrl: "https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=1200&q=80",
    linkUrl: "/workspace?tab=opportunities",
    ctaText: "Explore Opportunities",
    isActive: true,
    priority: 2,
    clicks: 0,
    createdAt: "2026-12-05T00:00:00.000Z",
    updatedAt: "2026-12-05T00:00:00.000Z",
  },
];
