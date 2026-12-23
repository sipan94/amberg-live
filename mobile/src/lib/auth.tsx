/**
 * Login state. The token lives in the phone's secure storage (iOS Keychain / Android Keystore),
 * never in plain app storage. If the server rejects it (password changed, account blocked,
 * expired after 90 days), the app logs out by itself.
 *
 * The app never waits for the server at start: the last known user is stored next to the token
 * and shown at once, then checked in the background. So it opens fast, and stays logged in offline.
 */
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { api, getAuthToken, setAuthToken, setUnauthorizedHandler } from "./api";
import { clearPrivateData } from "./query";
import type { User } from "./types";

const TOKEN_KEY = "amberg_live_token";
const USER_KEY = "amberg_live_user";

type AuthState = {
  ready: boolean; // false only while the phone's own storage is being read
  user: User | null;
  login: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

// SecureStore has no web version; the web preview just keeps the login in memory.
// Reading can fail (e.g. after restoring a backup on a new phone) – then the user simply logs in again.
const web = Platform.OS === "web";
const store = {
  get: (key: string) => (web ? Promise.resolve(null) : SecureStore.getItemAsync(key).catch(() => null)),
  set: (key: string, v: string) => (web ? Promise.resolve() : SecureStore.setItemAsync(key, v).catch(() => undefined)),
  clear: async () => {
    if (web) return;
    await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => undefined);
    await SecureStore.deleteItemAsync(USER_KEY).catch(() => undefined);
  },
};

function parseUser(raw: string | null): User | null {
  try {
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const remember = useCallback((next: User) => {
    setUser(next);
    void store.set(USER_KEY, JSON.stringify(next));
  }, []);

  /** Asks the server who is logged in; ignored if the user logged out in the meantime. */
  const refresh = useCallback(async () => {
    const token = getAuthToken();
    if (!token) return;
    const next = await api<User>("/auth/me");
    if (getAuthToken() === token) remember(next);
  }, [remember]);

  const forget = useCallback(async () => {
    setAuthToken(null);
    setUser(null);
    clearPrivateData();
    await store.clear();
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => void forget());
    (async () => {
      const [token, cached] = await Promise.all([store.get(TOKEN_KEY), store.get(USER_KEY)]);
      if (token) {
        setAuthToken(token);
        setUser(parseUser(cached));
      }
      setReady(true);
      // 401 → the handler above logs out. Offline → keep the login, checked again later.
      await refresh().catch(() => undefined);
    })();
    return () => setUnauthorizedHandler(null);
  }, [forget, refresh]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api<{ token: string; user: User }>("/auth/login", {
      method: "POST",
      body: { email, password, device: `${Platform.OS} app` },
    });
    clearPrivateData(); // nothing from a previous account
    setAuthToken(res.token);
    await store.set(TOKEN_KEY, res.token);
    remember(res.user);
    return res.user;
  }, [remember]);

  const logout = useCallback(async () => {
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {
      // Already invalid or offline – forget it locally anyway.
    }
    await forget();
  }, [forget]);

  const value = useMemo(() => ({ ready, user, login, logout, refresh }), [ready, user, login, logout, refresh]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth outside AuthProvider");
  return ctx;
}
