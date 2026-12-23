import { Pressable, Text, View } from "react-native";
import Animated, { FadeInDown, FadeOutDown, ReduceMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { hideToast, useToast } from "@/lib/toast";
import { font, gold, radius, space, stone } from "@/theme";
import { Icon } from "./ui";

const ENTER = FadeInDown.duration(250).reduceMotion(ReduceMotion.System);
const EXIT = FadeOutDown.duration(180).reduceMotion(ReduceMotion.System);

/** Rendered once in the root layout, above the tab bar. */
export function ToastHost() {
  const insets = useSafeAreaInsets();
  const data = useToast();
  if (!data) return null;
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: space.lg, right: space.lg, bottom: insets.bottom + 64, alignItems: "center" }}>
      <Animated.View
        key={data.id}
        entering={ENTER}
        exiting={EXIT}
        accessibilityLiveRegion="polite"
        accessibilityRole="alert"
        style={{
          flexDirection: "row", alignItems: "center", gap: space.md, maxWidth: 520, paddingLeft: space.lg, paddingRight: space.sm,
          minHeight: 48, borderRadius: radius.lg, backgroundColor: stone[800], borderWidth: 1, borderColor: "rgba(255,255,255,0.12)",
          shadowColor: "#000", shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 6,
        }}
      >
        <Icon name={data.kind === "error" ? "alert-circle" : data.kind === "info" ? "info" : "check-circle"} size={18} color={data.kind === "error" ? "#fda29b" : gold[300]} />
        <Text maxFontSizeMultiplier={1.4} style={{ flexShrink: 1, color: "#ffffff", fontFamily: font.medium, fontSize: 15, lineHeight: 20, paddingVertical: space.md }}>{data.message}</Text>
        {data.action ? (
          <Pressable
            onPress={() => {
              data.action?.onPress();
              hideToast();
            }}
            accessibilityRole="button"
            style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: space.md }}
          >
            <Text style={{ color: gold[300], fontFamily: font.semibold, fontSize: 15 }}>{data.action.label}</Text>
          </Pressable>
        ) : <View style={{ width: space.sm }} />}
      </Animated.View>
    </View>
  );
}
