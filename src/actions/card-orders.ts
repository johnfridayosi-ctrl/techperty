"use server";

import fs from "fs/promises";
import path from "path";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export const CARD_PRICE_NAIRA = 2080;
export const CARD_PRICE_KOBO = 2080 * 100; // 208,000 kobo

export type CardDeliveryStatus = "processing" | "in_transit" | "delivered";
export type CardPaymentStatus = "paid" | "pending" | "failed";

export interface MembershipCardOrder {
  id: string;
  userId?: number | null;
  userEmail?: string;
  userName?: string;
  recipientName: string;
  recipientPhone: string;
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
  courierPartner?: string; // e.g. "GIG Logistics", "DHL Express", "Speedaf", etc.
  estimatedDelivery?: string;
  notes?: string;
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
}

const DATA_DIR = path.join(process.cwd(), "data");
const CARD_ORDERS_FILE = path.join(DATA_DIR, "card-orders.json");

const SEED_CARD_ORDERS: MembershipCardOrder[] = [
  {
    id: "card_ord_seed_01",
    userId: 1,
    userEmail: "founder@techperty.org",
    userName: "Chukwudi Okafor",
    recipientName: "Chukwudi Okafor",
    recipientPhone: "+234 803 456 7890",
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
    deliveryAddress: "Suite 4B, Silverbird Galleria, Central Business District",
    city: "Abuja",
    state: "FCT - Abuja",
    landmark: "Near Federal Ministry of Finance",
    memberTier: "standard",
    amount: CARD_PRICE_NAIRA,
    reference: "card_ref_seed_102",
    paymentStatus: "paid",
    deliveryStatus: "delivered",
    courierPartner: "DHL Express",
    trackingNumber: "DHL-ABJ-441209",
    estimatedDelivery: "Delivered",
    notes: "Leave with front desk security.",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 96).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
];

async function ensureCardOrdersFile(): Promise<MembershipCardOrder[]> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    try {
      const content = await fs.readFile(CARD_ORDERS_FILE, "utf-8");
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    } catch {
      await fs.writeFile(CARD_ORDERS_FILE, JSON.stringify(SEED_CARD_ORDERS, null, 2), "utf-8");
      return SEED_CARD_ORDERS;
    }
  } catch (err) {
    console.warn("[CardOrders] File error, using seed orders:", err);
  }
  return SEED_CARD_ORDERS;
}

async function saveCardOrders(orders: MembershipCardOrder[]): Promise<void> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(CARD_ORDERS_FILE, JSON.stringify(orders, null, 2), "utf-8");
  } catch (err) {
    console.error("[CardOrders] Failed to persist card orders:", err);
  }
}

/**
 * Get card orders for the current member
 */
export async function getMemberCardOrders(): Promise<{
  orders: MembershipCardOrder[];
  latestOrder: MembershipCardOrder | null;
  hasOrdered: boolean;
}> {
  const user = await getCurrentUser();
  const all = await ensureCardOrdersFile();

  if (!user) {
    // Demo mode: return seed orders for preview
    const sample = all.slice(0, 1);
    return {
      orders: sample,
      latestOrder: sample[0] || null,
      hasOrdered: sample.length > 0,
    };
  }

  const memberOrders = all.filter(
    (o) => o.userId === user.id || (user.email && o.userEmail?.toLowerCase() === user.email.toLowerCase())
  );

  const sorted = [...memberOrders].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return {
    orders: sorted,
    latestOrder: sorted[0] || null,
    hasOrdered: sorted.length > 0,
  };
}

/**
 * Get all card orders for admin management
 */
export async function getAllCardOrdersAdmin(): Promise<{
  orders: MembershipCardOrder[];
  stats: {
    totalOrders: number;
    totalRevenue: number;
    processingCount: number;
    inTransitCount: number;
    deliveredCount: number;
  };
}> {
  const all = await ensureCardOrdersFile();
  const sorted = [...all].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const stats = {
    totalOrders: sorted.length,
    totalRevenue: sorted.filter((o) => o.paymentStatus === "paid").reduce((acc, o) => acc + o.amount, 0),
    processingCount: sorted.filter((o) => o.deliveryStatus === "processing").length,
    inTransitCount: sorted.filter((o) => o.deliveryStatus === "in_transit").length,
    deliveredCount: sorted.filter((o) => o.deliveryStatus === "delivered").length,
  };

  return {
    orders: sorted,
    stats,
  };
}

