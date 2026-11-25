export const CARD_PRICE_NAIRA = 2080;
export const CARD_PRICE_KOBO = 2080 * 100; // 208,000 kobo

export type CardDeliveryStatus = "processing" | "in_transit" | "delivered";
export type CardPaymentStatus = "paid" | "pending" | "failed";
export type CardFulfillmentMethod = "office_pickup" | "delivery";

export interface MembershipCardOrder {
  id: string;
  userId?: number | null;
  userEmail?: string;
  userName?: string;
  recipientName: string;
  recipientPhone: string;
  fulfillmentMethod?: CardFulfillmentMethod;
  deliveryAddress: string;
  city: string;
  state: string;
  landmark?: string;
  memberTier: string;
  amount: number; // 2080
  reference: string;
  paymentStatus: CardPaymentStatus;
  deliveryStatus: CardDeliveryStatus;
  trackingNumber?: string;
  courierPartner?: string;
  estimatedDelivery?: string;
  notes?: string;
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export const SEED_CARD_ORDERS: MembershipCardOrder[] = [
  {
    id: "card_ord_seed_01",
    userId: 1,
    userEmail: "founder@techperty.org",
    userName: "Chukwudi Okafor",
    recipientName: "Chukwudi Okafor",
    recipientPhone: "+234 803 456 7890",
    fulfillmentMethod: "delivery",
    deliveryAddress: "Plot 14 Admiralty Way, Lekki Phase 1",
    city: "Lekki",
    state: "Lagos",
    landmark: "Beside Ebeano Supermarket",
    memberTier: "pro",
    amount: CARD_PRICE_NAIRA,
    reference: "card_ref_seed_101",
    paymentStatus: "paid",
    deliveryStatus: "in_transit",
    courierPartner: "GIG Logistics",
    trackingNumber: "GIG-LG-982341",
    estimatedDelivery: "2-3 business days",
    notes: "Please call when approaching the gate.",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 36).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
  },
  {
    id: "card_ord_seed_02",
    userId: 2,
    userEmail: "aminat.b@techperty.org",
    userName: "Aminat Bello",
    recipientName: "Aminat Bello",
    recipientPhone: "+234 812 998 1234",
    fulfillmentMethod: "office_pickup",
    deliveryAddress: "Techperty Innovation Desk, Victoria Island",
    city: "Lagos",
    state: "Lagos",
    landmark: "Near Silverbird Galleria",
    memberTier: "standard",
    amount: CARD_PRICE_NAIRA,
    reference: "card_ref_seed_102",
    paymentStatus: "paid",
    deliveryStatus: "delivered",
    courierPartner: "Office Collection Hub",
    trackingNumber: "PICKUP-VI-0042",
    estimatedDelivery: "Ready for Office Pick-Up",
    notes: "Leave with front desk security for pick-up.",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 96).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
];
