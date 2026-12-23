/** Days to swipe through, one week per page – on the coloured header. A dot marks days with events. */
import { useRef } from "react";
import { Pressable, ScrollView, ScrollViewInstance, Text, useWindowDimensions, View } from "react-native";

import { t } from "@/i18n/de";
import { haptic } from "@/lib/haptics";
import { addDays, weekdayIndex } from "@/lib/time";
import { display, font, radius, space, useTheme } from "@/theme";

export const WEEKS = 5;

export function WeekStrip({ today, selected, onSelect, hasEvents }: {
  today: string; selected: string; onSelect: (day: string) => void; hasEvents: (day: string) => boolean;
}) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const scroll = useRef<ScrollViewInstance>(null);
  const monday = addDays(today, -weekdayIndex(today));

  return (
    <ScrollView ref={scroll} horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
      {Array.from({ length: WEEKS }, (_, week) => (
        <View key={week} style={{ width, flexDirection: "row", paddingHorizontal: space.sm }}>
          {t.weekdaysShort.map((label, i) => {
            const day = addDays(monday, week * 7 + i);
            const past = day < today;
            const active = day === selected;
            const color = active ? theme.hero : "#ffffff";
            return (
              <Pressable
                key={day}
                disabled={past}
                onPress={() => {
                  haptic.select();
                  onSelect(day);
                }}
                accessibilityRole="button"
                accessibilityLabel={dayTitle(day, today)}
                accessibilityState={{ selected: active, disabled: past }}
                style={{ flex: 1, alignItems: "center" }}
              >
                <View style={{ width: 44, paddingVertical: 8, borderRadius: radius.md + 2, alignItems: "center", gap: 3, backgroundColor: active ? "#ffffff" : "transparent", opacity: past ? 0.45 : 1 }}>
                  <Text maxFontSizeMultiplier={1.2} style={{ fontSize: 13, fontWeight: font.medium, color: active ? theme.hero : theme.onHeroMuted }}>{label}</Text>
                  <Text maxFontSizeMultiplier={1.2} style={{ fontSize: 20, lineHeight: 25, fontFamily: active || day === today ? display.bold : display.semibold, color, textDecorationLine: !active && day === today ? "underline" : "none" }}>{Number(day.slice(8))}</Text>
                  <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: !past && hasEvents(day) ? (active ? theme.hero : "#ffb27d") : "transparent" }} />
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </ScrollView>
  );
}

/** "Heute", "Morgen" or "Samstag, 26. Dezember". */
export function dayTitle(day: string, today: string): string {
  if (day === today) return t.common.today;
  if (day === addDays(today, 1)) return t.common.tomorrow;
  return `${t.weekdays[weekdayIndex(day)]}, ${Number(day.slice(8))}. ${t.months[Number(day.slice(5, 7)) - 1]}`;
}
