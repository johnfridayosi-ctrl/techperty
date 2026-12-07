// Unified Administrative Control Centre Constants & Permissions

export const ADMIN_ROLES = [
  {
    key: "super_admin",
    label: "Super Administrator",
    badge: "bg-purple-600 text-white",
    description: "Unrestricted master governance over all financial, operational, and system assets.",
    level: 100,
  },
  {
    key: "admin",
    label: "Platform Administrator",
    badge: "bg-indigo-600 text-white",
    description: "Full day-to-day administrative authority across all modules and member operations.",
    level: 90,
  },
  {
    key: "finance_admin",
    label: "Finance Administrator",
    badge: "bg-emerald-600 text-white",
    description: "Authority over payments, reconciliations, wallet ledgers, subscriptions, and refunds.",
    level: 80,
  },
  {
    key: "membership_manager",
    label: "Membership Manager",
    badge: "bg-sky-600 text-white",
    description: "Manages member profiles, tiers, subscriptions, card orders, and onboarding.",
    level: 70,
  },
  {
    key: "partner_manager",
    label: "Partner Manager",
    badge: "bg-cyan-600 text-white",
    description: "Manages merchant directory, venue verifications, and perk redemptions (No financial access).",
    level: 60,
  },
  {
    key: "opportunity_manager",
    label: "Opportunity Manager",
    badge: "bg-amber-600 text-white",
    description: "Full management of Opportunity Radar, vetting listings, and tracking applications.",
    level: 60,
  },
  {
    key: "academy_manager",
    label: "Academy Manager",
    badge: "bg-blue-600 text-white",
    description: "Oversees curriculum, courses, modules, quizzes, certificates, and mentor schedules.",
    level: 60,
  },
  {
    key: "community_moderator",
    label: "Community Moderator",
    badge: "bg-rose-600 text-white",
    description: "Moderates community threads, comments, and public adverts (No private financial access).",
    level: 50,
  },
  {
    key: "support_agent",
    label: "Customer Support",
    badge: "bg-teal-600 text-white",
    description: "Handles member support tickets, answers inquiries, and manages resolution workflows.",
    level: 50,
  },
  {
    key: "partner_account_manager",
    label: "Partner Account Manager",
    badge: "bg-slate-700 text-white",
    description: "Merchant relations, merchant terminal support, and onboarding assistance.",
    level: 50,
  },
] as const;

export type AdminRoleKey = (typeof ADMIN_ROLES)[number]["key"];

export const STANDARD_MEMBER_ROLE = {
  key: "member" as const,
  label: "Standard Member",
  badge: "bg-slate-100 text-slate-700",
  description: "Standard registered member with regular community and workspace access.",
  level: 0,
};

export const ALL_ROLES_WITH_MEMBER = [
  ...ADMIN_ROLES,
  STANDARD_MEMBER_ROLE,
] as const;

// Granular Permission Matrix for all 22 Admin Modules
export type AdminModuleKey =
  | "overview"
  | "members"
  | "chiefs_council"
  | "plans"
  | "subscriptions"
  | "financial_records"
  | "wallet_ledger"
  | "community_pool"
  | "points"
  | "referrals"
  | "rewards"
  | "partners"
  | "partner_offers"
  | "opportunities"
  | "marketplace"
  | "academy"
  | "mentors"
  | "events"
  | "community"
  | "asset_projects"
  | "notifications"
  | "support"
  | "analytics"
  | "settings"
  | "audit_logs";

export const ROLE_PERMISSIONS: Record<AdminRoleKey, AdminModuleKey[]> = {
  super_admin: [
    "overview",
    "members",
    "chiefs_council",
    "plans",
    "subscriptions",
    "financial_records",
    "wallet_ledger",
    "community_pool",
    "points",
    "referrals",
    "rewards",
    "partners",
    "partner_offers",
    "opportunities",
    "marketplace",
    "academy",
    "mentors",
    "events",
    "community",
    "asset_projects",
    "notifications",
    "support",
    "analytics",
    "settings",
    "audit_logs",
  ],
  admin: [
    "overview",
    "members",
    "chiefs_council",
    "plans",
    "subscriptions",
    "financial_records",
    "wallet_ledger",
    "community_pool",
    "points",
    "referrals",
    "rewards",
    "partners",
    "partner_offers",
    "opportunities",
    "marketplace",
    "academy",
    "mentors",
    "events",
    "community",
    "asset_projects",
    "notifications",
    "support",
    "analytics",
    "settings",
    "audit_logs",
  ],
  finance_admin: [
    "overview",
    "chiefs_council",
    "financial_records",
    "wallet_ledger",
    "community_pool",
    "plans",
    "subscriptions",
    "points",
    "referrals",
    "rewards",
    "analytics",
    "audit_logs",
    "support",
  ],
  membership_manager: [
    "overview",
    "members",
    "chiefs_council",
    "plans",
    "subscriptions",
    "points",
    "referrals",
    "support",
    "notifications",
    "analytics",
  ],
  partner_manager: [
    "overview",
    "partners",
    "partner_offers",
    "marketplace",
    "support",
    "analytics",
  ],
  partner_account_manager: [
    "overview",
    "partners",
    "partner_offers",
    "support",
  ],
  opportunity_manager: [
    "overview",
    "opportunities",
    "asset_projects",
    "support",
    "analytics",
  ],
  academy_manager: [
    "overview",
    "academy",
    "mentors",
    "events",
    "support",
  ],
  community_moderator: [
    "overview",
    "community",
    "marketplace",
    "notifications",
    "support",
  ],
  support_agent: [
    "overview",
    "support",
    "members",
    "community",
  ],
};

