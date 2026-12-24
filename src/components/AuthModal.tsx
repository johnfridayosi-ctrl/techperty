"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { RecaptchaWidget, RECAPTCHA_SITE_KEY } from "@/components/RecaptchaWidget";
import { ArrowRight, Check, Eye, EyeOff, Loader2, Lock, Mail, Sparkles, User } from "lucide-react";

export function AuthModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">("signin");
  const [resetStep, setResetStep] = useState<"request" | "verify">("request");
  const [resetCode, setResetCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [referralCode, setReferralCode] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [recaptchaToken, setRecaptchaToken] = useState("");
  const [recaptchaReset, setRecaptchaReset] = useState(0);

  const utils = trpc.useUtils();

  useEffect(() => {
    // Check if URL has ?ref= query parameter
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const ref = params.get("ref");
      if (ref) {
        setReferralCode(ref.trim().toUpperCase());
      }
    }

    const handleOpen = (e: Event) => {
      const customEvent = e as CustomEvent<{ mode?: "signin" | "signup" }>;
      if (customEvent.detail?.mode) {
        setMode(customEvent.detail.mode);
      }
      setErrorMessage(null);
      setIsOpen(true);
    };

    window.addEventListener("open-auth-modal", handleOpen);
    return () => {
      window.removeEventListener("open-auth-modal", handleOpen);
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsPending(true);

    try {
      if (mode === "forgot") {
        if (resetStep === "request") {
          if (!email.trim()) {
            setErrorMessage("Please enter your email address");
            setIsPending(false);
            return;
          }
          if (RECAPTCHA_SITE_KEY && !recaptchaToken) {
            setErrorMessage("Please complete the reCAPTCHA verification.");
            setIsPending(false);
            return;
          }
          const apiRes = await fetch("/api/auth", {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "recover-password",
              email: email.trim(),
              recaptchaToken,
            }),
          });
          const res = await apiRes.json().catch(() => ({ success: false, error: "Network error occurred." }));

          if (!res.success) {
            setErrorMessage(res.error || "Failed to send reset code.");
            setRecaptchaReset((n) => n + 1);
            setIsPending(false);
            return;
          }
          toast.success(res.message || "Verification code sent to your email.");
          setResetStep("verify");
          setIsPending(false);
          return;
        } else {
          if (!resetCode.trim()) {
            setErrorMessage("Please enter the 6-digit verification code");
            setIsPending(false);
            return;
          }
          if (!newPassword || newPassword.length < 6) {
            setErrorMessage("New password must be at least 6 characters");
            setIsPending(false);
            return;
          }
          const apiRes = await fetch("/api/auth", {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "reset-password",
              email: email.trim(),
              code: resetCode.trim(),
              newPassword,
            }),
          });
          const res = await apiRes.json().catch(() => ({ success: false, error: "Network error occurred." }));

          if (!res.success) {
            setErrorMessage(res.error || "Failed to reset password.");
            setIsPending(false);
            return;
          }
          toast.success(res.message || "Password updated! You can now sign in.");
          setPassword("");
          setResetCode("");
          setNewPassword("");
          setMode("signin");
          setIsPending(false);
          return;
        }
      } else if (mode === "signup") {
        if (!name.trim()) {
          setErrorMessage("Please enter your name");
          setIsPending(false);
          return;
        }
        if (!email.trim()) {
          setErrorMessage("Please enter your email");
          setIsPending(false);
          return;
        }
        if (!password || password.length < 6) {
          setErrorMessage("Password must be at least 6 characters");
          setIsPending(false);
          return;
        }

        if (RECAPTCHA_SITE_KEY && !recaptchaToken) {
          setErrorMessage("Please complete the reCAPTCHA verification.");
          setIsPending(false);
          return;
        }

        const apiRes = await fetch("/api/auth", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "signup",
            name: name.trim(),
            email: email.trim(),
            password,
            referredByCode: referralCode.trim() || undefined,
            recaptchaToken,
          }),
        });
        const result = await apiRes.json().catch(() => ({ success: false, error: "Network error occurred." }));

        if (!result.success) {
          const err = result.error || "";
          setErrorMessage(
            err.includes("Server Components render")
              ? "Could not create account. Please check your details and try again."
              : err || "Could not create account. Please check your details."
          );
          setRecaptchaReset((n) => n + 1);
          setIsPending(false);
          return;
        }

        const loggedUser = result.user || result;
        const token = result.token || result.openId || loggedUser.openId;
        if (typeof window !== "undefined" && token) {
          document.cookie = `app_session_id=${encodeURIComponent(token)}; path=/; max-age=31536000; SameSite=Lax`;
          localStorage.setItem("app_session_id", token);
          localStorage.setItem("techperty_user", JSON.stringify(loggedUser));
        }
        utils.auth.me.setData(undefined, loggedUser);

        toast.success(`Welcome to Techperty, ${result.name || "Member"}! Your account has been created.`);
        setIsOpen(false);
        window.location.href = "/workspace";
      } else {
        if (!email.trim() || !password) {
          setErrorMessage("Please enter both email and password");
          setIsPending(false);
          return;
        }

        if (RECAPTCHA_SITE_KEY && !recaptchaToken) {
          setErrorMessage("Please complete the reCAPTCHA verification.");
          setIsPending(false);
          return;
        }

        const apiRes = await fetch("/api/auth", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "login",
            email: email.trim(),
            password,
            recaptchaToken,
          }),
        });
        const res = await apiRes.json().catch(() => ({ success: false, error: "Authentication network error." }));

        if (!res.success) {
          const err = res.error || "";
          setErrorMessage(
            err.includes("Server Components render")
              ? "Invalid email or password. Please verify your credentials."
              : err || "Authentication failed. Please check your credentials."
          );
          setRecaptchaReset((n) => n + 1);
          setIsPending(false);
          return;
        }

        const user = res.user || res;
        const token = res.token || res.openId || user.openId;
        if (typeof window !== "undefined" && token) {
          document.cookie = `app_session_id=${encodeURIComponent(token)}; path=/; max-age=31536000; SameSite=Lax`;
          localStorage.setItem("app_session_id", token);
          localStorage.setItem("techperty_user", JSON.stringify(user));
        }
        utils.auth.me.setData(undefined, user);

        if (user.role === "admin") {
          toast.success(`Welcome back, Admin ${user.name || user.email}!`);
          setIsOpen(false);
          window.location.href = "/admin";
          return;
        } else {
          toast.success(`Welcome back, ${user.name || "Member"}!`);
          setIsOpen(false);
          if (window.location.pathname === "/workspace") {
            window.location.reload();
          } else {
            window.location.href = "/workspace";
          }
          return;
        }
      }
    } catch (err: any) {
      const msg = err?.message || "";
      setErrorMessage(
        msg.includes("Server Components render")
          ? "Invalid email or password. Please check your credentials and try again."
          : msg || "Authentication failed. Please check your details."
      );
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="max-w-md rounded-3xl border-slate-200 p-6 sm:p-8 bg-white shadow-2xl">
        <DialogHeader className="text-left space-y-2">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white p-1 shadow-md shadow-slate-200 border border-slate-200/80 overflow-hidden">
              <img
                src="/techperty-logo.png"
                alt="Techperty"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.18em] text-orange-600">
                Techperty Identity
              </div>
              <DialogTitle className="text-xl font-semibold tracking-tight text-slate-950">
                {mode === "forgot"
                  ? resetStep === "request"
                    ? "Reset your password"
                    : "Enter verification code"
                  : mode === "signin"
                  ? "Sign in to Techperty"
                  : "Create your account"}
              </DialogTitle>
            </div>
          </div>
          <DialogDescription className="text-xs text-slate-500">
            {mode === "forgot"
              ? resetStep === "request"
                ? "Enter your email address and we'll send a 6-digit code to reset your password."
                : `Enter the 6-digit code sent to ${email} and choose your new password.`
              : mode === "signin"
              ? "Access your learning progress, classes, and member ecosystem."
              : "Join the tech and business growth community. All data is saved in MySQL."}
          </DialogDescription>
        </DialogHeader>

        {/* Tab Switcher */}
        {mode === "forgot" ? (
          <div className="mt-2 flex items-center justify-between rounded-2xl bg-slate-100 p-1 text-xs">
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setErrorMessage(null);
              }}
              className="rounded-xl px-3 py-1.5 font-medium text-slate-700 hover:text-slate-950 cursor-pointer transition"
            >
              ← Back to Sign in
            </button>
            <span className="pr-3 text-xs font-semibold text-purple-700 uppercase tracking-wider">
              {resetStep === "request" ? "Step 1: Request Code" : "Step 2: Set Password"}
            </span>
          </div>
        ) : (
          <div className="mt-2 grid grid-cols-2 rounded-2xl bg-slate-100 p-1 text-xs font-medium text-slate-600">
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setErrorMessage(null);
              }}
              className={`rounded-xl py-2 transition ${
                mode === "signin"
                  ? "bg-white font-semibold text-slate-950 shadow-sm"
                  : "hover:text-slate-950"
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setErrorMessage(null);
              }}
              className={`rounded-xl py-2 transition ${
                mode === "signup"
                  ? "bg-white font-semibold text-slate-950 shadow-sm"
                  : "hover:text-slate-950"
              }`}
            >
              Create account
            </button>
          </div>
        )}

        {errorMessage && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
            <div>{errorMessage}</div>
            {mode === "signin" && errorMessage.includes("create an account") && (
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setErrorMessage(null);
                }}
                className="mt-1.5 block font-semibold text-purple-700 underline hover:text-purple-900 cursor-pointer"
              >
                Switch to Create Account →
              </button>
            )}
            {mode === "signup" && errorMessage.includes("already exists") && (
              <button
                type="button"
                onClick={() => {
                  setMode("signin");
                  setErrorMessage(null);
                }}
                className="mt-1.5 block font-semibold text-purple-700 underline hover:text-purple-900 cursor-pointer"
              >
                Switch to Sign In →
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {mode === "forgot" ? (
            resetStep === "request" ? (
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-slate-700">Your Registered Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <Input
                    type="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="rounded-xl border-slate-200 pl-9"
                    required
                  />
                </div>
              </div>
            ) : (
              <>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-medium text-slate-700">6-Digit Verification Code</Label>
                    <button
                      type="button"
                      onClick={() => {
                        setResetStep("request");
                        setErrorMessage(null);
                      }}
                      className="text-xs font-medium text-purple-600 hover:text-purple-800 cursor-pointer"
                    >
                      Resend / Change Email
                    </button>
                  </div>
                  <Input
                    type="text"
                    maxLength={6}
                    placeholder="e.g. 582194"
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value.replace(/\D/g, ""))}
                    className="rounded-xl border-slate-200 font-mono tracking-widest text-center text-lg font-bold"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-slate-700">New Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <Input
                      type={showPassword ? "text" : "password"}
                      placeholder="At least 6 characters"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="rounded-xl border-slate-200 pl-9 pr-10"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2.5 top-2.5 rounded-lg p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </>
            )
          ) : (
            <>
              {mode === "signup" && (
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-slate-700">Full Name</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <Input
                      type="text"
                      placeholder="e.g. John Doe"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="rounded-xl border-slate-200 pl-9"
                      required
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-slate-700">Email Address</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <Input
                    type="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="rounded-xl border-slate-200 pl-9"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-medium text-slate-700">Password</Label>
                  {mode === "signin" && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode("forgot");
                        setResetStep("request");
                        setErrorMessage(null);
                      }}
                      className="text-xs font-medium text-purple-600 hover:text-purple-800 cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <Input
                    type={showPassword ? "text" : "password"}
                    placeholder={mode === "signup" ? "At least 6 characters" : "••••••••"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="rounded-xl border-slate-200 pl-9 pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-2.5 rounded-lg p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {mode === "signup" && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-medium text-slate-700">Referral Code (Optional)</Label>
                    {referralCode && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
                        <Check className="h-3.5 w-3.5" /> Referral Applied
                      </span>
                    )}
                  </div>
                  <Input
                    type="text"
                    placeholder="e.g. ROX-1001 or Member #"
                    value={referralCode}
                    onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                    className="rounded-xl border-slate-200 uppercase font-mono text-xs"
                  />
                </div>
              )}
            </>
          )}

          {(mode !== "forgot" || resetStep === "request") && (
            <RecaptchaWidget onVerify={setRecaptchaToken} resetSignal={recaptchaReset} />
          )}

          <Button
            type="submit"
            disabled={isPending}
            className="w-full rounded-xl bg-gradient-to-r from-purple-600 to-violet-600 font-medium text-white shadow-lg shadow-purple-200 hover:from-purple-700 hover:to-violet-700"
          >
            {isPending ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" /> Processing…
              </span>
            ) : mode === "forgot" ? (
              <span className="flex items-center gap-2">
                {resetStep === "request" ? "Send Recovery Code" : "Confirm & Set Password"}{" "}
                <ArrowRight className="h-4 w-4" />
              </span>
            ) : mode === "signin" ? (
              <span className="flex items-center gap-2">
                Sign in <ArrowRight className="h-4 w-4" />
              </span>
            ) : (
              <span className="flex items-center gap-2">
                Create account <Sparkles className="h-4 w-4" />
              </span>
            )}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
