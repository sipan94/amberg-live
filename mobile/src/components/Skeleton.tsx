/** Grey shapes in the layout of the coming content – calmer than a spinner on an empty screen. */
import { View, ViewStyle } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";

import { t } from "@/i18n/de";
import { radius, space, useTheme } from "@/theme";

function Block({ style }: { style: ViewStyle }) {
  const theme = useTheme();
  return <View style={[{ backgroundColor: theme.skeleton, borderRadius: radius.sm }, style]} />;
}

function Pulse({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  const reduced = useReducedMotion();
  return (
    <Animated.View
      accessible
      accessibilityLabel={t.common.loading}
      style={[style, reduced ? null : {
        animationName: { from: { opacity: 1 }, to: { opacity: 0.5 } },
        animationDuration: "900ms",
        animationIterationCount: "infinite",
        animationDirection: "alternate",
        animationTimingFunction: "ease-in-out",
      }]}
    >
      {children}
    </Animated.View>
  );
}

function RowBlock() {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: "row", marginHorizontal: space.lg, borderRadius: radius.lg, overflow: "hidden", backgroundColor: theme.card }}>
      <Block style={{ width: 96, height: 104, borderRadius: 0 }} />
      <View style={{ flex: 1, padding: space.md, gap: space.sm, justifyContent: "center" }}>
        <Block style={{ width: "45%", height: 11 }} />
        <Block style={{ width: "85%", height: 16 }} />
        <Block style={{ width: "60%", height: 12 }} />
      </View>
    </View>
  );
}

export function ListSkeleton({ rows = 6 }: { rows?: number }) {
  return <Pulse style={{ gap: space.sm, paddingTop: space.sm }}>{Array.from({ length: rows }, (_, i) => <RowBlock key={i} />)}</Pulse>;
}

export function HomeSkeleton() {
  const theme = useTheme();
  return (
    <Pulse style={{ gap: space.lg, paddingTop: space.xl }}>
      <Block style={{ width: 90, height: 20, marginLeft: space.lg }} />
      <RowBlock />
      <Block style={{ width: 160, height: 20, marginLeft: space.lg }} />
      <View style={{ flexDirection: "row", gap: space.md, paddingLeft: space.lg, overflow: "hidden" }}>
        {[0, 1].map((i) => (
          <View key={i} style={{ width: 270, borderRadius: radius.lg, overflow: "hidden", backgroundColor: theme.card }}>
            <Block style={{ height: 135, borderRadius: 0 }} />
            <View style={{ padding: space.md, gap: space.sm }}>
              <Block style={{ width: "50%", height: 11 }} />
              <Block style={{ width: "85%", height: 17 }} />
            </View>
          </View>
        ))}
      </View>
    </Pulse>
  );
}

export function DetailSkeleton() {
  return (
    <Pulse style={{ gap: space.md }}>
      <Block style={{ height: 230, borderRadius: 0 }} />
      <View style={{ paddingHorizontal: space.lg, gap: space.md }}>
        <Block style={{ width: 80, height: 18 }} />
        <Block style={{ width: "85%", height: 28 }} />
        <Block style={{ height: 64, borderRadius: radius.md }} />
        <Block style={{ height: 200, borderRadius: radius.lg }} />
      </View>
    </Pulse>
  );
}
