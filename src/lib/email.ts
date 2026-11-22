import nodemailer from "nodemailer";

export interface SendEmailOptions {
  to: string | string[];
  subject: string;
  html?: string;
  text?: string;
  from?: string;
}

/**
 * Creates and returns the Nodemailer SMTP transporter using .env variables
 */
export function getMailTransporter() {
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT) || 587;
  const secure = process.env.SMTP_SECURE === "true" || port === 465;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user,
      pass,
    },
  });
}

/**
 * Send an email using Nodemailer
 */
export async function sendEmail({
  to,
  subject,
  html,
  text,
  from,
}: SendEmailOptions): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const defaultFrom =
    process.env.EMAIL_FROM ||
    (process.env.SMTP_USER
      ? `Techperty Community <${process.env.SMTP_USER}>`
      : "Techperty Community <no-reply@techperty.org>");

  const transporter = getMailTransporter();

  // If SMTP is not yet configured in .env, simulate gracefully in development
  if (!transporter) {
    console.log("\n✉️ [Nodemailer (Simulated - No SMTP in .env)]");
    console.log(`   To:      ${Array.isArray(to) ? to.join(", ") : to}`);
    console.log(`   From:    ${from || defaultFrom}`);
    console.log(`   Subject: ${subject}`);
    console.log(`   Text:    ${text || "(HTML content provided)"}\n`);
    return {
      success: true,
      messageId: `simulated_${Date.now()}`,
    };
  }

  try {
    const info = await transporter.sendMail({
      from: from || defaultFrom,
      to,
      subject,
      text: text || html?.replace(/<[^>]*>?/gm, "") || "",
      html,
    });

    console.log(`[Nodemailer] Email sent to ${to}: ${info.messageId}`);
    return {
      success: true,
      messageId: info.messageId,
    };
  } catch (error: any) {
    console.error("[Nodemailer] Error sending email:", error);
    return {
      success: false,
      error: error?.message || "Failed to send email via SMTP",
    };
  }
}

/**
 * Welcome email template for new Techperty community members
 */
export async function sendWelcomeEmail(user: { name?: string | null; email: string }) {
  const recipientName = user.name || "Techperty Builder";
  const subject = "Welcome to Techperty — Your Community for Tech-Powered Growth";

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #fffaf5; margin: 0; padding: 24px; color: #0f172a; }
          .container { max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 20px; border: 1px solid #fed7aa; padding: 36px; box-shadow: 0 10px 25px rgba(249, 115, 22, 0.05); }
          .header { display: flex; align-items: center; margin-bottom: 24px; }
          .logo { background-color: #071b42; color: #ffffff; width: 44px; height: 44px; border-radius: 12px; display: inline-flex; align-items: center; justify-content: center; font-weight: bold; font-size: 20px; }
          .brand-text { margin-left: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #071b42; font-size: 16px; }
          h1 { font-size: 24px; font-weight: 700; color: #071b42; margin-top: 20px; margin-bottom: 12px; }
          p { font-size: 15px; line-height: 1.6; color: #475569; margin: 12px 0; }
          .button { display: inline-block; background-color: #f97316; color: #ffffff !important; padding: 14px 28px; border-radius: 9999px; font-weight: 600; text-decoration: none; margin: 20px 0; }
          .card { background-color: #fff7ed; border-radius: 14px; padding: 16px; border: 1px solid #ffedd5; margin: 20px 0; }
          .footer { margin-top: 32px; font-size: 12px; color: #94a3b8; border-top: 1px solid #f1f5f9; padding-top: 16px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">T</div>
            <div class="brand-text">Techperty</div>
          </div>
          <h1>Welcome, ${recipientName}!</h1>
          <p>We are delighted to welcome you to <strong>Techperty</strong> — a community for technology-driven growth, practical AI, and transparent utility opportunities.</p>
          <div class="card">
            <p style="margin: 0; color: #9a3412; font-weight: 600;">🎁 25 Starter Points Awarded</p>
            <p style="margin: 6px 0 0 0; font-size: 13px; color: #c2410c;">Your account has been seeded with starter points to explore courses, participate in community discussions, and assess your business readiness.</p>
          </div>
          <p>You can now explore courses, enroll in live events, and meet other operators building what is next.</p>
          <a href="${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/workspace" class="button">Open Your Workspace →</a>
          <div class="footer">
            © ${new Date().getFullYear()} Techperty — Rox Technologies Limited. All rights reserved.
          </div>
        </div>
      </body>
    </html>
  `;

  return sendEmail({
    to: user.email,
    subject,
    html,
  });
}
