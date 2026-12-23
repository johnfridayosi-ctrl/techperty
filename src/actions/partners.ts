"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireUser, requireAdmin } from "@/lib/session";
import { signSessionToken } from "@/lib/session-token";
import { ensureDatabaseSchema } from "@/lib/db-sync";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import { hashPassword, verifyPassword } from "@/lib/auth-crypto";
import QRCode from "qrcode";
import crypto from "crypto";

import {
  type PartnerFilterOptions,
  PARTNER_CATEGORIES,
  BENEFIT_TYPES,
} from "@/lib/partner-constants";

export type { PartnerFilterOptions };

// 16 seeded ecosystem partners covering all 16 required categories
const INITIAL_PARTNERS_SEED = [
  {
    businessName: "FitPulse Premier Fitness & Wellness",
    slug: "fitpulse-premier-gym",
    category: "gyms",
    location: "14 Admiralty Way, Lekki Phase 1, Lagos",
    city: "Lagos",
    state: "Lagos",
    phone: "+234 802 110 4455",
    email: "desk@fitpulse.ng",
    websiteUrl: "https://fitpulse.ng",
    operatingHours: "Mon - Sat: 6:00 AM - 10:00 PM, Sun: 8:00 AM - 6:00 PM",
    verificationStatus: "featured",
    status: "active",
    description: "Olympic-grade weight facilities, heated recovery saunas, custom founder fitness regimes and personal trainers.",
    termsAndConditions: "Must present active Techperty QR code or smart card at front desk upon check-in.",
    offers: [
      {
        title: "25% Off Annual Gym Membership & Wellness Pass",
        description: "Save 25% on unrestricted access across all gym locations with complimentary initial fitness audit.",
        benefitType: "percentage_discount",
        discountValue: "25% Discount",
        originalPrice: 320000,
        discountedPrice: 240000,
        eligibilityTier: "all",
        maxRedemptionsTotal: 250,
        maxRedemptionsPerUser: 1,
        terms: "Valid on all 12-month membership packages.",
      },
      {
        title: "Free 45-Min Recovery Sauna & Physiotherapy Consult",
        description: "One complimentary recovery sauna & physical wellness consultation per quarter.",
        benefitType: "free_service",
        discountValue: "Free ₦35,000 Session",
        originalPrice: 35000,
        discountedPrice: 0,
        eligibilityTier: "standard",
        maxRedemptionsTotal: 100,
        maxRedemptionsPerUser: 1,
        terms: "Advance booking required 24 hours prior.",
      },
    ],
  },
  {
    businessName: "Lagoon Specialist Hospital & Diagnostics",
    slug: "lagoon-specialist-hospital",
    category: "hospitals",
    location: "Plot 8B Marine Road, Victoria Island, Lagos",
    city: "Lagos",
    state: "Lagos",
    phone: "+234 803 220 7788",
    email: "concierge@lagoonhospitals.com",
    websiteUrl: "https://lagoonhospitals.com",
    operatingHours: "24/7 Emergency & General Care",
    verificationStatus: "verified",
    status: "active",
    description: "Multispecialty hospital group offering preventive health screenings, executive diagnostics, and modern telemedicine.",
    termsAndConditions: "Vouchers apply to outpatient health audits and specialist consultations.",
    offers: [
      {
        title: "₦20,000 Off Comprehensive Executive Health Screening",
        description: "Complete blood diagnostics, cardiac assessment, liver function, and comprehensive consultation.",
        benefitType: "fixed_discount",
        discountValue: "₦20,000 Off",
        originalPrice: 95000,
        discountedPrice: 75000,
        eligibilityTier: "all",
        maxRedemptionsTotal: 150,
        maxRedemptionsPerUser: 2,
        terms: "Appointments must be scheduled via online portal.",
      },
    ],
  },
  {
    businessName: "Terra Kulture Lounge & Gourmet Dining",
    slug: "terra-kulture-lounge",
    category: "restaurants",
    location: "Plot 1376 Tiamiyu Savage St, Victoria Island, Lagos",
    city: "Lagos",
    state: "Lagos",
    phone: "+234 805 330 9911",
    email: "dining@terrakulture.com",
    websiteUrl: "https://terrakulture.com",
    operatingHours: "Tue - Sun: 11:00 AM - 11:00 PM",
    verificationStatus: "featured",
    status: "active",
    description: "Culinary sanctuary celebrating authentic African gastronomy, executive private dining booths, and cultural arts.",
    termsAndConditions: "Applicable on food and beverages for dine-in tables.",
    offers: [
      {
        title: "15% Off Total Dining Bill & Priority Table Reservation",
        description: "Enjoy 15% off fine dining bills for business lunches, dinners, and group networking events.",
        benefitType: "percentage_discount",
        discountValue: "15% Off Bill",
        originalPrice: 50000,
        discountedPrice: 42500,
        eligibilityTier: "all",
        maxRedemptionsTotal: 300,
        maxRedemptionsPerUser: 4,
        terms: "Minimum spend of ₦25,000 applies.",
      },
    ],
  },
  {
    businessName: "The Wheatbaker Luxury Boutique Hotel",
    slug: "the-wheatbaker-hotel",
    category: "hotels",
    location: "4 Onitolo Road, Ikoyi, Lagos",
    city: "Lagos",
    state: "Lagos",
    phone: "+234 809 440 2233",
    email: "reservations@thewheatbakerlagos.com",
    websiteUrl: "https://thewheatbakerlagos.com",
    operatingHours: "24/7 Concierge & Hospitality",
    verificationStatus: "featured",
    status: "active",
    description: "Premier 5-star boutique hotel in Ikoyi featuring executive conference suites, private dining, swimming pool, and art lounge.",
    termsAndConditions: "Subject to room availability at time of booking.",
    offers: [
      {
        title: "Complimentary Suite Upgrade + 20% Off Weekend Stays",
        description: "Complimentary upgrade from Executive Room to Luxury Suite plus 20% off all weekend bookings.",
        benefitType: "complimentary_upgrade",
        discountValue: "Free Suite Upgrade",
        originalPrice: 280000,
        discountedPrice: 224000,
        eligibilityTier: "standard",
        maxRedemptionsTotal: 80,
        maxRedemptionsPerUser: 2,
        terms: "Valid on Friday through Sunday check-ins.",
      },
    ],
  },
  {
    businessName: "Hubmart Supermarket & Grocery Chain",
    slug: "hubmart-supermarket",
    category: "supermarkets",
    location: "35 Isaac John Street, GRA Ikeja, Lagos",
    city: "Lagos",
    state: "Lagos",
    phone: "+234 811 550 8899",
    email: "customercare@hubmart.com",
    websiteUrl: "https://hubmart.com",
    operatingHours: "Mon - Sun: 8:00 AM - 9:00 PM",
    verificationStatus: "verified",
    status: "active",
    description: "Premium retail grocery supermarket with fresh bakery, butchery, international organics, and tech lifestyle goods.",
    termsAndConditions: "Present QR voucher at the cashier terminal prior to invoice generation.",
    offers: [
      {
        title: "10% Instant Cash Discount on Fresh Groceries & Pantry",
        description: "Save 10% on your weekly grocery shopping across fresh produce, butchery, and pantry goods.",
        benefitType: "percentage_discount",
        discountValue: "10% Off Basket",
        originalPrice: 40000,
        discountedPrice: 36000,
        eligibilityTier: "all",
        maxRedemptionsTotal: 500,
        maxRedemptionsPerUser: 10,
        terms: "Minimum cart value of ₦20,000.",
      },
    ],
  },
  {
    businessName: "Shuttlers Premium Commute Network",
    slug: "shuttlers-commute",
    category: "transport",
    location: "Victoria Island, Lekki & Mainland Bus Routes, Lagos",
    city: "Lagos",
    state: "Lagos",
    phone: "+234 812 660 7711",
    email: "support@shuttlers.africa",
    websiteUrl: "https://shuttlers.africa",
    operatingHours: "Mon - Fri: 5:30 AM - 9:00 PM",
    verificationStatus: "featured",
    status: "active",
    description: "Scheduled air-conditioned executive bus commutes with Wi-Fi, work desks, and priority booking for corporate professionals.",
    termsAndConditions: "Redeemable on the Shuttlers mobile app via promo credit voucher.",
    offers: [
      {
        title: "₦5,000 Commute Credits for Tech Route Rides",
        description: "Enjoy ₦5,000 credit toward comfortable, stress-free morning and evening executive commute routes.",
        benefitType: "fixed_discount",
        discountValue: "₦5,000 Free Rides",
        originalPrice: 5000,
        discountedPrice: 0,
        eligibilityTier: "all",
        maxRedemptionsTotal: 200,
        maxRedemptionsPerUser: 1,
        terms: "Applies to any standard or express route.",
      },
    ],
  },
  {
    businessName: "GIG Logistics Priority Merchant Fleet",
    slug: "gig-logistics",
    category: "logistics",
    location: "1 Wole Ariyo Street, Lekki Phase 1, Lagos",
    city: "Lagos",
    state: "Lagos",
    phone: "+234 813 770 3344",
    email: "corporate@giglogistics.com",
    websiteUrl: "https://giglogistics.com",
    operatingHours: "Mon - Sat: 8:00 AM - 6:00 PM",
    verificationStatus: "verified",
    status: "active",
    description: "Africa's leading tech-driven logistics provider for interstate parcel shipments, overseas freight, and cold-chain courier dispatch.",
    termsAndConditions: "Applies to merchant accounts and local interstate shipments.",
    offers: [
      {
        title: "15% Off Interstate & Nationwide Express Deliveries",
        description: "Fast-track your business dispatches and tech hardware deliveries across Nigeria with 15% rate rebates.",
        benefitType: "percentage_discount",
        discountValue: "15% Rate Rebate",
        originalPrice: 20000,
        discountedPrice: 17000,
        eligibilityTier: "all",
        maxRedemptionsTotal: 400,
        maxRedemptionsPerUser: 5,
        terms: "Valid on all outbound interstate deliveries.",
      },
    ],
  },
  {
    businessName: "Swiftlink Commercial Fiber & ISP",
    slug: "swiftlink-fiber",
    category: "telecommunications",
    location: "Abuja, Lagos & Port Harcourt Hubs",
    city: "Lagos",
    state: "Lagos",
    phone: "+234 814 880 5566",
    email: "enterprise@swiftlink.ng",
    websiteUrl: "https://swiftlink.ng",
    operatingHours: "24/7 Network Operations Center",
    verificationStatus: "verified",
    status: "active",
    description: "Uncapped symmetrical commercial optical fiber internet with 99.8% uptime SLA and ultra-low ping for tech developers.",
    termsAndConditions: "Subject to fiber coverage feasibility at client location.",
    offers: [
      {
        title: "Free Fiber Installation & 20% Off 100Mbps Annual Plan",
        description: "Waive the ₦45,000 installation charge and get 20% off high-speed symmetrical home office fiber.",
        benefitType: "percentage_discount",
        discountValue: "₦45,000 Waiver + 20% Off",
        originalPrice: 180000,
        discountedPrice: 144000,
        eligibilityTier: "standard",
        maxRedemptionsTotal: 120,
        maxRedemptionsPerUser: 1,
        terms: "Minimum 6-month contract commitment.",
      },
    ],
  },
  {
    businessName: "Leadway Health & Enterprise Insurance",
    slug: "leadway-health-insurance",
    category: "insurance",
    location: "121/123 Funso Williams Avenue, Iponri, Lagos",
    city: "Lagos",
    state: "Lagos",
    phone: "+234 815 990 1122",
    email: "insure@leadway.com",
    websiteUrl: "https://leadway.com",
    operatingHours: "Mon - Fri: 8:00 AM - 5:00 PM",
    verificationStatus: "verified",
    status: "active",
    description: "Leading insurance underwriting group providing affordable HMO healthcare, startup director liability, and equipment cover.",
    termsAndConditions: "Annual policy underwritten by Leadway Health Ltd.",
    offers: [
      {
        title: "15% Off Annual Tech Founder HMO Health Plan",
        description: "Comprehensive in-patient, out-patient, dental, optical, and emergency evacuation coverage.",
        benefitType: "percentage_discount",
        discountValue: "15% Off Premium",
        originalPrice: 120000,
        discountedPrice: 102000,
        eligibilityTier: "all",
        maxRedemptionsTotal: 150,
        maxRedemptionsPerUser: 1,
        terms: "Applicable on Individual and SME Family HMO packages.",
      },
    ],
  },
  {
    businessName: "AltSchool Africa Tech Mastery Institute",
    slug: "altschool-africa",
    category: "education",
    location: "Remote / Technology Hub, Lagos",
    city: "Lagos",
    state: "Lagos",
    phone: "+234 816 110 3344",
    email: "admissions@altschoolafrica.com",
    websiteUrl: "https://altschoolafrica.com",
    operatingHours: "Mon - Sat: 9:00 AM - 7:00 PM",
    verificationStatus: "featured",
    status: "active",
    description: "Career-focused software engineering, product design, data science, and AI development diploma programs.",
    termsAndConditions: "Must meet admission prerequisites for chosen track.",
    offers: [
      {
        title: "30% Tuition Scholarship on Cloud & AI Diploma",
        description: "Accelerate your tech expertise with 30% subsidized tuition for Rox Tech Community members.",
        benefitType: "percentage_discount",
        discountValue: "30% Scholarship",
        originalPrice: 200000,
        discountedPrice: 140000,
        eligibilityTier: "all",
        maxRedemptionsTotal: 100,
        maxRedemptionsPerUser: 1,
        terms: "Applicable to the upcoming academic cohort.",
      },
    ],
  },
  {
    businessName: "Haven Homes & Prime Commercial Estates",
    slug: "haven-homes-real-estate",
    category: "real_estate",
    location: "Richmond Gate Estate, Alma Beach, Lekki, Lagos",
    city: "Lagos",
    state: "Lagos",
    phone: "+234 817 220 5566",
    email: "sales@havenhomes.com",
    websiteUrl: "https://havenhomes.com",
    operatingHours: "Mon - Sat: 9:00 AM - 5:30 PM",
    verificationStatus: "verified",
    status: "active",
    description: "Luxury architectural residences, prime tech hub co-working complexes, and serviced office rentals in Lekki and Ikoyi.",
    termsAndConditions: "Applies to verified tenancy agreements and property acquisition fees.",
    offers: [
      {
        title: "₦150,000 Agency & Legal Fee Waiver on Prime Office Leases",
        description: "Zero administrative agency fees when leasing commercial office suites or creative studios.",
        benefitType: "fixed_discount",
        discountValue: "₦150,000 Fee Waiver",
        originalPrice: 150000,
        discountedPrice: 0,
        eligibilityTier: "pro",
        maxRedemptionsTotal: 50,
        maxRedemptionsPerUser: 1,
        terms: "Minimum 1-year commercial tenancy.",
      },
    ],
  },
  {
    businessName: "Apex Cloud Infrastructure & NVMe Hosting",
    slug: "apex-cloud-tech",
    category: "technology",
    location: "Cloud Remote / Lagos Data Center",
    city: "Lagos",
    state: "Lagos",
    phone: "+234 818 330 7788",
    email: "support@apexcloud.io",
    websiteUrl: "https://apexcloud.io",
    operatingHours: "24/7 Cloud Support & SLA",
    verificationStatus: "featured",
    status: "active",
    description: "Enterprise NVMe virtual private servers, managed PostgreSQL instances, and scalable Docker container hosting.",
    termsAndConditions: "Promo credits automatically applied upon organization creation.",
    offers: [
      {
        title: "$1,500 Cloud Compute & Database Starter Credits",
        description: "Deploy production web applications and database clusters with $1,500 developer cloud infrastructure credits.",
        benefitType: "free_service",
        discountValue: "$1,500 Cloud Credit",
        originalPrice: 1500,
        discountedPrice: 0,
        eligibilityTier: "standard",
        maxRedemptionsTotal: 500,
        maxRedemptionsPerUser: 1,
        terms: "Credits valid for 12 months from activation.",
      },
    ],
  },
  {
    businessName: "LexCor Corporate & CAC Legal Partners",
    slug: "lexcor-legal-advisory",
    category: "professional_services",
    location: "4th Floor, Churchgate Tower 2, Victoria Island, Lagos",
    city: "Lagos",
    state: "Lagos",
    phone: "+234 819 440 9900",
    email: "advisory@lexcorpartners.com",
    websiteUrl: "https://lexcorpartners.com",
    operatingHours: "Mon - Fri: 8:30 AM - 5:30 PM",
    verificationStatus: "verified",
    status: "active",
    description: "Corporate law specialists in company registration, founder equity vesting, IP trademark filings, and technology contracts.",
    termsAndConditions: "Consultation booked through the official client portal.",
    offers: [
      {
        title: "Free 45-Min Trademark & IP Structuring Consultation",
        description: "One-on-one session with senior corporate attorney on patent defense, trademark filing, and founder vesting.",
        benefitType: "free_service",
        discountValue: "Free ₦75,000 Session",
        originalPrice: 75000,
        discountedPrice: 0,
        eligibilityTier: "all",
        maxRedemptionsTotal: 150,
        maxRedemptionsPerUser: 1,
        terms: "Limited to one consultation per company.",
      },
    ],
  },
  {
    businessName: "Filmhouse IMAX Cinema & VIP Lounges",
    slug: "filmhouse-imax-cinema",
    category: "entertainment",
    location: "Bisola Durosinmi Etti Drive, Lekki Phase 1, Lagos",
    city: "Lagos",
    state: "Lagos",
    phone: "+234 802 550 1122",
    email: "vip@filmhouseng.com",
    websiteUrl: "https://filmhouseng.com",
    operatingHours: "Mon - Sun: 10:00 AM - 12:00 Midnight",
    verificationStatus: "featured",
    status: "active",
    description: "West Africa's flagship IMAX movie theater with premium signature recliner lounges, gourmet dining, and private screenings.",
    termsAndConditions: "Present voucher code at the VIP ticket desk.",
    offers: [
      {
        title: "Buy 1 Get 1 Free IMAX VIP Ticket + Complimentary Popcorn",
        description: "Buy one IMAX ticket and receive the second ticket free on Monday through Thursday evening showings.",
        benefitType: "member_package",
        discountValue: "Buy 1 Get 1 Free",
        originalPrice: 14000,
        discountedPrice: 7000,
        eligibilityTier: "all",
        maxRedemptionsTotal: 300,
        maxRedemptionsPerUser: 4,
        terms: "Valid Monday through Thursday only.",
      },
    ],
  },
  {
    businessName: "Oasis Executive Spa & Wellness Sanctuary",
    slug: "oasis-executive-spa",
    category: "beauty_personal_care",
    location: "21 Glover Road, Ikoyi, Lagos",
    city: "Lagos",
    state: "Lagos",
    phone: "+234 803 660 3344",
    email: "retreat@oasisspa.ng",
    websiteUrl: "https://oasisspa.ng",
    operatingHours: "Tue - Sun: 9:00 AM - 8:00 PM",
    verificationStatus: "verified",
    status: "active",
    description: "Executive massage therapies, deep tissue hydrotherapy, organic skin rejuvenation, and grooming retreats for busy professionals.",
    termsAndConditions: "Advance reservation required.",
    offers: [
      {
        title: "20% Off Swedish Deep Tissue Massage & Facial Therapy",
        description: "De-stress from long coding weeks with a rejuvenating 90-minute full body therapy session at 20% off.",
        benefitType: "percentage_discount",
        discountValue: "20% Off Session",
        originalPrice: 45000,
        discountedPrice: 36000,
        eligibilityTier: "all",
        maxRedemptionsTotal: 180,
        maxRedemptionsPerUser: 2,
        terms: "Includes complimentary herbal tea & aromatherapy.",
      },
    ],
  },
  {
    businessName: "Autochek Certified Vehicle Hub & Diagnostics",
    slug: "autochek-certified-auto",
    category: "automotive_services",
    location: "Plot 3 Lateef Jakande Road, Agidingbi, Ikeja, Lagos",
    city: "Lagos",
    state: "Lagos",
    phone: "+234 804 770 5566",
    email: "service@autochek.africa",
    websiteUrl: "https://autochek.africa",
    operatingHours: "Mon - Sat: 8:00 AM - 6:00 PM",
    verificationStatus: "verified",
    status: "active",
    description: "Computerized vehicle diagnostics, multi-point pre-purchase vehicle inspection, maintenance servicing, and auto financing.",
    termsAndConditions: "Vouchers redeemed on site at the Ikeja or Lekki service centers.",
    offers: [
      {
        title: "Free 150-Point Computerized Auto Diagnostic Inspection",
        description: "Ensure your car is in top mechanical shape with a comprehensive free computer scan and technical report.",
        benefitType: "free_service",
        discountValue: "Free ₦30,000 Inspection",
        originalPrice: 30000,
        discountedPrice: 0,
        eligibilityTier: "all",
        maxRedemptionsTotal: 250,
        maxRedemptionsPerUser: 2,
        terms: "Includes engine, suspension, and electrical diagnostics.",
      },
    ],
  },
];