export function canAccessModule(role: string | undefined | null, module: AdminModuleKey, isOwner: boolean = false): boolean {
  if (isOwner) return true;
  if (!role) return false;
  if (role === "admin" || role === "super_admin") return true;
  const permissions = ROLE_PERMISSIONS[role as AdminRoleKey];
  return permissions ? permissions.includes(module) : false;
}

// 12 Support Ticket Categories required by the User
export const TICKET_CATEGORIES = [
  { key: "account_access", label: "Account access" },
  { key: "membership", label: "Membership" },
  { key: "payments", label: "Payments" },
  { key: "points", label: "Points" },
  { key: "rewards", label: "Rewards" },
  { key: "referrals", label: "Referrals" },
  { key: "partners", label: "Partners" },
  { key: "courses", label: "Courses" },
  { key: "marketplace", label: "Marketplace" },
  { key: "opportunities", label: "Opportunities" },
  { key: "events", label: "Events" },
  { key: "technical", label: "Technical issues" },
] as const;

export type TicketCategoryKey = (typeof TICKET_CATEGORIES)[number]["key"];

// 6 Support Ticket Statuses required by the User
export const TICKET_STATUSES = [
  { key: "open", label: "Open", color: "bg-blue-100 text-blue-800 border-blue-200" },
  { key: "assigned", label: "Assigned", color: "bg-indigo-100 text-indigo-800 border-indigo-200" },
  { key: "in_progress", label: "In Progress", color: "bg-amber-100 text-amber-800 border-amber-200" },
  { key: "awaiting_response", label: "Awaiting Response", color: "bg-purple-100 text-purple-800 border-purple-200" },
  { key: "resolved", label: "Resolved", color: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  { key: "closed", label: "Closed", color: "bg-slate-100 text-slate-700 border-slate-200" },
] as const;

export type TicketStatusKey = (typeof TICKET_STATUSES)[number]["key"];

export interface SupportTicketResponse {
  id: string;
  senderId: number;
  senderName: string;
  senderRole: string;
  message: string;
  isInternalNote?: boolean;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  userId: number;
  userName: string;
  userEmail: string;
  category: TicketCategoryKey;
  priority: "low" | "medium" | "high" | "urgent";
  status: TicketStatusKey;
  subject: string;
  message: string;
  assignedToAdminId?: number;
  assignedToAdminName?: string;
  responses: SupportTicketResponse[];
  createdAt: string;
  updatedAt: string;
}

export interface AdminAuditLog {
  id: string;
  adminId: number;
  adminName: string;
  adminEmail: string;
  actionType:
    | "financial_adjustment"
    | "points_adjustment"
    | "membership_change"
    | "partner_approval"
    | "commission_approval"
    | "account_suspension"
    | "permission_change"
    | "ticket_resolution"
    | "system_setting_update";
  category: string;
  targetEntity: string;
  details: string;
  ipAddress?: string;
  createdAt: string;
}

export interface MasterDashboardKPIs {
  totalMembers: number;
  activeMembers: number;
  newRegistrations: number;
  membershipDistribution: Record<string, number>;
  paidMemberships: number;
  subscriptionRenewals: number;
  paymentCollections: number;
  refunds: number;
  refundCount: number;
  pointsIssued: number;
  rewardsRedeemed: number;
  referralPerformance: {
    totalReferrals: number;
    topReferrers: { name: string; email: string; code: string; count: number }[];
  };
  partnerCount: number;
  opportunitiesPublished: number;
  academyEnrolments: number;
  eventRegistrations: number;
  marketplaceActivity: {
    totalAdverts: number;
    activeAdverts: number;
    cardOrdersCount: number;
    cardOrdersVolume: number;
  };
  supportTickets: {
    total: number;
    open: number;
    inProgress: number;
    resolved: number;
  };
}
