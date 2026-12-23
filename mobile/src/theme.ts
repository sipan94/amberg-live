/**
 * Colours and type of the app: petrol green for the header and everything tappable, white blocks on
 * a cool light canvas, and the category colours at full strength on icon tiles and highlight cards.
 * The website uses the same values (tailwind.config.js) – change both together.
 */
import { useSyncExternalStore } from "react";
import { Appearance, Platform, useColorScheme } from "react-native";

import { load, save } from "./lib/storage";

const light = {
  dark: false,
  bg: "#f3f6f5",
  card: "#ffffff",
  cardBorder: "#e5ecea", // dividing lines inside white blocks
  fieldBorder: "#cbd7d4", // input fields
  fill: "#dfe8e6", // segmented switch
  raised: "#ffffff", // active part of the switch
  text: "#10201e",
  textSoft: "#334744",
  textMuted: "#566865", // ≥ 4.5:1 on bg
  textFaint: "#9fb0ac", // arrows, past days – never for information
  accent: "#0e7c70",
  onAccent: "#ffffff",
  accentText: "#0b6a60",
  hero: "#0b5f56", // header of the start screen, white text on top
  onHeroMuted: "#bfe3dc",
  now: "#c2362b",
  heart: "#e5484d",
  chipBg: "#ffffff",
  chipActiveBg: "#d9f0eb",
  chipActiveBorder: "#0e7c70",
  tabBar: "#ffffff",
  skeleton: "#dfe8e6",
  danger: "#b42328",
  dangerBg: "#fdebec",
  success: "#1f7a4d",
  successBg: "#e3f4ea",
};

const dark: typeof light = {
  dark: true,
  bg: "#0c1413",
  card: "#16211f",
  cardBorder: "#243330",
  fieldBorder: "#35504b",
  fill: "#1f2d2a",
  raised: "#35504b",
  text: "#eef5f3",
  textSoft: "#cbdad6",
  textMuted: "#93a8a3",
  textFaint: "#566b66",
  accent: "#128273",
  onAccent: "#ffffff",
  accentText: "#6fd6c5",
  hero: "#0d3b36",
  onHeroMuted: "#a5d3ca",
  now: "#ff9a8f",
  heart: "#ff6b70",
  chipBg: "#16211f",
  chipActiveBg: "#143d37",
  chipActiveBorder: "#2fae9c",
  tabBar: "#111b19",
  skeleton: "#1f2d2a",
  danger: "#ff9a9d",
  dangerBg: "#3a1f24",
  success: "#7ed3a4",
  successBg: "#17342a",
};

export type Theme = typeof light;

// ---- light / dark: follows the phone, unless the user picked one under Konto ----

export type ThemeMode = "system" | "light" | "dark";
const MODE_KEY = "theme.mode";
let mode: ThemeMode = "system";
const listeners = new Set<() => void>();

function applyMode(next: ThemeMode) {
  mode = next;
  // Also switches native parts: keyboard, dialogs, date picker.
  if (Platform.OS !== "web") Appearance.setColorScheme(next === "system" ? "unspecified" : next);
  listeners.forEach((l) => l());
}

export function setThemeMode(next: ThemeMode) {
  applyMode(next);
  void save(MODE_KEY, next);
}

/** Read once at start, before the splash screen goes away. */
export const loadThemeMode = () => load<ThemeMode>(MODE_KEY, "system").then((m) => m !== "system" && applyMode(m));

export function useThemeMode(): ThemeMode {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => mode,
    () => mode,
  );
}

export function useTheme(): Theme {
  const system = useColorScheme();
  const chosen = useThemeMode();
  return (chosen === "system" ? system : chosen) === "dark" ? dark : light;
}

/** Headings: Bricolage Grotesque, bundled with the app. Never add fontWeight to these. */
export const display = { semibold: "BricolageGrotesque_600SemiBold", bold: "BricolageGrotesque_700Bold" } as const;

/** Everything else: the phone's own typeface (San Francisco / Roboto) in four weights. */
export const font = { regular: "400", medium: "500", semibold: "600", bold: "700" } as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 8, md: 12, lg: 16, pill: 999 };

