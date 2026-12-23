import { NextRequest, NextResponse } from "next/server";

const BLOCKED_PROBE_REGEX =
  /(\/\.env|\/\.git|\/\.htaccess|\/\.htpasswd|\/wp-admin|\/wp-login|\/wp-content|\/xmlrpc\.php|\/phpmyadmin|\/pma|\/cgi-bin|\.(php|phtml|phar|asp|aspx|jsp|cgi|sh|bash|pl|py|rb|exe|dll|sql|bak)(\?|$))/i;

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Immediately drop common automated scanner, PHP webshell, and config-leak probes
  if (BLOCKED_PROBE_REGEX.test(pathname)) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const response = NextResponse.next();

  // Security headers across all pages and API routes
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  response.headers.set("X-XSS-Protection", "1; mode=block");
  if (process.env.NODE_ENV === "production") {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains"
    );
  }

  // Content Security Policy allowing Next.js, Paystack, Google reCAPTCHA, YouTube embeds, and Cloudinary
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.paystack.co https://www.google.com https://www.gstatic.com https://www.recaptcha.net",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "frame-src 'self' https://checkout.paystack.com https://js.paystack.co https://www.google.com https://www.recaptcha.net https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com",
    "connect-src 'self' https://api.paystack.co https://www.google.com https://www.recaptcha.net https://res.cloudinary.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://checkout.paystack.com",
    "frame-ancestors 'none'",
  ].join("; ");
  response.headers.set("Content-Security-Policy", csp);

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
