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

function RowBlock({ first, last }: { first: boolean; last: boolean }) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: space.md, minHeight: 72, marginHorizontal: space.lg, paddingHorizontal: space.lg, backgroundColor: theme.card,
      borderTopLeftRadius: first ? radius.lg : 0, borderTopRightRadius: first ? radius.lg : 0, borderBottomLeftRadius: last ? radius.lg : 0, borderBottomRightRadius: last ? radius.lg : 0 }}>
      <Block style={{ width: 44, height: 44, borderRadius: 13 }} />
      <View style={{ flex: 1, gap: space.sm }}>
        <Block style={{ width: "70%", height: 15 }} />
        <Block style={{ width: "45%", height: 12 }} />
      </View>
      <Block style={{ width: 38, height: 14 }} />
    </View>
  );
}

export function ListSkeleton({ rows = 6 }: { rows?: number }) {
  return <Pulse style={{ paddingTop: space.sm }}>{Array.from({ length: rows }, (_, i) => <RowBlock key={i} first={i === 0} last={i === rows - 1} />)}</Pulse>;
}

export function DetailSkeleton() {
  return (
    <Pulse style={{ gap: space.md, paddingTop: space.lg }}>
      <View style={{ paddingHorizontal: space.lg, gap: space.md }}>
        <Block style={{ width: 80, height: 18 }} />
        <Block style={{ width: "85%", height: 28 }} />
        <Block style={{ height: 64, borderRadius: radius.md }} />
        <Block style={{ height: 200, borderRadius: radius.lg }} />
      </View>
    </Pulse>
  );
}
