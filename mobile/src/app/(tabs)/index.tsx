/** Start screen: day strip, highlights, categories, then everything from the chosen day on. */
import { useQueries, useQuery } from "@tanstack/react-query";
import { router, useIsFocused, useScrollToTop } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useRef, useState } from "react";
import { Pressable, RefreshControl, ScrollView, ScrollViewInstance, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EventGroup, HighlightCard, OfferGroup } from "@/components/cards";
import { ListSkeleton } from "@/components/Skeleton";
import { AppText, Button, Card, categoryIcon, ErrorState, Icon, IconTile, PressableScale, Section } from "@/components/ui";
import { dayTitle, WEEKS, WeekStrip } from "@/components/WeekStrip";
import { t } from "@/i18n/de";
import { api } from "@/lib/api";
import { tileTone } from "@/lib/color";
import { useFavorites } from "@/lib/favorites";
import { usePull } from "@/lib/query";
import { addDays, berlinDate, weekdayIndex } from "@/lib/time";
import type { CalendarData, HomeData, Meta, Occurrence } from "@/lib/types";
import { font, space, useTheme } from "@/theme";

const DAYS_SHOWN = 6;

/** `at` makes the same shortcut work twice in a row. */
const openEvents = (filter: { suche?: string; kategorie?: string } = {}) =>
  router.navigate({ pathname: "/events", params: { ...filter, at: String(Date.now()) } });

