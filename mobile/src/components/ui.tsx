/** Small building blocks shared by all screens. */
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { ComponentProps, ReactNode, useState } from "react";
import { ActivityIndicator, Pressable, PressableProps, StyleSheet, StyleProp, Text, TextProps, View, ViewStyle } from "react-native";
import Animated from "react-native-reanimated";

import { t } from "@/i18n/de";
import { ApiError } from "@/lib/api";
import type { Tone } from "@/lib/color";
import { display, font, radius, space, Theme, useTheme } from "@/theme";

type IconName = ComponentProps<typeof Feather>["name"];

/** Category icon names from the website (forms/admin.py CATEGORY_ICONS) → Feather icons. */
const CATEGORY_ICONS: Record<string, IconName> = {
  music: "music", family: "users", sport: "activity", food: "coffee", culture: "book-open",
  market: "shopping-bag", club: "flag", other: "grid", star: "star", heart: "heart",
  calendar: "calendar", tag: "tag", store: "shopping-cart", globe: "globe",
};

export function categoryIcon(name?: string | null): IconName {
  return (name && CATEGORY_ICONS[name]) || "grid";
}

export function Icon({ name, size = 18, color }: { name: IconName; size?: number; color?: string }) {
  const theme = useTheme();
  return <Feather name={name} size={size} color={color ?? theme.text} />;
}

type Variant = "title" | "heading" | "row" | "body" | "small" | "label";

export function AppText({ variant = "body", muted, style, ...rest }: TextProps & { variant?: Variant; muted?: boolean }) {
  const theme = useTheme();
  return (
    <Text
      {...rest}
      maxFontSizeMultiplier={1.6}
      style={[textStyles[variant], { color: muted ? theme.textMuted : theme.text }, style]}
    />
  );
}

const textStyles = StyleSheet.create({
  title: { fontFamily: display.bold, fontSize: 32, lineHeight: 37, letterSpacing: -0.6 },
  heading: { fontFamily: display.semibold, fontSize: 21, lineHeight: 26, letterSpacing: -0.3 },
  row: { fontFamily: display.semibold, fontSize: 17, lineHeight: 22 },
  body: { fontWeight: font.regular, fontSize: 16, lineHeight: 23 },
  small: { fontWeight: font.regular, fontSize: 14, lineHeight: 19 },
  label: { fontWeight: font.medium, fontSize: 12, lineHeight: 16 },
});

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Gives way slightly under the finger. Used by every card and button. */
export function PressableScale({ style, to = 0.98, ...rest }: Omit<PressableProps, "style"> & { style?: StyleProp<ViewStyle>; to?: number }) {
  const [pressed, setPressed] = useState(false);
  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(e) => { setPressed(true); rest.onPressIn?.(e); }}
      onPressOut={(e) => { setPressed(false); rest.onPressOut?.(e); }}
      style={[
        style,
        { transform: [{ scale: pressed ? to : 1 }], transitionProperty: "transform", transitionDuration: "120ms", transitionTimingFunction: "ease-out" },
      ]}
    />
  );
}

export function Card({ children, style, onPress, label }: {
  children: ReactNode; style?: ViewStyle; onPress?: () => void; label?: string;
}) {
  const theme = useTheme();
  const base = [cardStyle(theme), style];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <PressableScale onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={base}>
      {children}
    </PressableScale>
  );
}

function cardStyle(theme: Theme): ViewStyle {
  return { backgroundColor: theme.card, borderRadius: radius.lg, overflow: "hidden" };
}

/** A tappable row inside a white block: tints while pressed, no shrinking (that would open gaps). */
export function PressableRow({ style, ...rest }: Omit<PressableProps, "style"> & { style?: ViewStyle }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      {...rest}
      style={({ pressed }) => [
        { flexDirection: "row", alignItems: "center", paddingHorizontal: space.lg, paddingVertical: space.md },
        style,
        pressed && { backgroundColor: theme.cardBorder },
      ]}
    />
  );
}

type BadgeKind = "tip" | "premium" | "neutral" | "now" | "danger";

export function Badge({ kind, children }: { kind: BadgeKind; children: ReactNode }) {
  const theme = useTheme();
  const colors: Record<BadgeKind, { bg: string; fg: string }> = theme.dark
    ? { tip: { bg: "#3a2f12", fg: "#ffd479" }, premium: { bg: "#143d37", fg: "#b5e2d9" },
        neutral: { bg: "#1f2d2a", fg: "#cbdad6" }, now: { bg: "#17342a", fg: "#7ed3a4" }, danger: { bg: "#3a1f24", fg: "#ff9a9d" } }
    : { tip: { bg: "#fff0cc", fg: "#6b4700" }, premium: { bg: "#d9f0eb", fg: "#0b4f48" },
        neutral: { bg: "#eaf0ee", fg: "#334744" }, now: { bg: "#e3f4ea", fg: "#17613c" }, danger: { bg: "#fdebec", fg: "#a11d24" } };
  const c = colors[kind];
  return (
    <View style={{ backgroundColor: c.bg, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 }}>
      <Text style={{ color: c.fg, fontWeight: font.medium, fontSize: 12, lineHeight: 16 }}>{children}</Text>
    </View>
  );
}

