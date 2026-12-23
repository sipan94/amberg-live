/**
 * Merkliste: saved events, stored only on this phone (like localStorage on the website).
 * Optional reminders are local notifications scheduled by the phone – no server, no push token.
 *
 * Saved events are compared with the server now and then: if a date moved, the reminder moves
 * with it; a weekly event gets a reminder for its next date.
 */
import { useQuery } from "@tanstack/react-query";
import * as Notifications from "expo-notifications";
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Linking, Platform } from "react-native";

import { t } from "@/i18n/de";
import { api } from "./api";
import { haptic } from "./haptics";
import { load, save } from "./storage";
import { reminderTime } from "./time";
import { toast } from "./toast";
import type { Occurrence } from "./types";

const KEY = "favorites.v1";
const REMINDER_KEY = "favorites.reminders";
const CHANNEL = "reminders";

export type Favorite = { slug: string; title: string; start: string; when: string; notificationId?: string };
export type FavoriteEvent = Occurrence & { past: boolean };

type FavoritesState = {
  items: Favorite[];
  isFavorite: (slug: string) => boolean;
  toggle: (fav: Omit<Favorite, "notificationId">) => Promise<void>;
  remove: (slugs: string[]) => Promise<void>;
  remindersOn: boolean;
  setRemindersOn: (on: boolean) => Promise<void>;
};

const FavoritesContext = createContext<FavoritesState | null>(null);
const canNotify = Platform.OS !== "web";

if (canNotify) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

/** Current data of the saved events. Shared by the provider (reminders) and the Merkliste screen. */
export function useFavoriteEvents(slugs: string[]) {
  const sorted = [...slugs].sort();
  return useQuery({
    queryKey: ["favorites", sorted],
    queryFn: ({ signal }) => api<{ items: FavoriteEvent[] }>("/favorites", { method: "POST", body: { slugs: sorted }, signal }),
    enabled: sorted.length > 0,
    staleTime: 10 * 60_000,
  });
}

async function askPermission(): Promise<boolean> {
  if (!canNotify) return false;
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: t.favorites.channel,
      // eslint-disable-next-line import/namespace -- an enum, exists at runtime
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true } });
  return asked.granted;
}

async function schedule(fav: Favorite): Promise<string | undefined> {
  const at = reminderTime(fav.start);
  if (!canNotify || at === null) return undefined;
  try {
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: t.favorites.reminderTitle,
        body: t.favorites.reminderBody(fav.title, fav.when),
        data: { url: `/events/${fav.slug}` },
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(at), channelId: CHANNEL },
    });
  } catch {
    return undefined;
  }
}

async function cancel(fav: Favorite) {
  if (canNotify && fav.notificationId) {
    await Notifications.cancelScheduledNotificationAsync(fav.notificationId).catch(() => undefined);
  }
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Favorite[]>([]);
  const [remindersOn, setReminders] = useState(false);
  const [loaded, setLoaded] = useState(false);
  // Latest values for the async steps below (state in a closure would be out of date).
  const itemsRef = useRef<Favorite[]>([]);
  const onRef = useRef(false);
  const toggleRef = useRef<FavoritesState["toggle"]>(async () => undefined); // for "undo" inside toggle itself

  const persist = useCallback((next: Favorite[]) => {
    itemsRef.current = next;
    setItems(next);
    void save(KEY, next);
  }, []);

  useEffect(() => {
    (async () => {
      const [stored, on] = await Promise.all([load<Favorite[]>(KEY, []), load<boolean>(REMINDER_KEY, false)]);
      // Something saved while loading stays.
      itemsRef.current = [...stored, ...itemsRef.current.filter((f) => !stored.some((s) => s.slug === f.slug))];
      onRef.current = on;
      setItems(itemsRef.current);
      setReminders(on);
      setLoaded(true);
    })();
  }, []);

  // Bring stored dates and reminders in line with the server.
  const fresh = useFavoriteEvents(loaded ? items.map((f) => f.slug) : []).data;
  useEffect(() => {
    if (!fresh) return;
    (async () => {
      for (const e of fresh.items) {
        const old = itemsRef.current.find((f) => f.slug === e.slug);
        if (!old || (old.start === e.start && old.title === e.title && old.when === e.when)) continue;
        await cancel(old);
        const next: Favorite = { slug: e.slug, title: e.title, start: e.start, when: e.when };
        if (onRef.current) next.notificationId = await schedule(next);
        if (itemsRef.current.some((f) => f.slug === e.slug)) persist(itemsRef.current.map((f) => (f.slug === e.slug ? next : f)));
        else await cancel(next); // removed in the meantime
      }
    })();
  }, [fresh, persist]);

  const setRemindersOn = useCallback(async (on: boolean) => {
    if (on && !(await askPermission())) {
      if (canNotify) {
        Alert.alert(t.favorites.remindersOn, t.errors.notifications, [
          { text: t.forms.cancel, style: "cancel" },
          { text: t.common.settings, onPress: () => void Linking.openSettings() },
        ]);
      } else {
        toast(t.errors.notificationsWeb, { kind: "info" });
      }
      return;
    }
    onRef.current = on;
    setReminders(on);
    void save(REMINDER_KEY, on);
    // Re-plan reminders for everything already saved.
    const planned = new Map<string, string | undefined>();
    for (const fav of itemsRef.current) {
      await cancel(fav);
      planned.set(fav.slug, on ? await schedule(fav) : undefined);
    }
    persist(itemsRef.current.map((f) => (planned.has(f.slug) ? { ...f, notificationId: planned.get(f.slug) } : f)));
    if (on) toast(t.favorites.remindersEnabled);
  }, [persist]);

  const remove = useCallback(async (slugs: string[]) => {
    const gone = itemsRef.current.filter((f) => slugs.includes(f.slug));
    persist(itemsRef.current.filter((f) => !slugs.includes(f.slug)));
    for (const fav of gone) await cancel(fav);
  }, [persist]);

  const toggle = useCallback(async (fav: Omit<Favorite, "notificationId">) => {
    haptic.light();
    const { slug, title, start, when } = fav;
    if (itemsRef.current.some((f) => f.slug === slug)) {
      await remove([slug]);
      toast(t.favorites.removed, { kind: "info", action: { label: t.common.undo, onPress: () => void toggleRef.current(fav) } });
      return;
    }
    const entry: Favorite = { slug, title, start, when };
    persist([...itemsRef.current, entry]); // show it at once, the reminder follows
    const remindable = reminderTime(start) !== null;
    if (onRef.current) {
      const id = await schedule(entry);
      if (itemsRef.current.some((f) => f.slug === slug)) persist(itemsRef.current.map((f) => (f.slug === slug ? { ...f, notificationId: id } : f)));
      else await cancel({ ...entry, notificationId: id });
      toast(id ? t.favorites.savedWithReminder : t.favorites.savedToast);
    } else {
      toast(t.favorites.savedToast, canNotify && remindable
        ? { action: { label: t.favorites.remindMe, onPress: () => void setRemindersOn(true) } }
        : {});
    }
  }, [persist, remove, setRemindersOn]);
  useEffect(() => {
    toggleRef.current = toggle;
  }, [toggle]);

  const value = useMemo<FavoritesState>(() => {
    const slugs = new Set(items.map((f) => f.slug));
    return { items, isFavorite: (slug) => slugs.has(slug), toggle, remove, remindersOn, setRemindersOn };
  }, [items, toggle, remove, remindersOn, setRemindersOn]);

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites(): FavoritesState {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error("useFavorites outside FavoritesProvider");
  return ctx;
}
