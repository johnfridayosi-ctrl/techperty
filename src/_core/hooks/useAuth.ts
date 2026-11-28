import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { useCallback, useEffect, useMemo, useState } from "react";
import { COOKIE_NAME } from "@shared/const";

type UseAuthOptions = {
  redirectOnUnauthenticated?: boolean;
  redirectPath?: string;
};

export function useAuth(options?: UseAuthOptions) {
  const { redirectOnUnauthenticated = false, redirectPath } = options ?? {};
  const utils = trpc.useUtils();

  const [cachedUser, setCachedUser] = useState<any>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("techperty_user");
        if (raw) return JSON.parse(raw);
      } catch {}
    }
    return null;
  });

  const meQuery = trpc.auth.me.useQuery(undefined, {
    retry: false,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      if (meQuery.data) {
        localStorage.setItem("techperty_user", JSON.stringify(meQuery.data));
        setCachedUser(meQuery.data);
      } else if (meQuery.data === null && !meQuery.isLoading) {
        localStorage.removeItem("techperty_user");
        setCachedUser(null);
      }
    }
  }, [meQuery.data, meQuery.isLoading]);

  const logoutMutation = trpc.auth.logout.useMutation({
    onSuccess: () => {
      utils.auth.me.setData(undefined, null);
    },
  });

  const logout = useCallback(async () => {
    try {
      await logoutMutation.mutateAsync({});
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      if (typeof window !== "undefined") {
        document.cookie = `${COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
        localStorage.removeItem(COOKIE_NAME);
        localStorage.removeItem("techperty_user");
      }
      setCachedUser(null);
      utils.auth.me.setData(undefined, null);
      utils.auth.me.invalidate();
      window.location.href = "/";
    }
  }, [logoutMutation, utils]);

  const activeUser = meQuery.data !== undefined ? meQuery.data : cachedUser;

  const state = useMemo(() => {
    return {
      user: activeUser ?? null,
      loading: meQuery.isLoading && !cachedUser,
      error: meQuery.error ?? logoutMutation.error ?? null,
      isAuthenticated: Boolean(activeUser),
    };
  }, [activeUser, meQuery.isLoading, cachedUser, meQuery.error, logoutMutation.error]);

  useEffect(() => {
    if (!redirectOnUnauthenticated) return;
    if (meQuery.isLoading || logoutMutation.isPending) return;
    if (state.user) return;
    if (typeof window === "undefined") return;
    if (redirectPath && window.location.pathname === redirectPath) return;

    if (redirectPath) {
      window.location.href = redirectPath;
    } else {
      startLogin();
    }
  }, [redirectOnUnauthenticated, redirectPath, logoutMutation.isPending, meQuery.isLoading, state.user]);

  return {
    ...state,
    refresh: () => meQuery.refetch(),
    logout,
  };
}