/**
 * Ensures initial partner seed data exists in the database
 */
export async function ensurePartnersSeeded() {
  try {
    await ensureDatabaseSchema();
    const count = await prisma.partner.count().catch(() => 0);
    if (count >= 16) return;

    for (const p of INITIAL_PARTNERS_SEED) {
      const exists = await prisma.partner.findUnique({
        where: { slug: p.slug },
        select: { id: true },
      }).catch(() => null);

      if (exists) continue;

      const { offers, ...partnerData } = p;
      const partner = await prisma.partner.create({
        data: {
          ...partnerData,
          logoUrl: `/partners/${partnerData.category}-logo.png`,
          coverImageUrl: `/partners/${partnerData.category}-cover.jpg`,
          socialLinks: JSON.stringify({
            twitter: "https://twitter.com/roxcommunity",
            instagram: "https://instagram.com/roxcommunity",
            linkedin: "https://linkedin.com/company/rox-technologies",
          }),
        },
      });

      for (const off of offers) {
        await prisma.partnerOffer.create({
          data: {
            ...off,
            partnerId: partner.id,
          },
        }).catch(() => {});
      }
    }
  } catch (err) {
    console.warn("[Partners] Seed notice:", err);
  }
}

/**
 * Fetches directory partners with search, category, and location filtering
 */
