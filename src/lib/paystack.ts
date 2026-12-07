import { prisma } from "./prisma";
import { sendEmail } from "./email";
import { processReferralCommission } from "@/actions/rewards";

export interface PaystackAuthorizationData {
  authorization_code: string;
  bin?: string;
  last4: string;
  exp_month: string;
  exp_year: string;
  channel?: string;
  card_type?: string;
  bank?: string;
  country_code?: string;
  brand?: string;
  reusable?: boolean;
  signature?: string;
  account_name?: string | null;
}

/**
 * Saves a card authorization token returned by Paystack for recurring billing
 */
export async function saveCardAuthorization(
  userId: number,
  authData: PaystackAuthorizationData
) {
  if (!authData || !authData.authorization_code) return null;

  // Check if card with this signature or authorization code already exists for user
  const existing = await prisma.savedCard.findFirst({
    where: {
      userId,
      OR: [
        { authorizationCode: authData.authorization_code },
        ...(authData.signature ? [{ signature: authData.signature }] : []),
      ],
    },
  });

  if (existing) {
    // Update expiration or default
    return prisma.savedCard.update({
      where: { id: existing.id },
      data: {
        authorizationCode: authData.authorization_code,
        expMonth: authData.exp_month || existing.expMonth,
        expYear: authData.exp_year || existing.expYear,
        reusable: authData.reusable ?? true,
        updatedAt: new Date(),
      },
    });
  }

  // Set existing cards to isDefault: false if this is the first or new default
  await prisma.savedCard.updateMany({
    where: { userId },
    data: { isDefault: false },
  });

  return prisma.savedCard.create({
    data: {
      userId,
      authorizationCode: authData.authorization_code,
      bin: authData.bin || null,
      last4: authData.last4,
      expMonth: authData.exp_month,
      expYear: authData.exp_year,
      cardType: authData.card_type || "card",
      bank: authData.bank || "Card",
      brand: authData.brand || authData.card_type || "card",
      signature: authData.signature || null,
      reusable: authData.reusable ?? true,
      isDefault: true,
    },
  });
}

/**
 * Unsaves / deletes a saved card and deactivates it on Paystack if live
 */
export async function unsaveCard(userId: number, cardId: number) {
  const card = await prisma.savedCard.findFirst({
    where: { id: cardId, userId },
  });

  if (!card) {
    throw new Error("Card not found or unauthorized.");
  }

  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (secretKey && card.authorizationCode) {
    try {
      await fetch("https://api.paystack.co/customer/deactivate_authorization", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${secretKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          authorization_code: card.authorizationCode,
        }),
      });
    } catch (err) {
      console.error("[Paystack] Failed to deactivate authorization on remote API:", err);
    }
  }

  await prisma.savedCard.delete({
    where: { id: card.id },
  });

  // If this was the default card, set another card as default if available
  const remaining = await prisma.savedCard.findFirst({
    where: { userId },
    orderBy: { id: "desc" },
  });
  if (remaining) {
    await prisma.savedCard.update({
      where: { id: remaining.id },
      data: { isDefault: true },
    });
  }

  return { success: true };
}

/**
 * Automatically activates plan, updates user tier/role, saves card, and issues invoice
 */