export default function HomeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const saved = useFavorites().items.length;
  const scroll = useRef<ScrollViewInstance>(null);
  useScrollToTop(scroll);

  const today = berlinDate();
  const [picked, setPicked] = useState<string | null>(null);
  const selected = picked && picked >= today ? picked : today; // a day picked yesterday is gone

  // The strip can touch up to three months.
  const lastDay = addDays(today, WEEKS * 7 - 1 - weekdayIndex(today));
  const months = [...new Set([today, addDays(today, 27), lastDay].map((d) => d.slice(0, 7)))];
  const calendars = useQueries({
    queries: months.map((month) => ({
      queryKey: ["calendar", month, "", "", ""],
      queryFn: ({ signal }: { signal: AbortSignal }) => api<CalendarData>("/events/calendar", { params: { monat: month }, signal }),
    })),
  });
  const home = useQuery({ queryKey: ["home"], queryFn: ({ signal }) => api<HomeData>("/home", { signal }) });
  const refetchAll = useCallback(() => Promise.all([home.refetch(), ...calendars.map((c) => c.refetch())]), [home, calendars]);
  const pull = usePull(refetchAll);
  const meta = useQuery({ queryKey: ["meta"], queryFn: () => api<Meta>("/meta"), staleTime: 60 * 60_000 });
  const focused = useIsFocused();
  const cardWidth = Math.min(320, Math.round(useWindowDimensions().width * 0.76));

  const days: Record<string, Occurrence[]> = Object.assign({}, ...calendars.map((c) => c.data?.days ?? {}));
  const loaded = calendars.some((c) => c.data);
  if (!loaded && calendars.every((c) => c.isError)) return <ErrorState error={calendars[0].error} onRetry={() => void refetchAll()} />;

  // From the chosen day on. An event over several days is listed once, not again every day.
  const seen = new Set<string>();
  const agenda: { day: string; items: Occurrence[] }[] = [];
  for (const day of [selected, ...Object.keys(days).filter((d) => d > selected).sort()]) {
    if (agenda.length >= DAYS_SHOWN) break;
    const items = (days[day] ?? []).filter((e) => !seen.has(`${e.id}-${e.start}`));
    items.forEach((e) => seen.add(`${e.id}-${e.start}`));
    if (items.length || day === selected) agenda.push({ day, items });
  }
  const offers = home.data?.offers ?? [];

  // Highlights: Tipp and Partner entries first (labelled on the card), then simply what comes next.
  const upcoming = new Map<number, Occurrence>();
  for (const day of Object.keys(days).filter((d) => d >= selected).sort()) {
    for (const e of days[day]) if (!upcoming.has(e.id)) upcoming.set(e.id, e);
  }
  const all = [...upcoming.values()];
  const highlights = [...all.filter((e) => e.is_highlight), ...all.filter((e) => !e.is_highlight)].slice(0, 5);

  return (
    <View style={{ flex: 1 }}>
      {focused ? <StatusBar style="light" /> : null}
      <View style={{ backgroundColor: theme.hero, paddingTop: insets.top + space.xs, paddingBottom: space.md, borderBottomLeftRadius: 26, borderBottomRightRadius: 26 }}>
        <View style={{ flexDirection: "row", alignItems: "center", paddingLeft: space.lg, paddingRight: space.sm }}>
          <AppText variant="title" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={{ flex: 1, color: "#ffffff", fontSize: 24, lineHeight: 32 }}>{t.home.title}</AppText>
          <HeaderButton icon="search" label={t.home.search} onPress={() => openEvents({ suche: "1" })} />
          <HeaderButton icon="heart" label={saved ? `${t.favorites.title}, ${saved}` : t.favorites.title} count={saved} onPress={() => router.push("/favorites")} />
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between", paddingHorizontal: space.lg, marginBottom: space.xs, minHeight: 24 }}>
          <AppText style={{ color: theme.onHeroMuted }}>{t.months[Number(selected.slice(5, 7)) - 1]} {selected.slice(0, 4)}</AppText>
          {selected !== today ? (
            <Pressable onPress={() => setPicked(null)} hitSlop={12} accessibilityRole="button">
              <AppText style={{ color: "#ffffff", fontWeight: font.semibold }}>{t.common.today}</AppText>
            </Pressable>
          ) : null}
        </View>
        <WeekStrip today={today} selected={selected} hasEvents={(d) => !!days[d]?.length}
          onSelect={(d) => {
            setPicked(d);
            scroll.current?.scrollTo({ y: 0, animated: false });
          }} />
      </View>

      <ScrollView ref={scroll} contentContainerStyle={{ paddingBottom: space.xxl }} refreshControl={<RefreshControl {...pull} tintColor={theme.accentText} colors={[theme.accent]} />}>
        {!loaded ? <ListSkeleton /> : (
          <>
            {highlights.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={cardWidth + space.md} decelerationRate="fast"
                contentContainerStyle={{ paddingHorizontal: space.lg, paddingTop: space.lg, gap: space.md }}>
                {highlights.map((e) => <HighlightCard key={e.id} item={e} width={cardWidth} />)}
              </ScrollView>
            ) : null}

            {meta.data?.categories.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.sm, paddingTop: space.xl }}>
                {meta.data.categories.map((c) => (
                  <PressableScale key={c.slug} to={0.94} onPress={() => openEvents({ kategorie: c.slug })} accessibilityRole="button" accessibilityLabel={c.name}
                    style={{ width: 82, alignItems: "center", gap: 6 }}>
                    <IconTile icon={categoryIcon(c.icon)} tone={tileTone(c.color)} size={56} />
                    <AppText variant="label" numberOfLines={2} style={{ textAlign: "center", color: theme.textSoft }}>{c.name}</AppText>
                  </PressableScale>
                ))}
              </ScrollView>
            ) : null}
            {agenda.map(({ day, items }) => (
              <View key={day} style={{ marginTop: space.xl, gap: space.sm }}>
                <AppText variant="heading" accessibilityRole="header" style={{ paddingHorizontal: space.lg + space.xs }}>{dayTitle(day, today)}</AppText>
                {items.length ? <EventGroup items={items} day={day} /> : (
                  <Card style={{ marginHorizontal: space.lg, padding: space.lg }}>
                    <AppText muted>{t.events.noEventsDay}</AppText>
                  </Card>
                )}
              </View>
            ))}
            <View style={{ marginHorizontal: space.lg, marginTop: space.lg }}>
              <Button kind="secondary" title={t.home.allEvents} onPress={() => openEvents()} />
            </View>
            {offers.length ? (
              <Section title={t.home.offers} action={t.home.allOffers} onAction={() => router.navigate("/offers")}>
                <OfferGroup items={offers} />
              </Section>
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function HeaderButton({ icon, label, count, onPress }: { icon: "search" | "heart"; label: string; count?: number; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => ({ width: 44, height: 44, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.6 : 1 })}>
      <Icon name={icon} size={23} color="#ffffff" />
      {count ? (
        <View style={{ position: "absolute", top: 3, right: 1, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, alignItems: "center", justifyContent: "center", backgroundColor: "#ffffff" }}>
          <AppText variant="label" maxFontSizeMultiplier={1} style={{ fontSize: 11, lineHeight: 14, fontWeight: font.bold, color: theme.hero }}>{count > 99 ? "99" : count}</AppText>
        </View>
      ) : null}
    </Pressable>
  );
}