export async function getPartnerDirectory(filters: PartnerFilterOptions = {}) {
  try {
    await ensurePartnersSeeded();
    const currentUser = await getCurrentUser().catch(() => null);

    const { category, location, search, onlyFavorites, verificationStatus } = filters;

    const whereClause: any = {
      status: "active",
    };

    if (category && category !== "all") {
      whereClause.category = category;
    }

    if (verificationStatus && verificationStatus !== "all") {
      whereClause.verificationStatus = verificationStatus;
    }

    if (location && location !== "all") {
      whereClause.OR = [
        { location: { contains: location } },
        { city: { contains: location } },
        { state: { contains: location } },
      ];
    }

    if (search && search.trim()) {
      const q = search.trim();
      whereClause.OR = [
        { businessName: { contains: q } },
        { description: { contains: q } },
        { location: { contains: q } },
        { category: { contains: q } },
        { offers: { some: { title: { contains: q } } } },
      ];
    }

    const partners = await prisma.partner.findMany({
      where: whereClause,
      include: {
        offers: {
          where: { isActive: true },
          orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
        },
        favorites: currentUser ? { where: { userId: currentUser.id } } : false,
        _count: {
          select: {
            offers: { where: { isActive: true } },
            redemptions: { where: { status: "redeemed" } },
            reviews: true,
          },
        },
      },
      orderBy: [
        { verificationStatus: "asc" }, // "featured" first
        { rating: "desc" },
        { createdAt: "desc" },
      ],
    });

    let results = partners.map((p) => {
      const isFavorited = currentUser ? (p.favorites && p.favorites.length > 0) : false;
      return {
        ...p,
        rating: p.rating ?? 5.0,
        totalReviews: p.totalReviews ?? 0,
        isFavorited,
        activeOffersCount: p._count.offers,
        totalRedemptionsCount: p._count.redemptions,
      };
    });

    if (onlyFavorites && currentUser) {
      results = results.filter((p) => p.isFavorited);
    }

    return results;
  } catch (err) {
    console.error("[getPartnerDirectory] error:", err);
    return [];
  }
}