export async function handleSuccessfulPlanPayment(input: {
  userId: number;
  planId: number;
  billingPeriod: "monthly" | "annual" | "lifetime";
  reference: string;
  amount?: number;
  authorization?: PaystackAuthorizationData;
}) {
  const { userId, planId, billingPeriod, reference, authorization } = input;

  // Idempotency check: prevent duplicate billing or processing if webhook fires multiple times
  const existingPayment = await prisma.payment.findFirst({
    where: { idempotencyKey: reference },
    include: { subscription: true },
  });
  if (existingPayment) {
    console.log(`[Paystack] Idempotent hit: payment for reference ${reference} already processed.`);
    return {
      success: true,
      duplicate: true,
      paymentId: existingPayment.id,
      subscriptionId: existingPayment.subscriptionId,
    };
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { profile: true },
  });
  if (!user) throw new Error("User not found");

  // Robust plan resolution: query by ID, then by slug, then fallback to creating in DB
  let plan = null;
  if (planId) {
    plan = await prisma.membershipPlan.findUnique({
      where: { id: planId },
    }).catch(() => null);
  }

  // If not found by ID or if planId was a temporary fallback, resolve by slug or requested tier
  if (!plan && billingPeriod === "lifetime") {
    plan = await prisma.membershipPlan.findFirst({
      where: {
        OR: [{ slug: "lifetime" }, { name: "Lifetime" }],
      },
    }).catch(() => null);
  }

  if (!plan) {
    plan = await prisma.membershipPlan.findFirst({
      where: {
        OR: [
          { slug: "pro" },
          { slug: "core" },
          { name: "Pro" },
        ],
      },
    }).catch(() => null);
  }

  if (!plan) {
    plan = await prisma.membershipPlan.findFirst({
      where: {
        OR: [{ slug: "standard" }, { name: "Standard" }],
      },
    }).catch(() => null);
  }

  // Guarantee exact pricing rules for Standard, Pro, and Lifetime
  const planSlug = (plan?.slug || "").toLowerCase();
  const planName = (plan?.name || "").toLowerCase();
  const isLifetime = billingPeriod === "lifetime" || planSlug === "lifetime" || planName.includes("lifetime");
  const isPro = !isLifetime && (planSlug === "pro" || planSlug === "core" || planName.includes("pro"));

  if (!plan) {
    try {
      plan = await prisma.membershipPlan.create({
        data: isLifetime
          ? {
              slug: "lifetime",
              name: "Lifetime",
              subtitle: "Pay once for life. Full unlimited access to every feature forever.",
              priceMonthly: 88000,
              priceAnnual: 88000,
              entitlements: "[]",
              accent: "amber",
              featured: true,
              active: true,
              isStarter: true,
            }
          : isPro
          ? {
              slug: "core",
              name: "Pro",
              subtitle: "The practical path from ideas to systems.",
              priceMonthly: 3750,
              priceAnnual: 37500,
              entitlements: "[]",
              accent: "blue",
              featured: true,
              active: true,
              isStarter: true,
            }
          : {
              slug: "standard",
              name: "Standard",
              subtitle: "A focused starting point for curious builders.",
              priceMonthly: 1700,
              priceAnnual: 17000,
              entitlements: "[]",
              accent: "emerald",
              featured: false,
              active: true,
              isStarter: true,
            },
      });
    } catch {
      plan = {
        id: isLifetime ? 4 : isPro ? 3 : 2,
        slug: isLifetime ? "lifetime" : isPro ? "core" : "standard",
        name: isLifetime ? "Lifetime" : isPro ? "Pro" : "Standard",
        priceMonthly: isLifetime ? 88000 : isPro ? 3750 : 1700,
        priceAnnual: isLifetime ? 88000 : isPro ? 37500 : 17000,
        active: true,
      } as any;
    }
  }

  if (isLifetime) {
    plan.name = "Lifetime";
    plan.priceMonthly = 88000;
    plan.priceAnnual = 88000;
  } else if (isPro) {
    plan.name = "Pro";
    plan.priceMonthly = 3750;
    plan.priceAnnual = 37500;
  } else {
    plan.name = "Standard";
    plan.priceMonthly = 1700;
    plan.priceAnnual = 17000;
  }

  const resolvedBillingPeriod: "monthly" | "annual" | "lifetime" = isLifetime ? "lifetime" : billingPeriod;
  const planCost =
    input.amount ||
    (isLifetime ? 88000 : resolvedBillingPeriod === "annual" ? plan.priceAnnual : plan.priceMonthly);

  // Compute next expiration / renewal date (null for Lifetime one-time accounts):
  let renewsAt: Date | null = null;
  if (!isLifetime) {
    const existingActiveSub = await prisma.subscription.findFirst({
      where: {
        userId,
        planId: plan.id,
        status: "active",
        renewsAt: { gt: new Date() },
      },
    }).catch(() => null);

    const baseDate = existingActiveSub && existingActiveSub.renewsAt ? new Date(existingActiveSub.renewsAt) : new Date();
    renewsAt = new Date(baseDate);
    if (resolvedBillingPeriod === "annual") {
      renewsAt.setFullYear(renewsAt.getFullYear() + 1);
    } else {
      renewsAt.setMonth(renewsAt.getMonth() + 1);
    }
  }

  // 1. Cancel previous active subscriptions
  await prisma.subscription.updateMany({
    where: { userId, status: "active" },
    data: { status: "canceled", canceledAt: new Date() },
  }).catch(() => {});

  // 2. Create new active Subscription
  const subscription = await prisma.subscription.create({
    data: {
      userId,
      planId: plan.id,
      status: "active",
      billingPeriod: resolvedBillingPeriod,
      mode: process.env.PAYSTACK_SECRET_KEY ? "live" : "test",
      startedAt: new Date(),
      renewsAt,
    },
  });

  // 3. Record Payment
  const paymentRecord = await prisma.payment.create({
    data: {
      userId,
      subscriptionId: subscription.id,
      amount: planCost,
      currency: "NGN",
      status: "success",
      provider: "paystack",
      idempotencyKey: reference,
    },
  });

  // 3b. Process direct referral commission (1.80% monthly for 12 months)
  try {
    await processReferralCommission(paymentRecord.id);
  } catch (commErr) {
    console.error("[Paystack] Error processing referral commission:", commErr);
  }

  // 4. Update user membership tier & level according to plan
  // slug can be "standard", "core" (Pro), "lifetime", etc.
  const tier = isLifetime ? "lifetime" : isPro ? "pro" : plan.slug === "core" ? "pro" : plan.slug;
  try {
    await prisma.user.update({
      where: { id: userId },
      data: {
        membershipTier: tier,
      },
      select: { id: true },
    });
  } catch {
    await prisma.$executeRawUnsafe(
      "UPDATE users SET membershipTier = ? WHERE id = ?",
      tier,
      userId
    ).catch(() => {});
  }

  // 5. Save card token if authorization returned
  let savedCardRecord = null;
  if (authorization && authorization.reusable) {
    savedCardRecord = await saveCardAuthorization(userId, authorization);
  }

  // 6. Generate and store Invoice
  const invoiceNumber = `INV-${Date.now()}-${Math.floor(100000 + Math.random() * 900000)}`;
  let invoice: any = null;
  try {
    invoice = await prisma.invoice.create({
      data: {
        invoiceNumber,
        userId,
        subscriptionId: subscription.id,
        amount: planCost,
        currency: "NGN",
        status: "paid",
        billingPeriod: resolvedBillingPeriod,
        planName: plan.name,
        dueDate: new Date(),
        paidAt: new Date(),
        sentAt: new Date(),
        paymentReference: reference,
      },
    });
  } catch (invErr) {
    console.warn("[Paystack] Invoice write notice:", invErr);
  }

  // 7. Send Invoice Email via Nodemailer
  if (user.email) {
    sendInvoiceEmail({
      to: user.email,
      name: user.name || "Member",
      invoiceNumber,
      amount: planCost,
      planName: plan.name,
      billingPeriod: resolvedBillingPeriod,
      renewsAt,
      cardLast4: savedCardRecord?.last4 || authorization?.last4,
      cardBrand: savedCardRecord?.brand || authorization?.brand,
      status: "Paid",
    }).catch((err) => console.error("[Paystack] Invoice email error:", err));
  }

  // 8. Award membership upgrade bonus points (50 pts)
  try {
    await prisma.pointsAccount.upsert({
      where: { userId },
      create: { userId, balance: 50, lifetimeEarned: 50 },
      update: { balance: { increment: 50 }, lifetimeEarned: { increment: 50 } },
    });
  } catch (ptsErr) {
    console.warn("[Paystack] Points account award notice:", ptsErr);
  }

  return {
    subscription,
    plan,
    invoice,
    renewsAt,
    savedCard: savedCardRecord,
  };
}