/**
 * Initialize or create a physical card order for ₦2,080
 */
export async function initializeCardOrder(input: {
  recipientName: string;
  recipientPhone: string;
  deliveryAddress: string;
  city: string;
  state: string;
  landmark?: string;
  notes?: string;
  callbackUrl: string;
}): Promise<{
  success: boolean;
  authorization_url?: string;
  reference?: string;
  orderId?: string;
  mock?: boolean;
  error?: string;
}> {
  try {
    if (!input.recipientName?.trim()) {
      return { success: false, error: "Please enter the recipient full name." };
    }
    if (!input.recipientPhone?.trim()) {
      return { success: false, error: "Please provide a contact phone number for the courier." };
    }
    if (!input.deliveryAddress?.trim()) {
      return { success: false, error: "Please enter a valid physical delivery address." };
    }
    if (!input.city?.trim() || !input.state?.trim()) {
      return { success: false, error: "Please provide both City and State." };
    }

    const user = await getCurrentUser();
    const reference = `card_ord_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const secretKey = process.env.PAYSTACK_SECRET_KEY?.trim();
    const customerEmail = user?.email || "member@techperty.org";
    const memberTier = user?.membershipTier || "standard";

    // Create the order model
    const newOrder: MembershipCardOrder = {
      id: `card_ord_${Date.now()}`,
      userId: user?.id ?? null,
      userEmail: customerEmail,
      userName: user?.name || input.recipientName.trim(),
      recipientName: input.recipientName.trim(),
      recipientPhone: input.recipientPhone.trim(),
      deliveryAddress: input.deliveryAddress.trim(),
      city: input.city.trim(),
      state: input.state.trim(),
      landmark: input.landmark?.trim() || undefined,
      memberTier,
      amount: CARD_PRICE_NAIRA, // strictly 2080
      reference,
      paymentStatus: secretKey ? "pending" : "paid",
      deliveryStatus: "processing",
      courierPartner: "GIG Logistics / Partner Courier",
      estimatedDelivery: "3 - 5 business days",
      notes: input.notes?.trim() || undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Dev/Mock mode when no secret key is present
    if (!secretKey) {
      const all = await ensureCardOrdersFile();
      await saveCardOrders([newOrder, ...all]);

      // If logged in, create an in-app notification
      if (user?.id) {
        try {
          await prisma.notification.create({
            data: {
              userId: user.id,
              title: "📦 Physical Membership Card Ordered!",
              body: `Your official Techperty membership card order (${newOrder.id}) has been received! Our courier team will dispatch it to ${newOrder.deliveryAddress}, ${newOrder.city}, ${newOrder.state}.`,
            },
          });
        } catch (e) {
          console.warn("[CardOrders] Notification create error:", e);
        }
      }

      revalidatePath("/workspace");

      return {
        success: true,
        authorization_url: `${input.callbackUrl}?card_order=success&ref=${reference}&order_id=${newOrder.id}`,
        reference,
        orderId: newOrder.id,
        mock: true,
      };
    }

    // Live Paystack Payment Flow (₦2,080 = 208,000 kobo)
    const response = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: customerEmail,
        amount: CARD_PRICE_KOBO,
        currency: "NGN",
        reference,
        callback_url: input.callbackUrl,
        metadata: {
          type: "membership_card_order",
          orderId: newOrder.id,
          userId: user?.id ?? null,
          recipientName: newOrder.recipientName,
          recipientPhone: newOrder.recipientPhone,
          deliveryAddress: newOrder.deliveryAddress,
          city: newOrder.city,
          state: newOrder.state,
          landmark: newOrder.landmark,
          memberTier: newOrder.memberTier,
          amountNaira: CARD_PRICE_NAIRA,
        },
      }),
    });

    const data = await response.json();
    if (!response.ok || !data.status) {
      return {
        success: false,
        error: data.message || "Failed to initialize payment with Paystack.",
      };
    }

    // Save initial order as pending payment
    const all = await ensureCardOrdersFile();
    await saveCardOrders([newOrder, ...all]);

    return {
      success: true,
      authorization_url: data.data.authorization_url,
      reference,
      orderId: newOrder.id,
    };
  } catch (err: any) {
    console.error("[CardOrders] Error creating order:", err);
    return {
      success: false,
      error: err.message || "An unexpected error occurred while placing your card order.",
    };
  }
}

/**
 * Verify payment callback for card order
 */
export async function verifyCardOrderPayment(reference: string): Promise<{
  success: boolean;
  order?: MembershipCardOrder;
  message?: string;
}> {
  try {
    const all = await ensureCardOrdersFile();
    const orderIndex = all.findIndex((o) => o.reference === reference);

    if (orderIndex === -1) {
      return { success: false, message: "Order not found." };
    }

    const order = all[orderIndex];

    if (order.paymentStatus === "paid") {
      return { success: true, order, message: "Order is already confirmed." };
    }

    const secretKey = process.env.PAYSTACK_SECRET_KEY?.trim();
    if (secretKey) {
      const verifyRes = await fetch(`https://api.paystack.co/transaction/verify/${reference}`, {
        headers: {
          Authorization: `Bearer ${secretKey}`,
        },
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok || !verifyData.status || verifyData.data.status !== "success") {
        return { success: false, message: "Payment verification failed on Paystack." };
      }
    }

    order.paymentStatus = "paid";
    order.deliveryStatus = "processing";
    order.updatedAt = new Date().toISOString();
    all[orderIndex] = order;
    await saveCardOrders(all);

    // Create notification if user exists
    if (order.userId) {
      try {
        await prisma.notification.create({
          data: {
            userId: order.userId,
            title: "🎉 Payment Confirmed: Physical Card In Production",
            body: `Your payment of ₦${CARD_PRICE_NAIRA.toLocaleString()} for the Official Techperty Membership Card was confirmed. It is currently being engraved and prepared for dispatch.`,
          },
        });
      } catch (e) {
        console.warn("[CardOrders] Notification error:", e);
      }
    }

    revalidatePath("/workspace");
    return { success: true, order };
  } catch (err: any) {
    return { success: false, message: err.message || "Verification error" };
  }
}