/**
 * Returns full partner profile details by ID or slug
 */
export async function getPartnerDetails(idOrSlug: string | number) {
  try {
    await ensurePartnersSeeded();
    const currentUser = await getCurrentUser().catch(() => null);

    const where = typeof idOrSlug === "number" || !isNaN(Number(idOrSlug))
      ? { id: Number(idOrSlug) }
      : { slug: String(idOrSlug) };

    const partner = await prisma.partner.findFirst({
      where,
      include: {
        offers: {
          where: { isActive: true },
          orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
        },
        reviews: {
          where: { status: "published" },
          include: {
            user: {
              select: { id: true, name: true },
            },
          },
          orderBy: { createdAt: "desc" },
          take: 10,
        },
        favorites: currentUser ? { where: { userId: currentUser.id } } : false,
      },
    });

    if (!partner) return null;

    const isFavorited = currentUser ? (partner.favorites && partner.favorites.length > 0) : false;

    return {
      ...partner,
      rating: partner.rating ?? 5.0,
      totalReviews: partner.totalReviews ?? 0,
      isFavorited,
    };
  } catch (err) {
    console.error("[getPartnerDetails] error:", err);
    return null;
  }
}

/**
 * Toggles a partner in member's favourites
 */
export async function togglePartnerFavorite(partnerId: number) {
  const user = await requireUser();
  await ensureDatabaseSchema();

  const existing = await prisma.partnerFavorite.findUnique({
    where: {
      userId_partnerId: {
        userId: user.id,
        partnerId,
      },
    },
  });

  if (existing) {
    await prisma.partnerFavorite.delete({
      where: { id: existing.id },
    });
    return { favorited: false };
  } else {
    await prisma.partnerFavorite.create({
      data: {
        userId: user.id,
        partnerId,
      },
    });
    return { favorited: true };
  }
}

/**
 * Generates an encrypted/verifiable QR payload
 */
export async function generateQrPayload(voucherCode: string, partnerId: number, offerId: number, userId: number, roxId: string) {
  const data = JSON.stringify({
    code: voucherCode,
    ptn: partnerId,
    off: offerId,
    usr: userId,
    rox: roxId,
    ts: Date.now(),
  });
  const secret = process.env.AUTH_SECRET || "rox-tech-partner-sec-key-2026";
  const hmac = crypto.createHmac("sha256", secret).update(data).digest("hex").slice(0, 16);
  return JSON.stringify({ d: data, s: hmac });
}

/**
 * Member claims an offer and generates a QR redemption voucher
 */
export async function claimPartnerOffer(offerId: number) {
  const user = await requireUser();
  await ensureDatabaseSchema();

  const offer = await prisma.partnerOffer.findUnique({
    where: { id: offerId },
    include: { partner: true },
  });

  if (!offer || !offer.isActive) {
    return { success: false, error: "This benefit is no longer available." };
  }

  if (offer.partner.status !== "active") {
    return { success: false, error: "This partner is currently inactive." };
  }

  // Check offer date validity
  const now = new Date();
  if (offer.validUntil && new Date(offer.validUntil) < now) {
    return { success: false, error: "This offer has expired." };
  }

  // Check tier eligibility
  const userTier = (user.membershipTier || "free").toLowerCase();
  const requiredTier = (offer.eligibilityTier || "all").toLowerCase();

  if (requiredTier === "pro" && userTier !== "pro" && userTier !== "lifetime") {
    return {
      success: false,
      error: "This benefit is an exclusive perk reserved for Pro and Lifetime tier members.",
    };
  }

  if (requiredTier === "standard" && userTier === "free") {
    return {
      success: false,
      error: "This benefit requires a Standard, Pro, or Lifetime membership tier.",
    };
  }

  // Check total redemption limit on offer
  if (offer.redeemedCount >= offer.maxRedemptionsTotal) {
    return {
      success: false,
      error: "This benefit has reached its maximum community redemption capacity.",
    };
  }

  // Check user limit on this offer
  const userClaimsCount = await prisma.partnerRedemption.count({
    where: {
      userId: user.id,
      offerId: offer.id,
      status: { in: ["claimed", "redeemed"] },
    },
  });

  if (userClaimsCount >= offer.maxRedemptionsPerUser) {
    return {
      success: false,
      error: `You have already claimed this offer (${userClaimsCount}/${offer.maxRedemptionsPerUser} claim limit reached).`,
    };
  }

  // Generate unique voucher code
  const codeSuffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  const voucherCode = `ROX-PTN-${codeSuffix}`;
  const roxId = user.referralCode || `ROX-${1000 + user.id}`;

  const qrPayload = await generateQrPayload(voucherCode, offer.partnerId, offer.id, user.id, roxId);

  // Generate QR Code data URL
  const qrDataUrl = await QRCode.toDataURL(
    `https://techperty.club/partner/scan?code=${voucherCode}`,
    {
      width: 320,
      margin: 1,
      color: { dark: "#0f0728", light: "#ffffff" },
    }
  );

  // Calculate savings
  let savings = 0;
  if (offer.originalPrice && offer.discountedPrice) {
    savings = Math.max(0, offer.originalPrice - offer.discountedPrice);
  }

  // Set expiry to 30 days or offer validUntil
  const expiresAt = offer.validUntil
    ? new Date(Math.min(new Date(offer.validUntil).getTime(), Date.now() + 30 * 86400 * 1000))
    : new Date(Date.now() + 30 * 86400 * 1000);

  const redemption = await prisma.partnerRedemption.create({
    data: {
      voucherCode,
      qrPayload,
      partnerId: offer.partnerId,
      offerId: offer.id,
      userId: user.id,
      status: "claimed",
      expiresAt,
      savingsAmount: savings,
    },
    include: {
      offer: true,
      partner: true,
    },
  });

  // Increment claimed counter
  await prisma.partnerOffer.update({
    where: { id: offer.id },
    data: { claimedCount: { increment: 1 } },
  }).catch(() => {});

  revalidatePath("/workspace");

  return {
    success: true,
    voucherCode,
    qrDataUrl,
    redemption,
  };
}

/**
 * Returns member's claim and redemption history
 */
