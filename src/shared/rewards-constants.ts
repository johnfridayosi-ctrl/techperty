export const REWARD_CATEGORIES = [
  { id: "airtime", label: "Airtime", icon: "PhoneCall" },
  { id: "mobile_data", label: "Mobile Data", icon: "Wifi" },
  { id: "gadgets", label: "Gadgets", icon: "Laptop" },
  { id: "gym_subscriptions", label: "Gym Subscriptions", icon: "Dumbbell" },
  { id: "restaurant_vouchers", label: "Restaurant Vouchers", icon: "Utensils" },
  { id: "hotel_benefits", label: "Hotel Benefits", icon: "Hotel" },
  { id: "shopping_vouchers", label: "Shopping Vouchers", icon: "ShoppingBag" },
  { id: "courses", label: "Courses", icon: "BookOpen" },
  { id: "certifications", label: "Certifications", icon: "Award" },
  { id: "software_subscriptions", label: "Software Subscriptions", icon: "Cloud" },
  { id: "event_tickets", label: "Event Tickets", icon: "Ticket" },
  { id: "business_services", label: "Business Services", icon: "Briefcase" },
] as const;

export type RewardCategoryType = (typeof REWARD_CATEGORIES)[number]["id"];

export const REDEMPTION_STATUSES = [
  "pending",
  "approved",
  "processing",
  "ready_for_collection",
  "completed",
  "rejected",
  "refunded",
  "expired",
] as const;

export type RedemptionStatusType = (typeof REDEMPTION_STATUSES)[number];
