export interface PartnerFilterOptions {
  category?: string;
  location?: string;
  search?: string;
  onlyFavorites?: boolean;
  verificationStatus?: string;
}

export const PARTNER_CATEGORIES = [
  { id: "gyms", label: "Gyms", iconName: "Dumbbell", description: "Fitness, wellness, CrossFit & training centers" },
  { id: "hospitals", label: "Hospitals", iconName: "Activity", description: "Clinics, medical centers & diagnostic labs" },
  { id: "restaurants", label: "Restaurants", iconName: "Utensils", description: "Fine dining, executive lounges & cafes" },
  { id: "hotels", label: "Hotels", iconName: "Hotel", description: "Boutique hotels, luxury suites & resorts" },
  { id: "supermarkets", label: "Supermarkets", iconName: "ShoppingCart", description: "Grocery chains, mega-stores & organics" },
  { id: "transport", label: "Transport", iconName: "Car", description: "Rideshare, airport shuttles & fleet commute" },
  { id: "logistics", label: "Logistics", iconName: "Truck", description: "Freight forwarding, dispatch & delivery rates" },
  { id: "telecommunications", label: "Telecommunications", iconName: "Wifi", description: "Enterprise fiber, data lines & mobile roaming" },
  { id: "insurance", label: "Insurance", iconName: "Shield", description: "Health insurance, business indemnity & life covers" },
  { id: "education", label: "Education", iconName: "GraduationCap", description: "Tech bootcamps, executive diplomas & masteries" },
  { id: "real_estate", label: "Real estate", iconName: "Building2", description: "Commercial leases, co-working & prime estates" },
  { id: "technology", label: "Technology", iconName: "Laptop", description: "Cloud servers, SaaS software & AI compute" },
  { id: "professional_services", label: "Professional services", iconName: "Briefcase", description: "Legal, accounting, audit & CAC registrations" },
  { id: "entertainment", label: "Entertainment", iconName: "Film", description: "IMAX cinemas, golf clubs, concert access & VR" },
  { id: "beauty_personal_care", label: "Beauty and personal care", iconName: "Sparkles", description: "Spas, grooming lounges, salon & wellness" },
  { id: "automotive_services", label: "Automotive services", iconName: "Wrench", description: "Auto diagnostics, maintenance, leasing & fleet" },
] as const;

export type PartnerCategoryId = typeof PARTNER_CATEGORIES[number]["id"];

export const BENEFIT_TYPES = [
  { id: "percentage_discount", label: "Percentage Discount", placeholder: "e.g. 20% Off" },
  { id: "fixed_discount", label: "Fixed Discount", placeholder: "e.g. ₦10,000 Off" },
  { id: "free_service", label: "Free Service", placeholder: "e.g. Free 1-Hour Consultation" },
  { id: "complimentary_upgrade", label: "Complimentary Upgrade", placeholder: "e.g. Free Room Upgrade" },
  { id: "member_package", label: "Member-Only Package", placeholder: "e.g. VIP Founder Wellness Pass" },
  { id: "limited_promotion", label: "Limited-Time Promotion", placeholder: "e.g. 50% Flash Discount" },
] as const;

export type BenefitTypeId = typeof BENEFIT_TYPES[number]["id"];
