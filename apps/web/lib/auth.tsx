"use client";

import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, ApiError, getToken, setToken as persistToken } from "./api";
import { refreshSocketAuth } from "./socket";
import type { User } from "./types";

interface AuthState {
  user: User | null;
  token: string | null;
  loading: boolean;
  refresh: () => Promise<void>;
  loginWithPassword: (email: string, password: string) => Promise<void>;
  signup: (input: { email: string; username: string; password?: string }) => Promise<void>;
  requestOtp: (email: string) => Promise<void>;
  verifyOtp: (email: string, code: string, purpose?: "login" | "verify") => Promise<void>;
  logout: () => void;
  setUser: (u: User | null) => void;
}

const AuthCtx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setTokenState] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const setSessionToken = useCallback((t: string | null) => {
    persistToken(t);
    setTokenState(t);
    refreshSocketAuth();
  }, []);

  const refresh = useCallback(async () => {
    const t = getToken();
    setTokenState(t);
    if (!t) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await api<{ user: User }>("/api/auth/me", { auth: "always" });
      setUser(data.user);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        persistToken(null);
        setTokenState(null);
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const loginWithPassword = useCallback(
    async (email: string, password: string) => {
      const data = await api<{ token: string; user: User }>("/api/auth/login", {
        method: "POST",
        body: { email, password },
        auth: "none",
      });
      setSessionToken(data.token);
      setUser(data.user);
    },
    [setSessionToken]
  );

  const signup = useCallback(
    async (input: { email: string; username: string; password?: string }) => {
      await api("/api/auth/signup", { method: "POST", body: input, auth: "none" });
    },
    []
  );

  const requestOtp = useCallback(async (email: string) => {
    await api("/api/auth/otp/request", { method: "POST", body: { email }, auth: "none" });
  }, []);

  const verifyOtp = useCallback(
    async (email: string, code: string, purpose: "login" | "verify" = "login") => {
      const data = await api<{ token: string; user: User }>("/api/auth/otp/verify", {
        method: "POST",
        body: { email, code, purpose },
        auth: "none",
      });
      setSessionToken(data.token);
      setUser(data.user);
    },
    [setSessionToken]
  );

  const logout = useCallback(() => {
    setSessionToken(null);
    setUser(null);
  }, [setSessionToken]);

  const value = useMemo<AuthState>(
    () => ({
      user,
      token,
      loading,
      refresh,
      loginWithPassword,
      signup,
      requestOtp,
      verifyOtp,
      logout,
      setUser,
    }),
    [user, token, loading, refresh, loginWithPassword, signup, requestOtp, verifyOtp, logout]
  );

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("useAuth must be inside <AuthProvider>");
  return ctx;
}
