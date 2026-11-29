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
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #faf5ff; margin: 0; padding: 24px; color: #1e1338; }
          .container { max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 20px; border: 1px solid #e9d5ff; padding: 36px; box-shadow: 0 10px 25px rgba(124, 58, 237, 0.05); }
          .header { display: flex; align-items: center; margin-bottom: 24px; }
          .logo { background-color: #6b21a8; color: #ffffff; width: 44px; height: 44px; border-radius: 12px; display: inline-flex; align-items: center; justify-content: center; font-weight: bold; font-size: 20px; }
          .brand-text { margin-left: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #6b21a8; font-size: 16px; }
          h1 { font-size: 24px; font-weight: 700; color: #4c1d95; margin-top: 20px; margin-bottom: 12px; }
          p { font-size: 15px; line-height: 1.6; color: #475569; margin: 12px 0; }
          .button { display: inline-block; background-color: #7c3aed; color: #ffffff !important; padding: 14px 28px; border-radius: 9999px; font-weight: 600; text-decoration: none; margin: 20px 0; }
          .card { background-color: #faf5ff; border-radius: 14px; padding: 16px; border: 1px solid #f3e8ff; margin: 20px 0; }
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

/**
 * Password reset email template with secure 6-digit OTP code
 */
export async function sendPasswordResetEmail(user: { name?: string | null; email: string; code: string }) {
  const recipientName = user.name || "Techperty Member";
  const subject = "Reset Your Techperty Password — Security Code";

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #0f172a; }
          .container { max-width: 540px; margin: 0 auto; background: #ffffff; border-radius: 20px; border: 1px solid #e2e8f0; padding: 36px; box-shadow: 0 10px 25px rgba(0, 145, 255, 0.05); }
          .header { display: flex; align-items: center; margin-bottom: 24px; }
          .logo { background: linear-gradient(135deg, #0091ff, #00d2ff); color: #ffffff; width: 44px; height: 44px; border-radius: 12px; display: inline-flex; align-items: center; justify-content: center; font-weight: bold; font-size: 20px; }
          .brand-text { margin-left: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #0091ff; font-size: 16px; }
          h1 { font-size: 22px; font-weight: 700; color: #0f172a; margin-top: 16px; margin-bottom: 12px; }
          p { font-size: 14px; line-height: 1.6; color: #475569; margin: 12px 0; }
          .otp-box { background: #f0f9ff; border: 2px dashed #0091ff; border-radius: 14px; padding: 20px; text-align: center; margin: 24px 0; }
          .otp-code { font-family: 'Courier New', monospace; font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #0091ff; margin: 0; }
          .expiry-note { font-size: 12px; color: #64748b; margin-top: 8px; }
          .footer { margin-top: 32px; font-size: 12px; color: #94a3b8; border-top: 1px solid #f1f5f9; padding-top: 16px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">R</div>
            <div class="brand-text">ROX TECH • TECHPERTY</div>
          </div>
          <h1>Password Reset Request</h1>
          <p>Hello ${recipientName},</p>
          <p>We received a request to reset your Techperty password. Enter this verification code to confirm your identity and set a new password:</p>
          <div class="otp-box">
            <div class="otp-code">${user.code}</div>
            <div class="expiry-note">This code expires in 30 minutes. Do not share it with anyone.</div>
          </div>
          <p>If you did not request this password reset, you can safely ignore this email. Your current password remains secure.</p>
          <div class="footer">
            © ${new Date().getFullYear()} Rox Tech • Rox Technologies Limited. All rights reserved.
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

/**
 * Email verification code template
 */
export async function sendEmailVerificationOtp(user: { name?: string | null; email: string; code: string }) {
  const recipientName = user.name || "Techperty Member";
  const subject = "Verify Your Email Address — Techperty Identity";

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #0f172a; }
          .container { max-width: 540px; margin: 0 auto; background: #ffffff; border-radius: 20px; border: 1px solid #e2e8f0; padding: 36px; box-shadow: 0 10px 25px rgba(0, 145, 255, 0.05); }
          .header { display: flex; align-items: center; margin-bottom: 24px; }
          .logo { background: linear-gradient(135deg, #0091ff, #00d2ff); color: #ffffff; width: 44px; height: 44px; border-radius: 12px; display: inline-flex; align-items: center; justify-content: center; font-weight: bold; font-size: 20px; }
          .brand-text { margin-left: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #0091ff; font-size: 16px; }
          h1 { font-size: 22px; font-weight: 700; color: #0f172a; margin-top: 16px; margin-bottom: 12px; }
          p { font-size: 14px; line-height: 1.6; color: #475569; margin: 12px 0; }
          .otp-box { background: #f0fdf4; border: 2px dashed #16a34a; border-radius: 14px; padding: 20px; text-align: center; margin: 24px 0; }
          .otp-code { font-family: 'Courier New', monospace; font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #16a34a; margin: 0; }
          .expiry-note { font-size: 12px; color: #64748b; margin-top: 8px; }
          .footer { margin-top: 32px; font-size: 12px; color: #94a3b8; border-top: 1px solid #f1f5f9; padding-top: 16px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">R</div>
            <div class="brand-text">ROX TECH • TECHPERTY</div>
          </div>
          <h1>Verify Your Email Address</h1>
          <p>Hello ${recipientName},</p>
          <p>To verify your email address and activate all member benefits on your Rox ID, please enter this code:</p>
          <div class="otp-box">
            <div class="otp-code">${user.code}</div>
            <div class="expiry-note">This code expires in 15 minutes.</div>
          </div>
          <div class="footer">
            © ${new Date().getFullYear()} Rox Tech • Rox Technologies Limited. All rights reserved.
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
