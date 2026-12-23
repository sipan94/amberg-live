/** Orte: local businesses and clubs (GET /organizations). */
import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { router, useScrollToTop } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SearchField, Segmented } from "@/components/controls";
import { ListSkeleton } from "@/components/Skeleton";
import { AppText, Badge, EmptyState, ErrorState, Icon, IconTile, Loading, PressableRow } from "@/components/ui";
import { t } from "@/i18n/de";
import { usePull } from "@/lib/query";
import { api } from "@/lib/api";
import type { OrgListItem, Paged } from "@/lib/types";
import { radius, space, useTheme } from "@/theme";

type Typ = "" | "geschaefte" | "vereine";

export default function PlacesScreen() {
  const insets = useSafeAreaInsets();
  const [typ, setTyp] = useState<Typ>("");
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");

  useEffect(() => {
    const id = setTimeout(() => setQ(search.trim()), 350);
    return () => clearTimeout(id);
  }, [search]);

  const list = useInfiniteQuery({
    queryKey: ["organizations", typ, q],
    queryFn: ({ pageParam, signal }) => api<Paged<OrgListItem>>("/organizations", { params: { typ, q, seite: pageParam }, signal }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.has_next ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
  });
  const scroll = useRef<FlatList<OrgListItem>>(null);
  useScrollToTop(scroll);
  const pull = usePull(list.refetch);
  const items = list.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <View style={{ flex: 1, paddingTop: insets.top + space.md }}>
      <AppText variant="title" accessibilityRole="header" style={{ paddingHorizontal: space.lg, marginBottom: space.md }}>
        {t.places.title}
      </AppText>
      <Segmented<Typ>
        value={typ}
        onChange={setTyp}
        options={[{ value: "", label: t.places.all }, { value: "geschaefte", label: t.places.businesses }, { value: "vereine", label: t.places.clubs }]}
      />
      <View style={{ paddingVertical: space.md }}>
        <SearchField value={search} onChangeText={setSearch} placeholder={t.places.search} />
      </View>
      {list.isPending ? (
        <ListSkeleton />
      ) : !list.data ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} />
      ) : (
        <FlatList
          ref={scroll}
          keyboardDismissMode="on-drag"
          data={items}
          keyExtractor={(o) => String(o.id)}
          contentContainerStyle={{ paddingBottom: space.xxl }}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={<EmptyState icon="search" text={t.places.empty} />}
          ListFooterComponent={list.isFetchingNextPage ? <Loading /> : undefined}
          onEndReached={() => list.hasNextPage && !list.isFetchingNextPage && list.fetchNextPage()}
          refreshControl={<RefreshControl {...pull} />}
          renderItem={({ item, index }) => <PlaceRow item={item} first={index === 0} last={index === items.length - 1} />}
        />
      )}
    </View>
  );
}

const CLUB = { bg: "#f2a154", ink: "#2f1a05" }; // clubs in warm orange, businesses in petrol

function PlaceRow({ item, first, last }: { item: OrgListItem; first: boolean; last: boolean }) {
  const theme = useTheme();
  return (
    <View style={{ backgroundColor: theme.card, marginHorizontal: space.lg, overflow: "hidden",
      borderTopLeftRadius: first ? radius.lg : 0, borderTopRightRadius: first ? radius.lg : 0, borderBottomLeftRadius: last ? radius.lg : 0, borderBottomRightRadius: last ? radius.lg : 0 }}>
      <PressableRow onPress={() => router.push({ pathname: "/places/[slug]", params: { slug: item.slug } })} style={{ gap: space.md }}>
        {item.logo ? <Image source={{ uri: item.logo.small }} style={{ width: 48, height: 48, borderRadius: 14 }} contentFit="cover" />
          : <IconTile icon={item.type === "club" ? "flag" : "shopping-bag"} tone={item.type === "club" ? CLUB : { bg: theme.accent, ink: theme.onAccent }} size={48} />}
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="row" numberOfLines={1}>{item.name}</AppText>
          <AppText variant="small" muted numberOfLines={1}>{item.summary || item.type_label}</AppText>
          {item.is_premium ? <View style={{ flexDirection: "row", marginTop: 3 }}><Badge kind="premium">{t.badges.premium}</Badge></View> : null}
        </View>
        <Icon name="chevron-right" size={18} color={theme.textFaint} />
      </PressableRow>
      {first ? null : <View style={{ position: "absolute", top: 0, right: 0, left: 76, height: 1, backgroundColor: theme.cardBorder }} />}
    </View>
  );
}