export function Section({ title, action, onAction, children }: {
  title: string; action?: string; onAction?: () => void; children: ReactNode;
}) {
  const theme = useTheme();
  return (
    <View style={{ marginTop: space.xl }}>
      <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginBottom: space.md, paddingHorizontal: space.lg }}>
        <AppText variant="heading" accessibilityRole="header">{title}</AppText>
        {action && onAction ? (
          <Pressable onPress={onAction} hitSlop={12} accessibilityRole="link">
            <Text style={{ color: theme.accentText, fontWeight: font.medium, fontSize: 15 }}>{action}</Text>
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}

export function Loading() {
  const theme = useTheme();
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: space.xxl }}>
      <ActivityIndicator color={theme.accentText} accessibilityLabel={t.common.loading} />
    </View>
  );
}

/**
 * Full-screen problem. The picture and text follow the reason: no connection, not found, or
 * something else – "not found" with a no-Wi-Fi icon would send people looking for the wrong cause.
 */
export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const status = error instanceof ApiError ? error.status : -1;
  const message = error instanceof ApiError ? error.message : t.errors.generic;
  const missing = status === 404;
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: space.xxl, gap: space.md }}>
      <Icon name={status === 0 ? "wifi-off" : missing ? "search" : "alert-circle"} size={30} />
      <AppText style={{ textAlign: "center", maxWidth: 320, marginBottom: space.sm }}>{missing ? t.errors.notFound : message}</AppText>
      {status === 401 ? <Button title={t.auth.login} onPress={() => router.push("/login")} />
        : missing ? <Button kind="secondary" title={t.common.toStart} onPress={() => router.navigate("/")} />
        : onRetry ? <Button title={t.common.retry} onPress={onRetry} /> : null}
    </View>
  );
}

/** Nothing to show – says why and offers the next step. */
export function EmptyState({ icon, text, action, onAction }: { icon: IconName; text: string; action?: string; onAction?: () => void }) {
  const theme = useTheme();
  return (
    <View style={{ alignItems: "center", gap: space.md, paddingHorizontal: space.xxl, paddingVertical: space.xxl * 1.5 }}>
      <Icon name={icon} size={28} color={theme.textMuted} />
      <AppText muted style={{ textAlign: "center", maxWidth: 320 }}>{text}</AppText>
      {action && onAction ? <Button kind="secondary" title={action} onPress={onAction} /> : null}
    </View>
  );
}

export function Button({ title, label, onPress, kind = "primary", disabled, loading }: {
  title: string; label?: string; onPress: () => void; kind?: "primary" | "secondary"; disabled?: boolean; loading?: boolean;
}) {
  const theme = useTheme();
  const primary = kind === "primary";
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || loading }}
      style={{
        backgroundColor: primary ? theme.accent : theme.chipActiveBg,
        borderColor: primary ? theme.accent : theme.chipActiveBg,
        borderWidth: 1,
        borderRadius: radius.md,
        paddingVertical: 12,
        paddingHorizontal: 20,
        alignItems: "center",
        minHeight: 48,
        justifyContent: "center",
        opacity: disabled ? 0.5 : 1,
      }}
    >
      {loading ? (
        <ActivityIndicator color={primary ? theme.onAccent : theme.accentText} />
      ) : (
        <Text style={{ color: primary ? theme.onAccent : theme.accentText, fontWeight: font.semibold, fontSize: 16 }}>{title}</Text>
      )}
    </PressableScale>
  );
}

/** Moderation status from the server: pending (gold), approved (green), rejected (red). */
export function StatusBadge({ status, label }: { status: string; label: string }) {
  const kind: BadgeKind = status === "approved" ? "now" : status === "rejected" ? "danger" : "tip";
  return <Badge kind={kind}>{label}</Badge>;
}

/** Category icon on its colour – what makes a list recognisable at a glance. */
export function IconTile({ icon, tone, size = 44 }: { icon: IconName; tone: Tone; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.3, alignItems: "center", justifyContent: "center", backgroundColor: tone.bg }}>
      <Icon name={icon} size={Math.round(size * 0.48)} color={tone.ink} />
    </View>
  );
}
