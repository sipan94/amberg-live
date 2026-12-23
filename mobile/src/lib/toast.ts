/** Short messages at the bottom of the screen: `toast("Gespeichert")` from anywhere. */
import { useSyncExternalStore } from "react";

import { haptic } from "./haptics";

export type ToastData = { id: number; message: string; kind: "success" | "error" | "info"; action?: { label: string; onPress: () => void } };

let current: ToastData | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let nextId = 1;
const listeners = new Set<() => void>();

function set(value: ToastData | null) {
  current = value;
  listeners.forEach((l) => l());
}

export function hideToast() {
  clearTimeout(timer);
  set(null);
}

export function toast(message: string, { kind = "success", action }: Partial<Pick<ToastData, "kind" | "action">> = {}) {
  clearTimeout(timer);
  set({ id: nextId++, message, kind, action });
  if (kind === "success") haptic.success();
  if (kind === "error") haptic.error();
  timer = setTimeout(hideToast, action ? 6000 : 3500);
}

export function useToast() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => null,
  );
}
