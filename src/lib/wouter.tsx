"use client";

import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import React from "react";

export function useLocation(): [string, (to: string) => void] {
  const pathname = usePathname();
  const router = useRouter();
  return [pathname || "/", (to: string) => router.push(to)];
}

export function Link({
  href,
  children,
  className,
  ...props
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
  [key: string]: any;
}) {
  return (
    <NextLink href={href} className={className} {...props}>
      {children}
    </NextLink>
  );
}

export function Switch({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export function Route({
  path,
  component: Component,
}: {
  path?: string;
  component: React.ComponentType<any>;
}) {
  const pathname = usePathname();
  if (path && pathname !== path) return null;
  return <Component />;
}

const wouter = { useLocation, Link, Switch, Route };
export default wouter;