/**
 * Charge a saved card via Paystack recurring authorization endpoint
 */
export async function chargeSavedCard(input: {
  userId: number;
  planId: number;
  billingPeriod: "monthly" | "annual";
  cardId?: number;
}) {
  const { userId, planId, billingPeriod } = input;

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });
  if (!user || !user.email) throw new Error("User or user email not found.");

  const plan = await prisma.membershipPlan.findUnique({
    where: { id: planId },
  });
  if (!plan) throw new Error("Membership plan not found.");

  // Get user's saved card (specified or default)
  const card = await prisma.savedCard.findFirst({
    where: {
      userId,
      ...(input.cardId ? { id: input.cardId } : { isDefault: true }),
    },
  });

  if (!card) {
    throw new Error("No saved payment card found for this member.");
  }

  const amountNaira = billingPeriod === "annual" ? plan.priceAnnual : plan.priceMonthly;
  const amountKobo = amountNaira * 100;
  const reference = `rox_rec_${user.id}_${plan.id}_${Date.now()}`;
  const secretKey = process.env.PAYSTACK_SECRET_KEY;

  if (!secretKey) {
    // Mock simulation for recurring charge when live key is not supplied
    console.log(`[Paystack (Simulated)] Charged card **** ${card.last4} for ₦${amountNaira}`);
    return handleSuccessfulPlanPayment({
      userId,
      planId,
      billingPeriod,
      reference,
      amount: amountNaira,
      authorization: {
        authorization_code: card.authorizationCode,
        last4: card.last4,
        exp_month: card.expMonth,
        exp_year: card.expYear,
        brand: card.brand || "card",
        reusable: true,
      },
    });
  }

  // Make call to Paystack charge authorization API
  const response = await fetch("https://api.paystack.co/transaction/charge_authorization", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      authorization_code: card.authorizationCode,
      email: user.email,
      amount: amountKobo,
      currency: "NGN",
      reference,
      metadata: {
        kind: "recurring_subscription",
        userId: user.id,
        planId: plan.id,
        billingPeriod,
      },
    }),
  });

  const body = (await response.json()) as any;
  if (!response.ok || !body.status || !body.data || body.data.status !== "success") {
    throw new Error(body.message || body.data?.gateway_response || "Card charge failed.");
  }

  return handleSuccessfulPlanPayment({
    userId,
    planId,
    billingPeriod,
    reference,
    amount: amountNaira,
    authorization: body.data.authorization,
  });
}