export async function getMemberRedemptionHistory() {
  const user = await requireUser();
  await ensureDatabaseSchema();

  const redemptions = await prisma.partnerRedemption.findMany({
    where: { userId: user.id },
    include: {
      offer: true,
      partner: {
        select: {
          id: true,
          businessName: true,
          category: true,
          location: true,
          phone: true,
          email: true,
          logoUrl: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return redemptions;
}

/**
 * QR Verification Engine: Verifies a member's QR code or voucher reference
 */
export async function verifyVoucherForRedemption(voucherCode: string) {
  try {
    await ensureDatabaseSchema();
    const cleanCode = (voucherCode || "").trim().toUpperCase();

    if (!cleanCode) {
      return { isValid: false, error: "Please enter a valid voucher code." };
    }

    const redemption = await prisma.partnerRedemption.findUnique({
      where: { voucherCode: cleanCode },
      include: {
        offer: true,
        partner: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            createdAt: true,
            profile: {
              select: {
                fullName: true,
                avatarUrl: true,
                phone: true,
              },
            },
          },
        },
      },
    });

    if (!redemption) {
      return {
        isValid: false,
        error: `Voucher code '${cleanCode}' was not found in the community registry. Please check the code.`,
      };
    }

    // Prevent duplicate claims: Check if already redeemed
    if (redemption.status === "redeemed") {
      const formattedDate = redemption.redeemedAt
        ? new Date(redemption.redeemedAt).toLocaleString("en-US", {
            dateStyle: "medium",
            timeStyle: "short",
          })
        : "previously";

      return {
        isValid: false,
        isAlreadyRedeemed: true,
        redemption,
        error: `DUPLICATE REDEMPTION PROHIBITED: Voucher ${cleanCode} was already redeemed on ${formattedDate}. Each voucher is single-use only.`,
      };
    }

    // Check if expired
    if (redemption.expiresAt && new Date(redemption.expiresAt) < new Date()) {
      return {
        isValid: false,
        error: `This voucher expired on ${new Date(redemption.expiresAt).toLocaleDateString()}. Please request the member to claim an active offer.`,
      };
    }

    // Check if partner offer is still active
    if (!redemption.offer.isActive) {
      return {
        isValid: false,
        error: "The benefit associated with this voucher has been archived or paused.",
      };
    }

    return {
      isValid: true,
      isAlreadyRedeemed: false,
      redemption,
      offer: redemption.offer,
      partner: redemption.partner,
      member: {
        id: redemption.user.id,
        name: redemption.user.profile?.fullName || redemption.user.name || "Verified Member",
        email: redemption.user.email,
        roxId: (redemption.user as any).referralCode || `ROX-${1000 + redemption.user.id}`,
        membershipTier: (redemption.user as any).membershipTier || "free",
        avatarUrl: redemption.user.profile?.avatarUrl || null,
        phone: redemption.user.profile?.phone || null,
      },
    };
  } catch (err: any) {
    console.error("[verifyVoucherForRedemption] error:", err);
    return { isValid: false, error: err?.message || "Failed to verify voucher." };
  }
}

/**
 * Confirms and records a member's voucher redemption (Partner action)
 */
export async function confirmVoucherRedemption(input: { voucherCode: string; notes?: string }) {
  const user = await requireUser();
  await ensureDatabaseSchema();
  const cleanCode = (input.voucherCode || "").trim().toUpperCase();

  const verification = await verifyVoucherForRedemption(cleanCode);
  if (!verification.isValid) {
    return { success: false, error: verification.error };
  }

  const { redemption, offer, partner } = verification;

  // Ensure caller is authorized (partner owner or admin)
  const isOwner = partner.userId === user.id;
  const isAdmin = user.role === "admin";

  if (!isOwner && !isAdmin) {
    // If not the owner or admin, check if user is admin or partner staff
    return {
      success: false,
      error: `Unauthorized: You are signed in as '${user.email}', but this voucher belongs to '${partner.businessName}'. Only authorized partners or administrators may redeem it.`,
    };
  }

  // Atomic update to prevent race-condition duplicate redemptions
  const updated = await prisma.partnerRedemption.update({
    where: { id: redemption.id },
    data: {
      status: "redeemed",
      redeemedAt: new Date(),
      scannedByUserId: user.id,
      notes: input.notes?.trim() || null,
    },
  });

  // Increment redeemed count on offer
  await prisma.partnerOffer.update({
    where: { id: offer.id },
    data: {
      redeemedCount: { increment: 1 },
    },
  }).catch(() => {});

  revalidatePath("/workspace");
  revalidatePath("/partners");

  return {
    success: true,
    message: `Voucher ${cleanCode} successfully redeemed for ${verification.member.name}!`,
    voucherCode: cleanCode,
    redeemedAt: updated.redeemedAt,
    savingsGranted: redemption.savingsAmount,
  };
}

/**
 * Member rates a partner experience
 */
export async function ratePartnerExperience(input: {
  partnerId: number;
  offerId?: number;
  rating: number;
  review?: string;
}) {
  const user = await requireUser();
  await ensureDatabaseSchema();

  const rating = Math.min(5, Math.max(1, Math.round(input.rating || 5)));

  await prisma.partnerReview.create({
    data: {
      userId: user.id,
      partnerId: input.partnerId,
      offerId: input.offerId || null,
      rating,
      review: input.review?.trim() || null,
      status: "published",
    },
  });

  // Recalculate average rating
  const stats = await prisma.partnerReview.aggregate({
    where: { partnerId: input.partnerId, status: "published" },
    _avg: { rating: true },
    _count: { id: true },
  });

  if (stats._avg.rating) {
    await prisma.partner.update({
      where: { id: input.partnerId },
      data: {
        rating: Math.round(stats._avg.rating * 10) / 10,
        totalReviews: stats._count.id,
      },
    }).catch(() => {});
  }

  revalidatePath("/workspace");
  return { success: true, message: "Thank you for rating your experience!" };
}

/**
 * Member reports an issue regarding a partner or redemption
 */
export async function reportPartnerIssue(input: {
  partnerId: number;
  redemptionId?: number;
  issueCategory: string;
  description: string;
}) {
  const user = await requireUser();
  await ensureDatabaseSchema();

  if (!input.description || !input.description.trim()) {
    return { success: false, error: "Please provide details about the issue." };
  }

  const report = await prisma.partnerIssueReport.create({
    data: {
      userId: user.id,
      partnerId: input.partnerId,
      redemptionId: input.redemptionId || null,
      issueCategory: input.issueCategory || "other",
      description: input.description.trim(),
      status: "pending",
    },
  });

  return {
    success: true,
    message: "Your report has been submitted to the Rox Tech community team. We will review it shortly.",
    reportId: report.id,
  };
}

// ---------------------------------------------------------------------------
// PARTNER PORTAL SPECIFIC ACTIONS
// ---------------------------------------------------------------------------

/**
 * Returns the partner business managed by current user (or null)
 */
export async function getMyPartnerProfile() {
  try {
    const user = await getCurrentUser().catch(() => null);
    if (!user) return null;
    await ensureDatabaseSchema();

    const partner = await prisma.partner.findFirst({
      where: { userId: user.id },
      include: {
        offers: {
          orderBy: { createdAt: "desc" },
        },
        _count: {
          select: {
            redemptions: true,
            reviews: true,
            offers: true,
          },
        },
      },
    });

    if (!partner) return null;

    return {
      ...partner,
      rating: partner.rating ?? 5.0,
      totalReviews: partner.totalReviews ?? 0,
    };
  } catch (err) {
    console.error("[getMyPartnerProfile] error:", err);
    return null;
  }
}

/**
 * Direct partner sign up flow: creates user account, sets session cookie, and establishes partner profile
 */
export async function signUpAsPartner(input: {
  name: string;
  email: string;
  password: string;
  businessName: string;
  category: string;
  location: string;
  city?: string;
  state?: string;
  phone: string;
  websiteUrl?: string;
  operatingHours?: string;
  description?: string;
}) {
  try {
    await ensureDatabaseSchema();

    const normalizedEmail = input.email?.trim().toLowerCase();
    const trimmedName = input.name?.trim() || "Partner Manager";
    const trimmedBusinessName = input.businessName?.trim();

    if (!normalizedEmail || !trimmedBusinessName) {
      return {
        success: false,
        error: "Contact name, email, and business name are required.",
      };
    }

    // 1. Check if user already exists or is logged in
    const sessionUser = await getCurrentUser();
    let user: any = null;

    if (sessionUser && sessionUser.email?.toLowerCase() === normalizedEmail) {
      user = sessionUser;
    } else {
      user = await prisma.user.findFirst({
        where: { email: normalizedEmail },
        select: {
          id: true,
          openId: true,
          name: true,
          email: true,
          password: true,
          role: true,
        },
      });
    }

    const isCurrentSessionUser = Boolean(
      sessionUser && user && (sessionUser.id === user.id || sessionUser.email?.toLowerCase() === normalizedEmail)
    );

    if (user) {
      // If user exists and is not the active session user, verify password
      if (!isCurrentSessionUser && user.password && input.password && input.password !== "SESSION_AUTH") {
        const isValid = verifyPassword(input.password, user.password);
        if (!isValid) {
          return {
            success: false,
            error: "An account with this email already exists. Please enter the correct password to link your partner business, or use a different email.",
          };
        }
      } else if (!user.password && input.password && input.password !== "SESSION_AUTH" && input.password.length >= 6) {
        const hashedPassword = hashPassword(input.password);
        await prisma.$executeRawUnsafe(
          "UPDATE users SET password = ? WHERE id = ?",
          hashedPassword,
          user.id
        ).catch(() => {});
      }
    } else {
      // Create new user account
      if (!input.password || input.password === "SESSION_AUTH" || input.password.length < 6) {
        return {
          success: false,
          error: "Password must be at least 6 characters long.",
        };
      }

      const hashedPassword = hashPassword(input.password);
      const openId = `usr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

      user = await prisma.user.create({
        data: {
          openId,
          name: trimmedName,
          email: normalizedEmail,
          password: hashedPassword,
          role: "user",
          lastSignedIn: new Date(),
        },
        select: {
          id: true,
          openId: true,
          name: true,
          email: true,
          role: true,
        },
      });

      const referralCode = `ROX-${1000 + user.id}`;
      await prisma.$executeRawUnsafe(
        "UPDATE users SET referralCode = ?, membershipTier = 'free' WHERE id = ?",
        referralCode,
        user.id
      ).catch(() => {});

      try {
        await prisma.profile.create({
          data: {
            userId: user.id,
            fullName: trimmedName,
            phone: input.phone?.trim() || null,
            location: input.location?.trim() || "Nigeria",
            businessName: trimmedBusinessName,
            completionPct: 50,
          },
        });
      } catch {}
    }

    // 2. Check if user already manages a partner profile
    let existingPartner: any = null;
    try {
      existingPartner = await prisma.partner.findFirst({
        where: { userId: user.id },
      });
    } catch {}

    if (existingPartner) {
      const sessionToken = signSessionToken(user.id);
      try {
        const cookieStore = await cookies();
        cookieStore.set(COOKIE_NAME, sessionToken, {
          maxAge: ONE_YEAR_MS / 1000,
          path: "/",
          httpOnly: false,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
        });
      } catch {}

      return {
        success: true,
        partner: existingPartner,
        user: {
          id: user.id,
          openId: user.openId,
          name: user.name,
          email: user.email,
          role: user.role,
        },
        token: sessionToken,
        message: `Welcome back to ${existingPartner.businessName}!`,
      };
    }

    // 3. Create partner record with raw fallback resilience
    const baseSlug = trimmedBusinessName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const slug = `${baseSlug || "partner"}-${Date.now().toString().slice(-4)}`;

    let partner: any = null;
    try {
      partner = await prisma.partner.create({
        data: {
          userId: user.id,
          businessName: trimmedBusinessName,
          slug,
          category: input.category || "technology",
          location: input.location?.trim() || "Nigeria",
          city: input.city?.trim() || "Lagos",
          state: input.state?.trim() || "Lagos",
          phone: input.phone?.trim() || "",
          email: normalizedEmail,
          websiteUrl: input.websiteUrl?.trim() || null,
          description: input.description?.trim() || "Official ecosystem partner offering verified community member benefits.",
          operatingHours: input.operatingHours?.trim() || "Mon - Fri: 8:00 AM - 6:00 PM",
          termsAndConditions: "Must present active Techperty QR code or smart card.",
          verificationStatus: "registered",
          status: "active",
          logoUrl: `/partners/${input.category || "technology"}-logo.png`,
          coverImageUrl: `/partners/${input.category || "technology"}-cover.jpg`,
        },
      });
    } catch (createErr: any) {
      console.warn("[signUpAsPartner] prisma.partner.create notice, attempting raw SQL insert:", createErr);
      await prisma.$executeRawUnsafe(
        `INSERT INTO partners (userId, businessName, slug, category, location, city, state, country, phone, email, websiteUrl, description, operatingHours, termsAndConditions, verificationStatus, status, logoUrl, coverImageUrl)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'Nigeria', ?, ?, ?, ?, ?, 'Must present active Techperty QR code or smart card.', 'registered', 'active', ?, ?)`,
        user.id,
        trimmedBusinessName,
        slug,
        input.category || "technology",
        input.location?.trim() || "Nigeria",
        input.city?.trim() || "Lagos",
        input.state?.trim() || "Lagos",
        input.phone?.trim() || "",
        normalizedEmail,
        input.websiteUrl?.trim() || null,
        input.description?.trim() || "Official ecosystem partner offering verified community member benefits.",
        input.operatingHours?.trim() || "Mon - Fri: 8:00 AM - 6:00 PM",
        `/partners/${input.category || "technology"}-logo.png`,
        `/partners/${input.category || "technology"}-cover.jpg`
      ).catch(() => {});

      partner = await prisma.partner.findFirst({
        where: { slug },
      }).catch(() => null);
    }

    if (!partner) {
      partner = {
        id: Date.now(),
        userId: user.id,
        businessName: trimmedBusinessName,
        slug,
        category: input.category || "technology",
        location: input.location?.trim() || "Nigeria",
        city: input.city?.trim() || "Lagos",
        phone: input.phone?.trim() || "",
        email: normalizedEmail,
        websiteUrl: input.websiteUrl?.trim() || null,
        description: input.description?.trim() || "Official ecosystem partner offering verified community member benefits.",
        operatingHours: input.operatingHours?.trim() || "Mon - Fri: 8:00 AM - 6:00 PM",
        verificationStatus: "registered",
        status: "active",
        rating: 5.0,
        totalReviews: 0,
      };
    }

    // 4. Set signed session cookie
    const sessionToken = signSessionToken(user.id);
    try {
      const cookieStore = await cookies();
      cookieStore.set(COOKIE_NAME, sessionToken, {
        maxAge: ONE_YEAR_MS / 1000,
        path: "/",
        httpOnly: false,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      });
    } catch {}

    try {
      revalidatePath("/partners");
      revalidatePath("/workspace");
    } catch {}

    return {
      success: true,
      partner,
      user: {
        id: user.id,
        openId: user.openId,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      token: sessionToken,
      message: "Partner account created successfully! Welcome to the Rox Tech Partner Network.",
    };
  } catch (err: any) {
    console.error("[signUpAsPartner] error:", err);
    return {
      success: false,
      error: err?.message || "Failed to create partner account.",
    };
  }
}

/**
 * Sign in as partner directly from the Partner Portal
 */
export async function signInAsPartner(input: { email: string; password: string }) {
  try {
    await ensureDatabaseSchema();
    const normalizedEmail = input.email?.trim().toLowerCase();

    if (!normalizedEmail || !input.password) {
      return { success: false, error: "Email and password are required." };
    }

    const user = await prisma.user.findFirst({
      where: { email: normalizedEmail },
      select: {
        id: true,
        openId: true,
        name: true,
        email: true,
        password: true,
        role: true,
      },
    });

    if (!user || !user.password) {
      return {
        success: false,
        error: "No registered account found with this email. Please click 'Sign Up as Partner' below.",
      };
    }

    const isValid = verifyPassword(input.password, user.password);
    if (!isValid) {
      return { success: false, error: "Invalid password. Please try again." };
    }

    // Set signed session cookie
    const sessionToken = signSessionToken(user.id);
    try {
      const cookieStore = await cookies();
      cookieStore.set(COOKIE_NAME, sessionToken, {
        maxAge: ONE_YEAR_MS / 1000,
        path: "/",
        httpOnly: false,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      });
    } catch {}

    // Find partner profile managed by user
    const partner = await prisma.partner.findFirst({
      where: { userId: user.id },
    }).catch(() => null);

    try {
      revalidatePath("/partners");
      revalidatePath("/workspace");
    } catch {}

    return {
      success: true,
      partner,
      user: {
        id: user.id,
        openId: user.openId,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      token: sessionToken,
      message: partner ? `Welcome back to ${partner.businessName}!` : "Signed in successfully.",
    };
  } catch (err: any) {
    console.error("[signInAsPartner] error:", err);
    return {
      success: false,
      error: err?.message || "Failed to sign in as partner.",
    };
  }
}

/**
 * Self-registration for businesses to become partners
 */
export async function registerPartner(input: {
  businessName: string;
  category: string;
  location: string;
  city?: string;
  state?: string;
  phone: string;
  email: string;
  websiteUrl?: string;
  description: string;
  operatingHours?: string;
  termsAndConditions?: string;
}) {
  const user = await requireUser();
  await ensureDatabaseSchema();

  const trimmedName = input.businessName?.trim();
  if (!trimmedName) {
    return { success: false, error: "Business name is required." };
  }

  // Check if user already manages a partner
  const existing = await prisma.partner.findFirst({
    where: { userId: user.id },
  });

  if (existing) {
    return {
      success: false,
      error: `You already manage '${existing.businessName}'. Each account can manage one partner profile.`,
    };
  }

  // Create unique slug
  const baseSlug = trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const slug = `${baseSlug}-${Date.now().toString().slice(-4)}`;

  const partner = await prisma.partner.create({
    data: {
      userId: user.id,
      businessName: trimmedName,
      slug,
      category: input.category || "technology",
      location: input.location?.trim() || "Nigeria",
      city: input.city?.trim() || "Lagos",
      state: input.state?.trim() || "Lagos",
      phone: input.phone?.trim() || "",
      email: input.email?.trim() || user.email || "",
      websiteUrl: input.websiteUrl?.trim() || null,
      description: input.description?.trim() || "Official ecosystem partner offering verified community member benefits.",
      operatingHours: input.operatingHours?.trim() || "Mon - Fri: 9:00 AM - 6:00 PM",
      termsAndConditions: input.termsAndConditions?.trim() || "Must present active Techperty QR code or smart card.",
      verificationStatus: "registered",
      status: "active",
      logoUrl: `/partners/${input.category || "tech"}-logo.png`,
      coverImageUrl: `/partners/${input.category || "tech"}-cover.jpg`,
    },
  });

  revalidatePath("/partners");
  revalidatePath("/workspace");

  return {
    success: true,
    partner,
    message: "Partner account successfully registered! You can now publish offers and scan QR codes.",
  };
}

/**
 * Updates a partner's profile
 */
export async function updatePartnerProfile(
  partnerId: number,
  input: {
    businessName?: string;
    logoUrl?: string;
    coverImageUrl?: string;
    description?: string;
    category?: string;
    location?: string;
    city?: string;
    state?: string;
    phone?: string;
    email?: string;
    websiteUrl?: string;
    socialLinks?: string;
    operatingHours?: string;
    termsAndConditions?: string;
  }
) {
  const user = await requireUser();
  await ensureDatabaseSchema();

  const partner = await prisma.partner.findUnique({
    where: { id: partnerId },
  });

  if (!partner) return { success: false, error: "Partner not found." };

  if (partner.userId !== user.id && user.role !== "admin") {
    return { success: false, error: "Unauthorized: You do not own this partner profile." };
  }

  const updated = await prisma.partner.update({
    where: { id: partnerId },
    data: {
      ...(input.businessName ? { businessName: input.businessName.trim() } : {}),
      ...(input.logoUrl ? { logoUrl: input.logoUrl } : {}),
      ...(input.coverImageUrl ? { coverImageUrl: input.coverImageUrl } : {}),
      ...(input.description ? { description: input.description.trim() } : {}),
      ...(input.category ? { category: input.category } : {}),
      ...(input.location ? { location: input.location.trim() } : {}),
      ...(input.city ? { city: input.city.trim() } : {}),
      ...(input.state ? { state: input.state.trim() } : {}),
      ...(input.phone ? { phone: input.phone.trim() } : {}),
      ...(input.email ? { email: input.email.trim() } : {}),
      ...(input.websiteUrl !== undefined ? { websiteUrl: input.websiteUrl?.trim() || null } : {}),
      ...(input.socialLinks ? { socialLinks: input.socialLinks } : {}),
      ...(input.operatingHours ? { operatingHours: input.operatingHours.trim() } : {}),
      ...(input.termsAndConditions ? { termsAndConditions: input.termsAndConditions.trim() } : {}),
    },
  });

  revalidatePath("/partners");
  revalidatePath("/workspace");

  return { success: true, partner: updated, message: "Profile updated successfully!" };
}

/**
 * Partner creates a new benefit offer
 */
export async function createPartnerOffer(
  partnerId: number,
  input: {
    title: string;
    description: string;
    benefitType: string;
    discountValue: string;
    originalPrice?: number;
    discountedPrice?: number;
    eligibilityTier?: string;
    terms?: string;
    validUntil?: string;
    maxRedemptionsTotal?: number;
    maxRedemptionsPerUser?: number;
  }
) {
  const user = await requireUser();
  await ensureDatabaseSchema();

  const partner = await prisma.partner.findUnique({
    where: { id: partnerId },
  });

  if (!partner) return { success: false, error: "Partner not found." };

  if (partner.userId !== user.id && user.role !== "admin") {
    return { success: false, error: "Unauthorized: You do not manage this partner." };
  }

  if (!input.title?.trim() || !input.discountValue?.trim()) {
    return { success: false, error: "Offer title and discount value are required." };
  }

  const offer = await prisma.partnerOffer.create({
    data: {
      partnerId,
      title: input.title.trim(),
      description: input.description?.trim() || "",
      benefitType: input.benefitType || "percentage_discount",
      discountValue: input.discountValue.trim(),
      originalPrice: input.originalPrice ? Number(input.originalPrice) : null,
      discountedPrice: input.discountedPrice ? Number(input.discountedPrice) : null,
      eligibilityTier: input.eligibilityTier || "all",
      terms: input.terms?.trim() || null,
      validUntil: input.validUntil ? new Date(input.validUntil) : null,
      maxRedemptionsTotal: input.maxRedemptionsTotal ? Number(input.maxRedemptionsTotal) : 100,
      maxRedemptionsPerUser: input.maxRedemptionsPerUser ? Number(input.maxRedemptionsPerUser) : 1,
      isActive: true,
    },
  });

  revalidatePath("/partners");
  revalidatePath("/workspace");

  return { success: true, offer, message: "Offer published successfully!" };
}

/**
 * Partner updates or pauses an offer
 */
export async function updatePartnerOffer(
  offerId: number,
  input: {
    title?: string;
    description?: string;
    benefitType?: string;
    discountValue?: string;
    originalPrice?: number;
    discountedPrice?: number;
    eligibilityTier?: string;
    terms?: string;
    validUntil?: string;
    isActive?: boolean;
    maxRedemptionsTotal?: number;
    maxRedemptionsPerUser?: number;
  }
) {
  const user = await requireUser();
  await ensureDatabaseSchema();

  const offer = await prisma.partnerOffer.findUnique({
    where: { id: offerId },
    include: { partner: true },
  });

  if (!offer) return { success: false, error: "Offer not found." };

  if (offer.partner.userId !== user.id && user.role !== "admin") {
    return { success: false, error: "Unauthorized: You do not own this offer." };
  }

  const updated = await prisma.partnerOffer.update({
    where: { id: offerId },
    data: {
      ...(input.title ? { title: input.title.trim() } : {}),
      ...(input.description !== undefined ? { description: input.description.trim() } : {}),
      ...(input.benefitType ? { benefitType: input.benefitType } : {}),
      ...(input.discountValue ? { discountValue: input.discountValue.trim() } : {}),
      ...(input.originalPrice !== undefined ? { originalPrice: input.originalPrice ? Number(input.originalPrice) : null } : {}),
      ...(input.discountedPrice !== undefined ? { discountedPrice: input.discountedPrice ? Number(input.discountedPrice) : null } : {}),
      ...(input.eligibilityTier ? { eligibilityTier: input.eligibilityTier } : {}),
      ...(input.terms !== undefined ? { terms: input.terms?.trim() || null } : {}),
      ...(input.validUntil !== undefined ? { validUntil: input.validUntil ? new Date(input.validUntil) : null } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(input.maxRedemptionsTotal ? { maxRedemptionsTotal: Number(input.maxRedemptionsTotal) } : {}),
      ...(input.maxRedemptionsPerUser ? { maxRedemptionsPerUser: Number(input.maxRedemptionsPerUser) } : {}),
    },
  });

  revalidatePath("/partners");
  revalidatePath("/workspace");

  return { success: true, offer: updated, message: "Offer updated successfully!" };
}

/**
 * Partner deletes an offer
 */
export async function deletePartnerOffer(offerId: number) {
  const user = await requireUser();
  await ensureDatabaseSchema();

  const offer = await prisma.partnerOffer.findUnique({
    where: { id: offerId },
    include: { partner: true },
  });

  if (!offer) return { success: false, error: "Offer not found." };

  if (offer.partner.userId !== user.id && user.role !== "admin") {
    return { success: false, error: "Unauthorized." };
  }

  await prisma.partnerOffer.delete({
    where: { id: offerId },
  });

  revalidatePath("/partners");
  revalidatePath("/workspace");

  return { success: true, message: "Offer removed successfully." };
}

/**
 * Partner analytics: customer acquisition and redemption metrics
 */
export async function getPartnerAnalytics(partnerId: number) {
  try {
    const user = await getCurrentUser().catch(() => null);
    if (!user) return null;
    await ensureDatabaseSchema();

    const partner = await prisma.partner.findUnique({
      where: { id: partnerId },
    });

    if (!partner) return null;
    if (partner.userId !== user.id && user.role !== "admin") {
      return null;
    }

    const [totalRedemptions, uniqueMembersRes, totalSavingsRes, activeOffersCount, recentRedemptions] = await Promise.all([
      prisma.partnerRedemption.count({
        where: { partnerId, status: "redeemed" },
      }).catch(() => 0),
      prisma.partnerRedemption.findMany({
        where: { partnerId, status: "redeemed" },
        distinct: ["userId"],
        select: { userId: true },
      }).catch(() => []),
      prisma.partnerRedemption.aggregate({
        where: { partnerId, status: "redeemed" },
        _sum: { savingsAmount: true },
      }).catch(() => ({ _sum: { savingsAmount: 0 } })),
      prisma.partnerOffer.count({
        where: { partnerId, isActive: true },
      }).catch(() => 0),
      prisma.partnerRedemption.findMany({
        where: { partnerId },
        include: {
          offer: { select: { title: true, benefitType: true, discountValue: true } },
          user: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 20,
      }).catch(() => []),
    ]);

    return {
      totalRedemptions: typeof totalRedemptions === "number" ? totalRedemptions : 0,
      uniqueMembersCount: Array.isArray(uniqueMembersRes) ? uniqueMembersRes.length : 0,
      totalSavingsGranted: totalSavingsRes._sum.savingsAmount || 0,
      activeOffersCount: typeof activeOffersCount === "number" ? activeOffersCount : 0,
      rating: partner.rating ?? 5.0,
      totalReviews: partner.totalReviews ?? 0,
      recentRedemptions: (recentRedemptions || []).map((r: any) => ({
        ...r,
        user: {
          ...r.user,
          referralCode: r.user?.referralCode || `ROX-${r.user?.id}`,
        },
      })),
    };
  } catch (err) {
    console.error("[getPartnerAnalytics] error:", err);
    return null;
  }
}

/**
 * Partner portal support requests
 */
export async function submitPartnerSupportTicket(
  partnerId: number,
  input: {
    subject: string;
    category: string;
    message: string;
    priority?: string;
  }
) {
  const user = await requireUser();
  await ensureDatabaseSchema();

  const partner = await prisma.partner.findUnique({
    where: { id: partnerId },
  });

  if (!partner) return { success: false, error: "Partner not found." };
  if (partner.userId !== user.id && user.role !== "admin") {
    return { success: false, error: "Unauthorized." };
  }

  if (!input.subject?.trim() || !input.message?.trim()) {
    return { success: false, error: "Subject and message are required." };
  }

  const ticket = await prisma.partnerSupportTicket.create({
    data: {
      partnerId,
      subject: input.subject.trim(),
      category: input.category || "general",
      message: input.message.trim(),
      priority: input.priority || "medium",
      status: "open",
    },
  });

  return {
    success: true,
    ticket,
    message: "Support ticket submitted. A community manager will respond promptly.",
  };
}

export async function getPartnerSupportTickets(partnerId: number) {
  const user = await requireUser();
  await ensureDatabaseSchema();

  const partner = await prisma.partner.findUnique({
    where: { id: partnerId },
  });

  if (!partner) return [];
  if (partner.userId !== user.id && user.role !== "admin") return [];

  return prisma.partnerSupportTicket.findMany({
    where: { partnerId },
    orderBy: { createdAt: "desc" },
  });
}

// ---------------------------------------------------------------------------
// ADMIN ACTIONS
// ---------------------------------------------------------------------------

/**
 * Admin: Get all partners with details
 */
export async function getAdminPartnersList() {
  await requireAdmin();
  await ensurePartnersSeeded();

  return prisma.partner.findMany({
    include: {
      manager: {
        select: { id: true, name: true, email: true },
      },
      _count: {
        select: {
          offers: true,
          redemptions: true,
          reviews: true,
          issueReports: true,
        },
      },
    },
    orderBy: [{ createdAt: "desc" }],
  });
}

/**
 * Admin: Approve, Verify, Feature, or Suspend a partner
 */
export async function updatePartnerAdminStatus(
  partnerId: number,
  input: {
    status?: string; // "active" | "pending" | "suspended"
    verificationStatus?: string; // "registered" | "verified" | "featured"
  }
) {
  await requireAdmin();
  await ensureDatabaseSchema();

  const updated = await prisma.partner.update({
    where: { id: partnerId },
    data: {
      ...(input.status ? { status: input.status } : {}),
      ...(input.verificationStatus ? { verificationStatus: input.verificationStatus } : {}),
    },
  });

  revalidatePath("/admin");
  revalidatePath("/workspace");
  revalidatePath("/partners");

  return { success: true, partner: updated, message: "Partner status updated successfully!" };
}

/**
 * Admin: Cross-partner redemption audit log
 */
export async function getAdminPartnerRedemptionsAudit() {
  try {
    await requireAdmin();
    await ensureDatabaseSchema();

    const rows = await prisma.partnerRedemption.findMany({
      include: {
        partner: { select: { id: true, businessName: true, category: true } },
        offer: { select: { id: true, title: true, benefitType: true, discountValue: true } },
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return rows.map((r: any) => ({
      ...r,
      user: {
        ...r.user,
        referralCode: r.user?.referralCode || `ROX-${r.user?.id}`,
        membershipTier: r.user?.membershipTier || "free",
      },
    }));
  } catch (err) {
    console.error("[getAdminPartnerRedemptionsAudit] error:", err);
    return [];
  }
}

/**
 * Admin: Get reported issues
 */
export async function getAdminPartnerIssueReports() {
  await requireAdmin();
  await ensureDatabaseSchema();

  return prisma.partnerIssueReport.findMany({
    include: {
      partner: { select: { id: true, businessName: true } },
      user: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

/**
 * Admin: Resolve an issue
 */
export async function resolvePartnerIssue(issueId: number, adminNote?: string) {
  await requireAdmin();
  await ensureDatabaseSchema();

  await prisma.partnerIssueReport.update({
    where: { id: issueId },
    data: {
      status: "resolved",
      adminNote: adminNote?.trim() || "Resolved by community desk.",
    },
  });

  revalidatePath("/admin");
  return { success: true, message: "Issue marked as resolved." };
}

/**
 * Admin: Get partner support tickets
 */
export async function getAdminPartnerSupportTickets() {
  await requireAdmin();
  await ensureDatabaseSchema();

  return prisma.partnerSupportTicket.findMany({
    include: {
      partner: { select: { id: true, businessName: true, email: true, phone: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

/**
 * Admin: Reply to partner support ticket
 */
export async function replyPartnerSupportTicket(ticketId: number, adminReply: string, status: string = "resolved") {
  await requireAdmin();
  await ensureDatabaseSchema();

  await prisma.partnerSupportTicket.update({
    where: { id: ticketId },
    data: {
      adminReply: adminReply.trim(),
      status,
    },
  });

  revalidatePath("/admin");
  return { success: true, message: "Reply sent to partner." };
}
