export const CHIEFS_TOTAL_SEATS = 12;
export const CHIEFS_DONATION_USD = 2000;
export const CHIEFS_DEFAULT_FX_RATE = 1600; // NGN per 1 USD (configurable via CHIEFS_USD_TO_NGN_RATE)

export interface ChiefSeatDefinition {
  seatNumber: number;
  seatTitle: string;
  governancePortfolio: string;
}

export const TWELVE_CHIEF_SEATS: ChiefSeatDefinition[] = [
  {
    seatNumber: 1,
    seatTitle: "First Chair · Sovereign Steward",
    governancePortfolio: "Ecosystem Strategy & Charter Stewardship",
  },
  {
    seatNumber: 2,
    seatTitle: "Second Chair · Grand Chancellor",
    governancePortfolio: "Governance Resolutions & Consensus",
  },
  {
    seatNumber: 3,
    seatTitle: "Third Chair · Keeper of Treasury",
    governancePortfolio: "Capital Allocation & Pool Oversight",
  },
  {
    seatNumber: 4,
    seatTitle: "Fourth Chair · Warden of Innovation",
    governancePortfolio: "AI Systems & Deep Tech Direction",
  },
  {
    seatNumber: 5,
    seatTitle: "Fifth Chair · Custodian of Industry",
    governancePortfolio: "Utility Machinery & Asset Deployment",
  },
  {
    seatNumber: 6,
    seatTitle: "Sixth Chair · Envoy of Alliances",
    governancePortfolio: "Institutional & Partner Relations",
  },
  {
    seatNumber: 7,
    seatTitle: "Seventh Chair · Arbiter of Standards",
    governancePortfolio: "Quality Audits & Trust Protocols",
  },
  {
    seatNumber: 8,
    seatTitle: "Eighth Chair · Patron of Learning",
    governancePortfolio: "Academy Curricula & Mentorship",
  },
  {
    seatNumber: 9,
    seatTitle: "Ninth Chair · Marshal of Expansion",
    governancePortfolio: "Regional Chapters & Growth Initiatives",
  },
  {
    seatNumber: 10,
    seatTitle: "Tenth Chair · Sentinel of Equity",
    governancePortfolio: "Member Rights & Fair Distributions",
  },
  {
    seatNumber: 11,
    seatTitle: "Eleventh Chair · Herald of Ventures",
    governancePortfolio: "Founder Incubation & Deal Flow",
  },
  {
    seatNumber: 12,
    seatTitle: "Twelfth Chair · Keeper of Horizons",
    governancePortfolio: "Long-Term Vision & Legacy Impact",
  },
];

export interface ChiefSeatInterestRecord {
  id: number;
  seatNumber: number;
  status: "pending" | "approved" | "rejected";
  pledgeStatement: string | null;
  motivationNote: string | null;
  adminNotes: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface ChiefSeatRecord {
  seatNumber: number;
  seatTitle: string;
  governancePortfolio: string;
  status: "vacant" | "pending" | "occupied";
  userId: number | null;
  memberName: string | null;
  membershipCode: string | null;
  donationUsd: number | null;
  donationNgn: number | null;
  amountRevealed: boolean;
  pledgeStatement: string | null;
  securedAt: string | null;
  pendingHoldActive: boolean;
  isCurrentUser: boolean;
  myInterestStatus: "none" | "pending" | "approved" | "rejected";
}

export function formatUsd(amount: number): string {
  return `$${new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)}`;
}

export function formatNairaWhole(amount: number): string {
  return `₦${new Intl.NumberFormat("en-NG", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(amount))}`;
}

export function resolveMemberCode(user: {
  id?: number | null;
  referralCode?: string | null;
}): string {
  const code = (user.referralCode || "").trim();
  if (code && code !== "ROX-MEMBERSHIP") {
    return code.toUpperCase();
  }
  const numericId = Number(user.id || 0);
  if (numericId > 0) {
    return `ROX-${1000 + numericId}`;
  }
  return "ROX-1000";
}