/**
 * Background / Cron worker: checks expiring subscriptions, bills saved cards, and sends invoices
 */
export async function processSubscriptionRenewals() {
  const now = new Date();
  const results = {
    renewed: 0,
    failed: 0,
    expiredWithoutCard: 0,
    upcomingNotified: 0,
  };

  // 1. Process active recurring subscriptions due for renewal (never renew Lifetime accounts)
  const expiringSubscriptions = await prisma.subscription.findMany({
    where: {
      status: "active",
      billingPeriod: { not: "lifetime" },
      renewsAt: { not: null, lte: now },
    },
    include: {
      user: {
        include: {
          savedCards: {
            where: { isDefault: true },
          },
        },
      },
      plan: true,
    },
  });

  for (const sub of expiringSubscriptions) {
    const defaultCard = sub.user.savedCards[0];

    if (defaultCard) {
      try {
        await chargeSavedCard({
          userId: sub.userId,
          planId: sub.planId,
          billingPeriod: sub.billingPeriod as "monthly" | "annual",
          cardId: defaultCard.id,
        });
        results.renewed++;
      } catch (err: any) {
        console.error(`[Renewal] Failed recurring charge for user ${sub.userId}:`, err);
        // Mark subscription past due
        await prisma.subscription.update({
          where: { id: sub.id },
          data: { status: "past_due" },
        });

        // Send payment failure notice email
        if (sub.user.email) {
          await sendEmail({
            to: sub.user.email,
            subject: "Action Required: Membership Renewal Payment Failed",
            html: `
              <div style="font-family: sans-serif; padding: 20px; color: #1e293b;">
                <h2 style="color: #e11d48;">Membership Payment Unsuccessful</h2>
                <p>Hello ${sub.user.name || "Member"},</p>
                <p>We attempted to automatically renew your <strong>${sub.plan.name}</strong> membership, but your saved card ending in <strong>${defaultCard.last4}</strong> could not be charged.</p>
                <p>Please visit your member workspace to update your payment method to keep enjoying full access.</p>
                <a href="${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/workspace" style="display: inline-block; background-color: #f97316; color: white; padding: 10px 20px; border-radius: 8px; text-decoration: none; font-weight: bold; margin-top: 10px;">Update Payment Method</a>
              </div>
            `,
          });
        }
        results.failed++;
      }
    } else {
      // No saved card on file: expire subscription and reset tier to free
      await prisma.subscription.update({
        where: { id: sub.id },
        data: { status: "expired" },
      });
      try {
        await prisma.user.update({
          where: { id: sub.userId },
          data: { membershipTier: "free" },
          select: { id: true },
        });
      } catch {
        await prisma.$executeRawUnsafe(
          "UPDATE users SET membershipTier = 'free' WHERE id = ?",
          sub.userId
        ).catch(() => {});
      }

      if (sub.user.email) {
        await sendEmail({
          to: sub.user.email,
          subject: "Your Techperty Membership Has Expired",
          html: `
            <div style="font-family: sans-serif; padding: 20px; color: #1e293b;">
              <h2>Membership Expired</h2>
              <p>Hello ${sub.user.name || "Member"},</p>
              <p>Your <strong>${sub.plan.name}</strong> membership expired on ${sub.renewsAt?.toLocaleDateString()}. Since no card was saved for auto-renewal, your account has transitioned to the Free tier.</p>
              <p>You can renew anytime to reactivate your access and benefits.</p>
              <a href="${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/workspace" style="display: inline-block; background-color: #f97316; color: white; padding: 10px 20px; border-radius: 8px; text-decoration: none; font-weight: bold; margin-top: 10px;">Renew Membership</a>
            </div>
          `,
        });
      }
      results.expiredWithoutCard++;
    }
  }

  // 2. Send 3-day advance notice for upcoming renewals
  const inThreeDays = new Date();
  inThreeDays.setDate(inThreeDays.getDate() + 3);

  const upcomingSubscriptions = await prisma.subscription.findMany({
    where: {
      status: "active",
      billingPeriod: { not: "lifetime" },
      renewsAt: {
        not: null,
        gte: now,
        lte: inThreeDays,
      },
    },
    include: {
      user: {
        include: {
          savedCards: { where: { isDefault: true } },
        },
      },
      plan: true,
    },
  });

  for (const sub of upcomingSubscriptions) {
    if (sub.user.email) {
      const cardText = sub.user.savedCards[0]
        ? `your saved card ending in <strong>${sub.user.savedCards[0].last4}</strong>`
        : "your preferred payment method";

      await sendEmail({
        to: sub.user.email,
        subject: `Upcoming Renewal: Your Techperty ${sub.plan.name} Membership`,
        html: `
          <div style="font-family: sans-serif; padding: 20px; color: #1e293b;">
            <h2>Upcoming Membership Renewal</h2>
            <p>Hello ${sub.user.name || "Member"},</p>
            <p>This is a quick notice that your <strong>${sub.plan.name}</strong> membership is scheduled to renew on <strong>${sub.renewsAt?.toLocaleDateString()}</strong>.</p>
            <p>The renewal amount of <strong>₦${new Intl.NumberFormat("en-NG").format(sub.billingPeriod === "annual" ? sub.plan.priceAnnual : sub.plan.priceMonthly)}</strong> will be charged to ${cardText}.</p>
            <p>You can manage your membership and payment cards at any time in your workspace.</p>
            <a href="${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/workspace" style="display: inline-block; background-color: #071b42; color: white; padding: 10px 20px; border-radius: 8px; text-decoration: none; font-weight: bold; margin-top: 10px;">Manage Membership</a>
          </div>
        `,
      }).catch((err) => console.error("[Notice] Upcoming email notice error:", err));
      results.upcomingNotified++;
    }
  }

  return results;
}

