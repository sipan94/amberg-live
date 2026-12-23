/** Termine: list, calendar and map – one set of filters for all three (like the website). */
import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useScrollToTop } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { FlatList, Pressable, RefreshControl, ScrollView, Text, TextInputInstance, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Dot, EventGroup, EventRow, openEvent } from "@/components/cards";
import { Chip, ChipRow, SearchField, Segmented } from "@/components/controls";
import { EventMap } from "@/components/EventMap";
import { DateTimeField } from "@/components/form";
import { ListSkeleton } from "@/components/Skeleton";
import { AppText, EmptyState, ErrorState, Icon, Loading } from "@/components/ui";
import { dayTitle } from "@/components/WeekStrip";
import { t } from "@/i18n/de";
import { api } from "@/lib/api";
import { usePull } from "@/lib/query";
import { berlinDate } from "@/lib/time";
import type { CalendarData, EventsPage, MapData, Meta, Occurrence } from "@/lib/types";
import { font, radius, space, useTheme } from "@/theme";

type View3 = "list" | "calendar" | "map";
type Filters = { zeitraum: string; kategorie: string; preis: string; q: string; von: string; bis: string };
const NO_FILTERS: Filters = { zeitraum: "alle", kategorie: "", preis: "", q: "", von: "", bis: "" };

const openSlug = (slug: string) => openEvent({ slug });

export default function EventsScreen() {
  const insets = useSafeAreaInsets();
  const [view, setView] = useState<View3>("list");
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [datesOpen, setDatesOpen] = useState(false);
  const searchRef = useRef<TextInputInstance>(null);

  // Shortcuts on the start screen arrive as parameters; `at` tells a new tap from an old one.
  const params = useLocalSearchParams<{ zeitraum?: string; kategorie?: string; preis?: string; suche?: string; at?: string }>();
  const [handled, setHandled] = useState<string | undefined>();
  if (params.at && params.at !== handled) {
    setHandled(params.at);
    setView("list");
    setSearch("");
    setDatesOpen(false);
    setFilters({ ...NO_FILTERS, zeitraum: params.zeitraum ?? "alle", kategorie: params.kategorie ?? "", preis: params.preis ?? "" });
  }
  useEffect(() => {
    if (params.at && params.suche) searchRef.current?.focus();
  }, [params.at, params.suche]);

  const meta = useQuery({ queryKey: ["meta"], queryFn: () => api<Meta>("/meta"), staleTime: 60 * 60_000 });

  // Search waits until typing pauses, so the server isn't asked on every letter.
  useEffect(() => {
    const id = setTimeout(() => setFilters((f) => (f.q === search.trim() ? f : { ...f, q: search.trim() })), 350);
    return () => clearTimeout(id);
  }, [search]);

  const set = (patch: Partial<Filters>) => setFilters((f) => ({ ...f, ...patch }));
  const active = filters.zeitraum !== "alle" || filters.kategorie || filters.preis || filters.q || filters.von || filters.bis;
  const reset = () => {
    setSearch("");
    setDatesOpen(false);
    setFilters(NO_FILTERS);
  };

  return (
    <View style={{ flex: 1, paddingTop: insets.top + space.md }}>
      <AppText variant="title" accessibilityRole="header" style={{ paddingHorizontal: space.lg, marginBottom: space.md }}>
        {t.events.title}
      </AppText>
      <Segmented<View3>
        value={view}
        onChange={setView}
        options={[{ value: "list", label: t.events.list }, { value: "calendar", label: t.events.calendar }, { value: "map", label: t.events.map }]}
      />
      <View style={{ gap: space.sm, paddingVertical: space.md }}>
        <SearchField ref={searchRef} value={search} onChangeText={setSearch} placeholder={t.events.search} />
        {view !== "calendar" ? (
          <ChipRow>
            {(meta.data?.periods ?? []).map((p) => (
              <Chip key={p.value} label={p.label} active={!filters.von && !filters.bis && filters.zeitraum === p.value}
                onPress={() => { setDatesOpen(false); set({ zeitraum: p.value, von: "", bis: "" }); }} />
            ))}
            <Chip label={t.events.pickDates} icon={<Icon name="calendar" size={14} />} active={datesOpen || !!filters.von || !!filters.bis} onPress={() => setDatesOpen((o) => !o)} />
          </ChipRow>
        ) : null}
        {view !== "calendar" && datesOpen ? (
          <View style={{ flexDirection: "row", gap: space.md, paddingHorizontal: space.lg }}>
            <View style={{ flex: 1 }}><DateTimeField label={t.events.from} mode="date" value={filters.von} onChange={(von) => set({ von })} optional /></View>
            <View style={{ flex: 1 }}><DateTimeField label={t.events.to} mode="date" value={filters.bis} onChange={(bis) => set({ bis })} optional /></View>
          </View>
        ) : null}
        <ChipRow>
          <Chip label={t.events.allCategories} active={!filters.kategorie} onPress={() => set({ kategorie: "" })} />
          {(meta.data?.categories ?? []).map((c) => (
            <Chip key={c.slug} label={c.name} icon={<Dot category={c} size={9} />} active={filters.kategorie === c.slug} onPress={() => set({ kategorie: filters.kategorie === c.slug ? "" : c.slug })} />
          ))}
          {(meta.data?.prices ?? []).filter((p) => p.value).map((p) => (
            <Chip key={p.value} label={p.label} active={filters.preis === p.value} onPress={() => set({ preis: filters.preis === p.value ? "" : p.value })} />
          ))}
          {active ? (
            <Chip label={t.events.reset} onPress={reset} />
          ) : null}
        </ChipRow>
      </View>
      {view === "list" ? <EventList filters={filters} onReset={active ? reset : undefined} /> : view === "calendar" ? <MonthCalendar filters={filters} /> : <MapView filters={filters} />}
    </View>
  );
}

