/** Start screen: today, the weekend, upcoming events and current offers (GET /home). */
import { useQuery } from "@tanstack/react-query";
import { router, useScrollToTop } from "expo-router";
import { ReactElement, useRef } from "react";
import { FlatList, Pressable, RefreshControl, ScrollView, ScrollViewInstance, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EventCard, EventRow, OfferCard } from "@/components/cards";
import { Chip, ChipRow } from "@/components/controls";
import { HomeSkeleton } from "@/components/Skeleton";
import { AppText, categoryIcon, ErrorState, Icon, Section } from "@/components/ui";
import { t } from "@/i18n/de";
import { api } from "@/lib/api";
import { useFavorites } from "@/lib/favorites";
import { usePull } from "@/lib/query";
import type { HomeData, Meta, Occurrence, Offer } from "@/lib/types";
import { flag, font, gold, space, useTheme } from "@/theme";

/** Opens the Termine tab with a filter already set. `at` makes the same shortcut work twice. */
const openEvents = (filter: { zeitraum?: string; kategorie?: string; preis?: string; suche?: string } = {}) =>
  router.navigate({ pathname: "/events", params: { ...filter, at: String(Date.now()) } });
const openEvent = (e: Occurrence) => router.push({ pathname: "/events/[slug]", params: { slug: e.slug } });
const openOffer = (o: Offer) => router.push({ pathname: "/offers/[slug]", params: { slug: o.slug } });

export default function HomeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(300, Math.round(width * 0.72));
  const home = useQuery({ queryKey: ["home"], queryFn: ({ signal }) => api<HomeData>("/home", { signal }) });
  const meta = useQuery({ queryKey: ["meta"], queryFn: () => api<Meta>("/meta"), staleTime: 60 * 60_000 });
  const pull = usePull(home.refetch);
  const saved = useFavorites().items.length;
  const scroll = useRef<ScrollViewInstance>(null);
  useScrollToTop(scroll);

  if (!home.isPending && !home.data) return <ErrorState error={home.error} onRetry={() => home.refetch()} />;
  const data = home.data;

  return (
    <ScrollView
      ref={scroll}
      contentContainerStyle={{ paddingBottom: space.xxl }}
      refreshControl={<RefreshControl {...pull} tintColor={theme.accentText} colors={[gold[600]]} progressViewOffset={insets.top} />}
    >
      <View style={{ paddingTop: insets.top + space.md, paddingHorizontal: space.lg, gap: space.xs }}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <FlagMark />
          <View style={{ flex: 1 }} />
          <HeaderButton icon="search" label={t.home.search} onPress={() => openEvents({ suche: "1" })} />
          <HeaderButton icon="heart" label={saved ? `${t.favorites.title}, ${saved}` : t.favorites.title} count={saved} onPress={() => router.push("/favorites")} />
        </View>
        <AppText variant="title" accessibilityRole="header">{t.home.greeting}</AppText>
        {data ? <AppText muted>{data.today_label}</AppText> : null}
      </View>

      <View style={{ marginTop: space.lg }}>
        <ChipRow>
          <Chip label={t.home.shortcuts.today} onPress={() => openEvents({ zeitraum: "heute" })} />
          <Chip label={t.home.shortcuts.weekend} onPress={() => openEvents({ zeitraum: "wochenende" })} />
          <Chip label={t.home.shortcuts.free} onPress={() => openEvents({ preis: "kostenlos" })} />
          {(meta.data?.categories ?? []).map((c) => (
            <Chip key={c.slug} label={c.name} icon={<Icon name={categoryIcon(c.icon)} size={15} color={c.color} />} onPress={() => openEvents({ kategorie: c.slug })} />
          ))}
        </ChipRow>
      </View>

      {!data ? <HomeSkeleton /> : (
        <>
          <Section title={t.home.today} action={t.home.allEvents} onAction={() => openEvents()}>
            {data.today.length ? (
              <View style={{ gap: space.md }}>
                {data.today.map((e) => <EventRow key={`${e.id}-${e.start}`} item={e} onPress={() => openEvent(e)} />)}
              </View>
            ) : (
              <AppText muted style={{ paddingHorizontal: space.lg }}>{t.home.nothingToday}</AppText>
            )}
          </Section>

          {data.weekend.length ? (
            <Section title={data.weekend_title}>
              <HorizontalRow data={data.weekend} snap={cardWidth} render={(e) => <EventCard item={e} width={cardWidth} onPress={() => openEvent(e)} />} />
            </Section>
          ) : null}

          {data.upcoming.length ? (
            <Section title={t.home.upcoming}>
              <HorizontalRow data={data.upcoming} snap={cardWidth} render={(e) => <EventCard item={e} width={cardWidth} onPress={() => openEvent(e)} />} />
            </Section>
          ) : null}

          {data.offers.length ? (
            <Section title={t.home.offers} action={t.home.allOffers} onAction={() => router.navigate("/offers")}>
              <HorizontalRow data={data.offers} snap={cardWidth} render={(o) => <OfferCard item={o} width={cardWidth} onPress={() => openOffer(o)} />} />
            </Section>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

function HeaderButton({ icon, label, count, onPress }: { icon: "search" | "heart"; label: string; count?: number; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => ({ width: 44, height: 44, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.6 : 1 })}>
      <Icon name={icon} size={22} />
      {count ? (
        <View style={{ position: "absolute", top: 3, right: 1, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, alignItems: "center", justifyContent: "center", backgroundColor: theme.accent }}>
          <AppText variant="label" maxFontSizeMultiplier={1} style={{ fontSize: 11, lineHeight: 14, fontFamily: font.bold, color: "#1a1815" }}>{count > 99 ? "99" : count}</AppText>
        </View>
      ) : null}
    </Pressable>
  );
}

function HorizontalRow<T extends { id: number; start?: string }>({ data, render, snap }: { data: T[]; render: (item: T) => ReactElement; snap: number }) {
  return (
    <FlatList
      horizontal
      data={data}
      keyExtractor={(item) => `${item.id}-${item.start ?? ""}`}
      renderItem={({ item }) => render(item)}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.md }}
      snapToInterval={snap + space.md}
      decelerationRate="fast"
    />
  );
}

/** The small city flag (dark – gold – dark), like the logo mark on the website. */
function FlagMark() {
  const theme = useTheme();
  const edge = theme.dark ? { borderWidth: 1, borderColor: "rgba(255,255,255,0.25)" } : {};
  return (
    <View style={[{ width: 28, height: 18, borderRadius: 3, overflow: "hidden" }, edge]} accessibilityElementsHidden importantForAccessibility="no">
      <View style={{ flex: 1, backgroundColor: flag }} />
      <View style={{ flex: 1, backgroundColor: gold[400] }} />
      <View style={{ flex: 1, backgroundColor: flag }} />
    </View>
  );
}
