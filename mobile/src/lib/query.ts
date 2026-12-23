/**
 * Data loading for the whole app: caching, offline copies, refresh when the app comes back.
 * Public data (events, offers, places) is kept on the phone for a week, so the app opens
 * instantly and still works without a connection. Account and admin data is never stored.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { focusManager, onlineManager, QueryClient } from "@tanstack/react-query";
import Constants from "expo-constants";
import * as Network from "expo-network";
import { useCallback, useState } from "react";
import { AppState, Platform } from "react-native";

import { ApiError } from "./api";

const WEEK = 7 * 24 * 60 * 60_000;
const PUBLIC = new Set(["home", "meta", "events", "event", "calendar", "offers", "offer", "organizations", "organization", "favorites"]);

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: WEEK,
      // Always try: otherwise a query started offline would wait silently instead of showing an error.
      networkMode: "always",
      refetchOnReconnect: true,
      // "Not found" or "not allowed" won't change on a second try.
      retry: (count, e) => count < 1 && !(e instanceof ApiError && e.status >= 400 && e.status < 500),
    },
    mutations: { networkMode: "always" },
  },
});

export const persistOptions = {
  persister: createAsyncStoragePersister({ storage: AsyncStorage, key: "cache.v1", throttleTime: 2000 }),
  maxAge: WEEK,
  buster: Constants.expoConfig?.version ?? "1",
  dehydrateOptions: {
    shouldDehydrateQuery: (q: { queryKey: readonly unknown[]; state: { status: string; data: unknown } }) =>
      PUBLIC.has(String(q.queryKey[0])) && q.state.data !== undefined && q.state.status === "success",
  },
};

/** Removes everything that belongs to an account (after logout, before another login). */
export function clearPrivateData() {
  queryClient.removeQueries({ predicate: (q) => !PUBLIC.has(String(q.queryKey[0])) });
}

if (Platform.OS !== "web") {
  // Coming back to the app refreshes data older than a minute.
  AppState.addEventListener("change", (state) => focusManager.setFocused(state === "active"));
  onlineManager.setEventListener((setOnline) => {
    const sub = Network.addNetworkStateListener((s) => setOnline(s.isConnected !== false));
    return () => sub.remove();
  });
}

/** Pull to refresh: the spinner shows only for the user's own pull, not for background updates. */
export function usePull(refetch: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void refetch().finally(() => setRefreshing(false));
  }, [refetch]);
  return { refreshing, onRefresh };
}
