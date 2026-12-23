/** Merkliste: saved events with fresh dates from the server (POST /favorites). */
import { router, Stack } from "expo-router";
import { ScrollView, Switch, View } from "react-native";

import { EventRow } from "@/components/cards";
import { SmallButton } from "@/components/form";
import { ListSkeleton } from "@/components/Skeleton";
import { AppText, Card, EmptyState, ErrorState } from "@/components/ui";
import { t } from "@/i18n/de";
import { useFavoriteEvents, useFavorites } from "@/lib/favorites";
import { font, space, useTheme } from "@/theme";

export default function FavoritesScreen() {
  const theme = useTheme();
  const fav = useFavorites();
  const slugs = fav.items.map((f) => f.slug);
  const q = useFavoriteEvents(slugs);

  // Only what is still saved (the answer may be older than the last tap on a heart).
  const events = (q.data?.items ?? []).filter((e) => fav.isFavorite(e.slug));
  const coming = events.filter((e) => !e.past);
  const past = events.filter((e) => e.past);
  // Saved here, but no longer public on the server (cancelled or being changed).
  const gone = q.data && !q.isFetching ? fav.items.filter((f) => !events.some((e) => e.slug === f.slug)) : [];

  if (!slugs.length) {
    return (
      <>
        <Stack.Screen options={{ title: t.favorites.title }} />
        <EmptyState icon="heart" text={t.favorites.empty} action={t.home.allEvents} onAction={() => router.navigate("/events")} />
      </>
    );
  }

  return (
    <ScrollView contentContainerStyle={{ paddingVertical: space.md, gap: space.md, paddingBottom: space.xxl * 2 }}>
      <Stack.Screen options={{ title: t.favorites.title }} />
      <Card style={{ marginHorizontal: space.lg, padding: space.md }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText style={{ fontFamily: font.semibold }}>{t.favorites.remindersOn}</AppText>
            <AppText variant="small" muted>{t.favorites.remindersHint}</AppText>
          </View>
          <Switch value={fav.remindersOn} onValueChange={(v) => void fav.setRemindersOn(v)} trackColor={{ true: theme.accent }}
            accessibilityLabel={t.favorites.remindersOn} />
        </View>
      </Card>

      {q.isPending ? <ListSkeleton rows={Math.min(slugs.length, 5)} /> : !q.data ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <>
          {coming.map((e) => (
            <EventRow key={e.slug} item={e} onPress={() => router.push({ pathname: "/events/[slug]", params: { slug: e.slug } })} />
          ))}

          {gone.map((f) => (
            <Card key={f.slug} style={{ marginHorizontal: space.lg, padding: space.md, gap: space.sm }}>
              <AppText style={{ fontFamily: font.semibold }}>{f.title}</AppText>
              <AppText variant="small" muted>{t.favorites.gone}</AppText>
              <View style={{ flexDirection: "row" }}><SmallButton icon="x" label={t.forms.removeImage} onPress={() => void fav.remove([f.slug])} /></View>
            </Card>
          ))}

          {past.length ? (
            <View style={{ gap: space.md, marginTop: space.lg }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: space.lg }}>
                <AppText variant="heading" accessibilityRole="header">{t.favorites.pastTitle}</AppText>
                <SmallButton icon="trash-2" label={t.favorites.clearPast} onPress={() => void fav.remove(past.map((e) => e.slug))} />
              </View>
              {past.map((e) => (
                <View key={e.slug} style={{ opacity: 0.6 }}>
                  <EventRow item={e} onPress={() => router.push({ pathname: "/events/[slug]", params: { slug: e.slug } })} />
                </View>
              ))}
            </View>
          ) : null}
        </>
      )}
      <AppText variant="small" muted style={{ paddingHorizontal: space.lg }}>{t.favorites.intro}</AppText>
    </ScrollView>
  );
}
