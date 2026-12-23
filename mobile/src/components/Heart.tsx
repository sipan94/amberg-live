/** Heart for the Merkliste. A small pop when something is saved – nothing when it is removed. */
import { FontAwesome } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";

import { t } from "@/i18n/de";
import { useTheme } from "@/theme";

export function HeartIcon({ filled, size = 20 }: { filled: boolean; size?: number }) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const [before, setBefore] = useState(filled);
  const [popped, setPopped] = useState(false);
  if (before !== filled) {
    setBefore(filled);
    setPopped(filled);
  }
  return (
    <Animated.View
      key={popped ? "pop" : "rest"}
      style={popped && !reduced ? {
        animationName: { "0%": { transform: [{ scale: 0.9 }] }, "45%": { transform: [{ scale: 1.22 }] }, "100%": { transform: [{ scale: 1 }] } },
        animationDuration: "260ms",
        animationTimingFunction: "ease-out",
      } : undefined}
    >
      <FontAwesome name={filled ? "heart" : "heart-o"} size={size} color={filled ? theme.accent : theme.text} />
    </Animated.View>
  );
}

export function HeartButton({ saved, onPress }: { saved: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={6} accessibilityRole="button" accessibilityState={{ selected: saved }}
      accessibilityLabel={saved ? t.favorites.remove : t.favorites.add}
      style={{ width: 40, height: 40, alignItems: "center", justifyContent: "center" }}>
      <HeartIcon filled={saved} />
    </Pressable>
  );
}