// ---- list -----------------------------------------------------------------------------------

type Row = { type: "tips"; items: Occurrence[] } | { type: "day"; key: string; label: string } | { type: "event"; key: string; item: Occurrence; day: string; first: boolean; last: boolean };

function EventList({ filters, onReset }: { filters: Filters; onReset?: () => void }) {
  const scroll = useRef<FlatList<Row>>(null);
  useScrollToTop(scroll);
  const q = useInfiniteQuery({
    queryKey: ["events", filters],
    queryFn: ({ pageParam, signal }) => api<EventsPage>("/events", { params: { ...filters, seite: pageParam }, signal }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.has_next ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
  });
  const pull = usePull(q.refetch);

  // New filters: start at the top again.
  useEffect(() => {
    scroll.current?.scrollToOffset({ offset: 0, animated: false });
  }, [filters]);

  const rows = useMemo<Row[]>(() => {
    if (!q.data) return [];
    const out: Row[] = [];
    const tips = q.data.pages[0]?.tips ?? [];
    if (tips.length) out.push({ type: "tips", items: tips });
    const today = berlinDate();
    let lastDay = "";
    for (const page of q.data.pages) {
      for (const day of page.days) {
        // Started earlier and still running: one common block instead of a date in the past.
        const heading = day.date < today ? "now" : day.date;
        if (heading !== lastDay) {
          out.push({ type: "day", key: `d-${heading}`, label: heading === "now" ? t.badges.now : dayTitle(day.date, today) });
          lastDay = heading;
        }
        for (const item of day.items) {
          const before = out[out.length - 1];
          const first = before?.type !== "event";
          if (!first && before?.type === "event") before.last = false;
          out.push({ type: "event", key: `${item.id}-${item.start}`, item, day: heading === "now" ? today : day.date, first, last: true });
        }
      }
    }
    return out;
  }, [q.data]);

  if (q.isPending) return <ListSkeleton />;
  if (!q.data) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const total = q.data.pages[0]?.total ?? 0;

  return (
    <FlatList
      ref={scroll}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      style={{ opacity: q.isPlaceholderData ? 0.5 : 1 }}
      data={rows}
      keyExtractor={(r) => (r.type === "tips" ? "tips" : r.key)}
      contentContainerStyle={{ paddingBottom: space.xxl }}
      onEndReached={() => q.hasNextPage && !q.isFetchingNextPage && q.fetchNextPage()}
      onEndReachedThreshold={0.6}
      refreshControl={<RefreshControl {...pull} />}
      ListHeaderComponent={!total ? undefined : <AppText variant="small" muted style={{ paddingHorizontal: space.lg }}>{t.events.results(total)}</AppText>}
      ListEmptyComponent={<EmptyState icon="calendar" text={t.events.noResults} action={onReset ? t.events.reset : undefined} onAction={onReset} />}
      ListFooterComponent={q.isFetchingNextPage ? <Loading /> : undefined}
      renderItem={({ item: r }) => {
        if (r.type === "tips") {
          return (
            <View style={{ gap: space.sm, marginBottom: space.sm }}>
              <AppText variant="heading" style={{ paddingHorizontal: space.lg + space.xs, marginTop: space.md }}>{t.events.topTips}</AppText>
              <EventGroup items={r.items} showDate />
            </View>
          );
        }
        if (r.type === "day") {
          return <AppText variant="heading" accessibilityRole="header" style={{ paddingHorizontal: space.lg + space.xs, marginTop: space.xl, marginBottom: space.sm }}>{r.label}</AppText>;
        }
        return <EventRow item={r.item} day={r.day} first={r.first} last={r.last} />;
      }}
    />
  );
}

// ---- calendar -------------------------------------------------------------------------------

function MonthCalendar({ filters }: { filters: Filters }) {
  const theme = useTheme();
  const [month, setMonth] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const q = useQuery({
    queryKey: ["calendar", month, filters.kategorie, filters.preis, filters.q],
    queryFn: ({ signal }) => api<CalendarData>("/events/calendar", {
      params: { monat: month, kategorie: filters.kategorie, preis: filters.preis, q: filters.q }, signal,
    }),
    placeholderData: keepPreviousData,
  });

  if (q.isPending) return <Loading />;
  if (!q.data) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const c = q.data;
  const day = selected && selected.startsWith(c.month) ? selected : c.today.startsWith(c.month) ? c.today : null;
  const cells: (string | null)[] = [
    ...Array<null>(c.first_weekday).fill(null),
    ...Array.from({ length: c.days_in_month }, (_, i) => `${c.month}-${String(i + 1).padStart(2, "0")}`),
  ];
  const dayItems = day ? c.days[day] ?? [] : [];

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: space.xxl }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: space.lg, marginBottom: space.sm }}>
        <NavButton icon="chevron-left" label={c.prev} onPress={() => { setMonth(c.prev); setSelected(null); }} />
        <AppText variant="heading">{c.title}</AppText>
        <NavButton icon="chevron-right" label={c.next} onPress={() => { setMonth(c.next); setSelected(null); }} />
      </View>
      <View style={{ flexDirection: "row", paddingHorizontal: space.md }}>
        {c.weekdays.map((w) => (
          <Text key={w} style={{ flex: 1, textAlign: "center", fontWeight: font.medium, fontSize: 12, color: theme.textMuted, paddingVertical: 4 }}>{w}</Text>
        ))}
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", paddingHorizontal: space.md }}>
        {cells.map((d, i) => {
          if (!d) return <View key={`e${i}`} style={{ width: `${100 / 7}%`, aspectRatio: 1 }} />;
          const count = c.days[d]?.length ?? 0;
          const isSel = d === day;
          const isToday = d === c.today;
          const past = d < c.today;
          return (
            <Pressable
              key={d}
              onPress={() => setSelected(d)}
              accessibilityRole="button"
              accessibilityLabel={`${Number(d.slice(8))}. – ${t.events.results(count)}`}
              accessibilityState={{ selected: isSel }}
              style={{ width: `${100 / 7}%`, aspectRatio: 1, padding: 3 }}
            >
              <View style={{
                flex: 1, borderRadius: radius.md, alignItems: "center", justifyContent: "center", gap: 3,
                backgroundColor: isSel ? theme.accent : count ? theme.card : "transparent",
                borderWidth: isToday && !isSel ? 1.5 : 0,
                borderColor: theme.accent,
              }}>
                <Text style={{ fontWeight: count ? font.semibold : font.regular, fontSize: 15, color: isSel ? theme.onAccent : past ? theme.textMuted : theme.text }}>
                  {Number(d.slice(8))}
                </Text>
                {count ? <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: isSel ? theme.onAccent : theme.accentText }} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
      <View style={{ gap: space.sm, marginTop: space.lg }}>
        {day ? (
          dayItems.length ? (
            <EventGroup items={dayItems} day={day} />
          ) : (
            <AppText muted style={{ paddingHorizontal: space.lg }}>{t.events.noEventsDay}</AppText>
          )
        ) : null}
      </View>
    </ScrollView>
  );
}

function NavButton({ icon, label, onPress }: { icon: "chevron-left" | "chevron-right"; label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable onPress={onPress} hitSlop={10} accessibilityRole="button" accessibilityLabel={label}
      style={{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: theme.card }}>
      <Icon name={icon} size={20} />
    </Pressable>
  );
}

// ---- map --------------------------------------------------------------------------------------

function MapView({ filters }: { filters: Filters }) {
  const q = useQuery({
    queryKey: ["map", filters],
    queryFn: ({ signal }) => api<MapData>("/events/map", { params: filters, signal }),
    placeholderData: keepPreviousData,
  });
  if (q.isPending) return <Loading />;
  if (!q.data) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  return (
    <View style={{ flex: 1, paddingHorizontal: space.lg, paddingBottom: space.lg, gap: space.sm }}>
      {q.data.missing ? <AppText variant="small" muted>{t.events.mapMissing(q.data.missing)}</AppText> : null}
      <EventMap markers={q.data.markers} center={q.data.center} tilesUrl={q.data.tiles.url} onOpen={openSlug} />
    </View>
  );
}
