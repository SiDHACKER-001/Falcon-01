import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { apiFetch } from "./api.js";

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("token") || "");
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(token));

  useEffect(() => {
    let cancelled = false;
    async function loadMe() {
      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const me = await apiFetch("/me", { token });
        if (!cancelled) setUser(me);
      } catch {
        if (!cancelled) {
          setToken("");
          setUser(null);
          localStorage.removeItem("token");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadMe();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const value = useMemo(
    () => ({
      token,
      user,
      loading,
      async login(email, password) {
        const res = await apiFetch("/auth/login", { body: { email, password } });
        setToken(res.token);
        localStorage.setItem("token", res.token);
        setUser(res.user);
        return res.user;
      },
      async registerVoter({ name, email, password }) {
        const res = await apiFetch("/auth/register", { body: { name, email, password } });
        setToken(res.token);
        localStorage.setItem("token", res.token);
        setUser(res.user);
        return res.user;
      },
      async logout() {
        if (token) {
          try {
            await apiFetch("/auth/logout", { token, method: "POST" });
          } catch {
            // ignore
          }
        }
        setToken("");
        setUser(null);
        localStorage.removeItem("token");
      },
    }),
    [token, user, loading]
  );

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

