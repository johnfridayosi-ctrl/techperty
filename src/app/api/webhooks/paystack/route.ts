import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { handleSuccessfulPlanPayment, saveCardAuthorization } from "@/lib/paystack";
import {
  confirmCommunityPoolPayment,
  markCommunityPoolPaymentFailed,
} from "@/actions/community-pool";
import {
  confirmChiefSeatPayment,
  markChiefSeatDonationFailed,
} from "@/actions/chiefs";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const secretKey = process.env.PAYSTACK_SECRET_KEY?.trim();

    if (!secretKey) {
      console.error("[Paystack Webhook] PAYSTACK_SECRET_KEY is not configured; rejecting webhook.");
      return NextResponse.json({ error: "Webhook verification unavailable" }, { status: 503 });
    }

    const signature = (req.headers.get("x-paystack-signature") || "").trim();
    const expectedHash = crypto
      .createHmac("sha512", secretKey)
      .update(rawBody)
      .digest("hex");

    const sigBuf = Buffer.from(signature, "utf8");
    const expectedBuf = Buffer.from(expectedHash, "utf8");
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      console.warn("[Paystack Webhook] Invalid signature received.");
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }

    const event = JSON.parse(rawBody);
    console.log(`[Paystack Webhook] Received event: ${event.event}`);

    if (event.event === "charge.success") {
      const data = event.data;
      const metadata = data.metadata || {};
      const reference = data.reference;
      const authorization = data.authorization;

      // Check if this was a membership plan checkout
      if (metadata.userId && (metadata.planId || metadata.planSlug)) {
        const userId = Number(metadata.userId);
        let planId = Number(metadata.planId);
        const billingPeriod = (metadata.billingPeriod || "monthly") as "monthly" | "annual" | "lifetime";
        const metaSlug = (metadata.planSlug || "").toLowerCase();

        if (metaSlug === "lifetime" || billingPeriod === "lifetime") {
          const lifetimePlan = await prisma.membershipPlan.findFirst({
            where: { slug: "lifetime" },
          });
          if (lifetimePlan) planId = lifetimePlan.id;
        } else if (metaSlug === "pro" || metaSlug === "core") {
          const proPlan = await prisma.membershipPlan.findFirst({
            where: { slug: { in: ["pro", "core"] } },
          });
          if (proPlan) planId = proPlan.id;
        } else if (metaSlug === "standard") {
          const stdPlan = await prisma.membershipPlan.findFirst({
            where: { slug: "standard" },
          });
          if (stdPlan) planId = stdPlan.id;
        }

        await handleSuccessfulPlanPayment({
          userId,
          planId,
          billingPeriod,
          reference,
          amount: data.amount ? data.amount / 100 : undefined,
          authorization,
        });

        console.log(`[Paystack Webhook] Processed plan payment for user ${userId}, plan ${planId}`);
      } else if (metadata.kind === "community_pool") {
        await confirmCommunityPoolPayment({
          reference,
          verifiedAmountNgn: data.amount ? Number(data.amount) / 100 : undefined,
          authorization,
        });
        console.log(`[Paystack Webhook] Processed community pool contribution ${reference}`);
      } else if (metadata.kind === "chiefs_seat") {
        await confirmChiefSeatPayment({
          reference,
          verifiedAmountNgn: data.amount ? Number(data.amount) / 100 : undefined,
          authorization,
        });
        console.log(`[Paystack Webhook] Confirmed Council of 12 Chiefs seat ${reference}`);
      } else if (metadata.kind === "machine_pledge" && metadata.pledgeId) {
        // Machine opportunity pledge payment
        const pledgeId = Number(metadata.pledgeId);
        const pledge = await prisma.opportunityPledge.findUnique({
          where: { id: pledgeId },
        });

        if (pledge && pledge.paymentStatus !== "paid") {
          const updatedCount = await prisma.opportunityPledge.updateMany({
            where: { id: pledge.id, paymentStatus: { not: "paid" } },
            data: {
              paymentStatus: "paid",
              paidAmount: data.amount ? data.amount / 100 : pledge.pledgedAmount,
              paidAt: new Date(),
              paymentReference: reference,
              status: "payment_confirmed",
            },
          });

          if (updatedCount.count > 0) {
            await prisma.utilityOpportunity.update({
              where: { id: pledge.opportunityId },
              data: {
                currentFunding: {
                  increment: data.amount ? data.amount / 100 : pledge.pledgedAmount,
                },
              },
            });
          }

          // Save card token if customer checked out with card
          if (authorization && authorization.reusable && pledge.userId) {
            await saveCardAuthorization(pledge.userId, authorization).catch((e) =>
              console.error("[Paystack Webhook] Error saving card for pledge:", e)
            );
          }
        }
      }
    } else if (event.event === "charge.failed" || event.event === "invoice.payment_failed") {
      const data = event.data;
      const metadata = data.metadata || {};
      const reference = data.reference;

      console.warn(`[Paystack Webhook] Payment failed for reference ${reference}: ${data.gateway_response || data.message || "Failed"}`);

      if (metadata.kind === "community_pool" && reference) {
        await markCommunityPoolPaymentFailed(reference);
      } else if (metadata.kind === "chiefs_seat" && reference) {
        await markChiefSeatDonationFailed(reference);
      }

      if (metadata.userId && reference) {
        const userId = Number(metadata.userId);
        const existing = await prisma.payment.findFirst({
          where: { idempotencyKey: reference },
        });

        if (!existing) {
          await prisma.payment.create({
            data: {
              userId,
              amount: data.amount ? data.amount / 100 : 0,
              currency: data.currency || "NGN",
              status: "failed",
              provider: "paystack",
              idempotencyKey: reference,
            },
          }).catch((err) => console.error("[Paystack Webhook] Failed to record failed payment:", err));
        }
      }
    } else if (event.event === "transfer.failed" || event.event === "transfer.reversed") {
      const data = event.data;
      const reference = data?.reference;
      if (reference && String(reference).startsWith("rox_pool_out_")) {
        await prisma
          .$executeRawUnsafe(
            `UPDATE community_pool_contributions
             SET poolStatus = 'matured',
                 adminNotes = ?
             WHERE payoutReference = ? AND poolStatus = 'paid_out'`,
            `Paystack transfer ${event.event}: ${data?.reason || data?.status || "Transfer failed"}`,
            reference
          )
          .catch(() => {});
      }
    }

    return NextResponse.json({ status: "success" }, { status: 200 });
  } catch (error: any) {
    console.error("[Paystack Webhook] Error handling webhook:", error);
    return NextResponse.json(
      { error: error?.message || "Webhook handling failed" },
      { status: 500 }
    );
  }
}
