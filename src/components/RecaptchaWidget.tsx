"use client";

import { useEffect, useRef } from "react";

declare global {
  interface Window {
    grecaptcha?: {
      ready: (cb: () => void) => void;
      render: (
        container: HTMLElement,
        params: {
          sitekey: string;
          callback: (token: string) => void;
          "expired-callback": () => void;
          "error-callback": () => void;
        }
      ) => number;
      reset: (widgetId?: number) => void;
    };
  }
}

export const RECAPTCHA_SITE_KEY =
  process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY?.trim() || "";

interface RecaptchaWidgetProps {
  onVerify: (token: string) => void;
  resetSignal?: number;
  className?: string;
}

export function RecaptchaWidget({
  onVerify,
  resetSignal = 0,
  className = "",
}: RecaptchaWidgetProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<number | null>(null);
  const onVerifyRef = useRef(onVerify);
  onVerifyRef.current = onVerify;

  useEffect(() => {
    if (!RECAPTCHA_SITE_KEY) return;

    const scriptId = "google-recaptcha-api";
    const renderWidget = () => {
      if (!containerRef.current || !window.grecaptcha?.render) return;
      if (widgetIdRef.current !== null) return;
      try {
        widgetIdRef.current = window.grecaptcha.render(containerRef.current, {
          sitekey: RECAPTCHA_SITE_KEY,
          callback: (token: string) => onVerifyRef.current(token),
          "expired-callback": () => onVerifyRef.current(""),
          "error-callback": () => onVerifyRef.current(""),
        });
      } catch {
        // Ignore duplicate render attempts in strict mode
      }
    };

    const existingScript = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!existingScript) {
      const script = document.createElement("script");
      script.id = scriptId;
      script.src = "https://www.google.com/recaptcha/api.js?render=explicit";
      script.async = true;
      script.defer = true;
      script.onload = () => {
        window.grecaptcha?.ready(renderWidget);
      };
      document.head.appendChild(script);
    } else if (window.grecaptcha?.ready) {
      window.grecaptcha.ready(renderWidget);
    }
  }, []);

  useEffect(() => {
    if (resetSignal > 0 && widgetIdRef.current !== null && window.grecaptcha?.reset) {
      try {
        window.grecaptcha.reset(widgetIdRef.current);
      } catch {}
      onVerifyRef.current("");
    }
  }, [resetSignal]);

  if (!RECAPTCHA_SITE_KEY) {
    return null;
  }

  return (
    <div className={`flex justify-center py-1 ${className}`}>
      <div ref={containerRef} />
    </div>
  );
}