/**
 * Branded HTML Invoice Email
 */
export async function sendInvoiceEmail(options: {
  to: string;
  name: string;
  invoiceNumber: string;
  amount: number;
  planName: string;
  billingPeriod: string;
  renewsAt: Date | null;
  cardLast4?: string;
  cardBrand?: string;
  status: string;
}) {
  const {
    to,
    name,
    invoiceNumber,
    amount,
    planName,
    billingPeriod,
    renewsAt,
    cardLast4,
    cardBrand,
    status,
  } = options;

  const formattedAmount = `₦${new Intl.NumberFormat("en-NG").format(amount)}`;
  const dateStr = new Date().toLocaleDateString("en-NG", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const renewalStr =
    billingPeriod === "lifetime" || !renewsAt
      ? "Never (Lifetime Access)"
      : renewsAt.toLocaleDateString("en-NG", {
          year: "numeric",
          month: "long",
          day: "numeric",
        });

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #faf5ff; margin: 0; padding: 24px; color: #1e1338; }
          .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 24px; border: 1px solid #e9d5ff; padding: 36px; box-shadow: 0 10px 25px rgba(124, 58, 237, 0.05); }
          .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #f3e8ff; padding-bottom: 20px; margin-bottom: 24px; }
          .logo-badge { background-color: #6b21a8; color: #ffffff; font-weight: bold; border-radius: 12px; padding: 8px 14px; display: inline-block; font-size: 16px; letter-spacing: 0.05em; }
          .invoice-tag { font-size: 13px; font-weight: 600; color: #7c3aed; background: #faf5ff; padding: 6px 12px; border-radius: 9999px; }
          .title { font-size: 20px; font-weight: 700; color: #071b42; margin-bottom: 6px; }
          .meta-table { width: 100%; margin: 20px 0; border-collapse: collapse; }
          .meta-table td { padding: 8px 0; font-size: 14px; }
          .meta-label { color: #64748b; font-weight: 500; }
          .meta-value { text-align: right; color: #0f172a; font-weight: 600; }
          .items-table { width: 100%; border-collapse: collapse; margin: 24px 0; }
          .items-table th { background-color: #f8fafc; padding: 12px 16px; text-align: left; font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; border-radius: 8px; }
          .items-table td { padding: 16px; border-bottom: 1px solid #f1f5f9; font-size: 14px; }
          .total-box { background: #f8fafc; border-radius: 16px; padding: 18px 20px; display: flex; justify-content: space-between; align-items: center; margin-top: 10px; }
          .total-label { font-size: 15px; font-weight: 600; color: #071b42; }
          .total-val { font-size: 22px; font-weight: 700; color: #f97316; }
          .card-pill { font-size: 12px; background: #f1f5f9; padding: 4px 10px; border-radius: 6px; display: inline-block; color: #334155; }
          .footer { margin-top: 32px; font-size: 12px; color: #94a3b8; text-align: center; line-height: 1.5; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div>
              <span class="logo-badge">TECHPERTY</span>
            </div>
            <div class="invoice-tag">${status.toUpperCase()}</div>
          </div>

          <div class="title">Payment Receipt & Invoice</div>
          <p style="font-size: 14px; color: #64748b; margin-top: 4px;">Thank you for your membership with Techperty. Below are your transaction details.</p>

          <table class="meta-table">
            <tr>
              <td class="meta-label">Invoice Number</td>
              <td class="meta-value">${invoiceNumber}</td>
            </tr>
            <tr>
              <td class="meta-label">Billed To</td>
              <td class="meta-value">${name} (${to})</td>
            </tr>
            <tr>
              <td class="meta-label">Payment Date</td>
              <td class="meta-value">${dateStr}</td>
            </tr>
            <tr>
              <td class="meta-label">Next Renewal Date</td>
              <td class="meta-value">${renewalStr}</td>
            </tr>
            ${
              cardLast4
                ? `<tr>
                    <td class="meta-label">Payment Method</td>
                    <td class="meta-value"><span class="card-pill">💳 ${cardBrand ? cardBrand.toUpperCase() : "CARD"} ending in ${cardLast4}</span></td>
                  </tr>`
                : ""
            }
          </table>

          <table class="items-table">
            <thead>
              <tr>
                <th>Description</th>
                <th>Billing Cycle</th>
                <th style="text-align: right;">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Techperty ${planName} Plan</strong><br><span style="font-size: 12px; color: #64748b;">Full platform learning, classes & opportunity access</span></td>
                <td style="text-transform: capitalize;">${billingPeriod === "lifetime" ? "One-Time (Lifetime)" : billingPeriod}</td>
                <td style="text-align: right; font-weight: 600;">${formattedAmount}</td>
              </tr>
            </tbody>
          </table>

          <div class="total-box">
            <span class="total-label">Total Paid (NGN)</span>
            <span class="total-val">${formattedAmount}</span>
          </div>

          <div style="text-align: center; margin-top: 28px;">
            <a href="${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/workspace" style="display: inline-block; background-color: #f97316; color: #ffffff; padding: 12px 28px; border-radius: 9999px; text-decoration: none; font-weight: 600; font-size: 14px;">Go to Member Workspace →</a>
          </div>

          <div class="footer">
            Techperty — Rox Technologies Limited. Lagos, Nigeria.<br>
            If you have questions about this invoice, reply to this email or visit your workspace.
          </div>
        </div>
      </body>
    </html>
  `;

  return sendEmail({
    to,
    subject: `Payment Receipt: ${invoiceNumber} — Techperty ${planName} Membership`,
    html,
  });
}