/**
 * Admin action to update dispatch / delivery status & tracking info
 */
export async function updateCardOrderStatusAdmin(input: {
  orderId: string;
  deliveryStatus: CardDeliveryStatus;
  courierPartner?: string;
  trackingNumber?: string;
  adminNotes?: string;
}): Promise<{
  success: boolean;
  order?: MembershipCardOrder;
  error?: string;
}> {
  try {
    const all = await ensureCardOrdersFile();
    const index = all.findIndex((o) => o.id === input.orderId);

    if (index === -1) {
      return { success: false, error: "Order not found." };
    }

    const order = all[index];
    order.deliveryStatus = input.deliveryStatus;
    if (input.courierPartner !== undefined) order.courierPartner = input.courierPartner;
    if (input.trackingNumber !== undefined) order.trackingNumber = input.trackingNumber;
    if (input.adminNotes !== undefined) order.adminNotes = input.adminNotes;
    order.updatedAt = new Date().toISOString();

    all[index] = order;
    await saveCardOrders(all);

    // Notify member if user ID is known
    if (order.userId) {
      try {
        let statusMsg = "";
        if (input.deliveryStatus === "in_transit") {
          statusMsg = `🚚 Your Physical Membership Card has been dispatched via ${order.courierPartner || "Courier"}! Tracking Code: ${order.trackingNumber || "Assigned on arrival"}. Delivering to ${order.deliveryAddress}, ${order.city}.`;
        } else if (input.deliveryStatus === "delivered") {
          statusMsg = `✅ Your Official Techperty Membership Card has been marked as DELIVERED to ${order.deliveryAddress}. Welcome to physical cardholder privileges!`;
        } else {
          statusMsg = `📦 Your Membership Card order is currently in processing.`;
        }

        await prisma.notification.create({
          data: {
            userId: order.userId,
            title: `Membership Card: ${input.deliveryStatus.toUpperCase().replace("_", " ")}`,
            body: statusMsg,
          },
        });
      } catch (e) {
        console.warn("[CardOrders] Notification update failed:", e);
      }
    }

    revalidatePath("/workspace");
    revalidatePath("/admin");

    return { success: true, order };
  } catch (err: any) {
    return { success: false, error: err.message || "Failed to update order status." };
  }
}

/**
 * Admin action to delete or archive a test order
 */
export async function deleteCardOrderAdmin(orderId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const all = await ensureCardOrdersFile();
    const filtered = all.filter((o) => o.id !== orderId);
    await saveCardOrders(filtered);
    revalidatePath("/workspace");
    revalidatePath("/admin");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}
