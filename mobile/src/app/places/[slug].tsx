/** Business / club profile: info, opening hours, contact, events and offers. */
import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { Stack, useLocalSearchParams } from "expo-router";
import { Pressable, ScrollView, View } from "react-native";

import { EventGroup, OfferGroup } from "@/components/cards";
import { Action, InfoRow, LinkText } from "@/components/detail";
import { EventMap } from "@/components/EventMap";
import { RichText } from "@/components/RichText";
import { DetailSkeleton } from "@/components/Skeleton";
import { AppText, Badge, Card, ErrorState, Icon } from "@/components/ui";
import { t } from "@/i18n/de";
import { api } from "@/lib/api";
import { call, mail, openWeb, route, share } from "@/lib/links";
import { berlinWeekday } from "@/lib/time";
import type { Organization } from "@/lib/types";
import { font, radius, space, useTheme } from "@/theme";

export default function PlaceScreen() {
  const theme = useTheme();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const q = useQuery({ queryKey: ["organization", slug], queryFn: ({ signal }) => api<Organization>(`/organizations/${slug}`, { signal }) });
  if (q.isPending) return <DetailSkeleton />;
  if (!q.data) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const o = q.data;
  const today = berlinWeekday();
  const club = o.type === "club";

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: space.xxl }}>
      <Stack.Screen options={{ title: "" }} />
      {o.cover_image ? (
        <Image source={{ uri: o.cover_image.url }} style={{ width: "100%", height: 180 }} contentFit="cover" />
      ) : null}

      <View style={{ paddingHorizontal: space.lg, gap: space.sm }}>
        <View style={{
          width: 76, height: 76, borderRadius: radius.lg, marginTop: o.cover_image ? -38 : space.sm, overflow: "hidden", borderWidth: 3, borderColor: theme.bg,
          backgroundColor: theme.card, alignItems: "center", justifyContent: "center",
        }}>
          {o.logo ? <Image source={{ uri: o.logo.small }} style={{ width: 70, height: 70 }} contentFit="cover" />
            : <Icon name={club ? "flag" : "shopping-bag"} size={28} color={theme.accentText} />}
        </View>
        <View style={{ flexDirection: "row", gap: 6 }}>
          <Badge kind="neutral">{club ? t.places.club : t.places.business}</Badge>
          {o.is_premium ? <Badge kind="premium">{t.badges.premium}</Badge> : null}
        </View>
        <AppText variant="title" accessibilityRole="header">{o.name}</AppText>

        <View style={{ flexDirection: "row", gap: space.sm, marginTop: space.sm }}>
          {o.phone ? <Action icon="phone" label={t.places.call} onPress={() => call(o.phone!)} /> : null}
          {o.address || o.lat != null ? <Action icon="navigation" label={t.events.route} onPress={() => route({ lat: o.lat, lng: o.lng, address: o.address, label: o.name })} /> : null}
          {o.website ? <Action icon="globe" label={t.places.website} onPress={() => openWeb(o.website!)} /> : null}
          <Action icon="share" label={t.events.share} onPress={() => share(`${o.name} – ${o.web_url}`, o.web_url)} />
        </View>

        {o.description_text ? <RichText text={o.description_text} style={{ marginTop: space.md }} /> : null}

        {o.opening_hours.length ? (
          <Card style={{ marginTop: space.lg, padding: space.md, gap: 6 }}>
            <AppText variant="heading" style={{ fontSize: 16, marginBottom: 4 }}>{t.places.hours}</AppText>
            {o.opening_hours.map((h) => {
              const now = h.day === today;
              const face = now ? { fontWeight: font.semibold } : undefined;
              return (
                <View key={h.day} style={{ flexDirection: "row", justifyContent: "space-between", gap: space.md }}>
                  <AppText muted={!now} style={face}>{h.label}{now ? ` (${t.places.today})` : ""}</AppText>
                  <AppText style={[{ flexShrink: 1, textAlign: "right" }, face]}>{h.value}</AppText>
                </View>
              );
            })}
          </Card>
        ) : null}

        {o.address || o.phone || o.email ? (
          <Card style={{ marginTop: space.md }}>
            {o.address ? <InfoRow icon="map-pin" label={t.events.location} value={o.address} last={!o.phone && !o.email} /> : null}
            {o.phone ? <InfoRow icon="phone" label={t.places.call} value={o.phone} onPress={() => call(o.phone!)} last={!o.email} /> : null}
            {o.email ? <InfoRow icon="mail" label={t.places.email} value={o.email} onPress={() => mail(o.email!)} last /> : null}
          </Card>
        ) : null}

        {o.lat != null && o.lng != null ? (
          <View style={{ marginTop: space.md }}>
            <EventMap height={190} zoom={16} center={{ lat: o.lat, lng: o.lng }} tilesUrl="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
              markers={[{ slug: o.slug, title: o.name, when: o.address ?? "", lat: o.lat, lng: o.lng, category: null }]} />
          </View>
        ) : null}
      </View>

      {o.events.length ? (
        <View style={{ marginTop: space.xl, gap: space.md }}>
          <AppText variant="heading" style={{ paddingHorizontal: space.lg + space.xs }}>{t.places.events}</AppText>
          <EventGroup items={o.events} showDate />
        </View>
      ) : null}

      {o.offers.length ? (
        <View style={{ marginTop: space.xl, gap: space.md }}>
          <AppText variant="heading" style={{ paddingHorizontal: space.lg + space.xs }}>{t.places.offers}</AppText>
          <OfferGroup items={o.offers} />
        </View>
      ) : null}

      <Pressable onPress={() => openWeb(o.web_url)} accessibilityRole="link" style={{ margin: space.lg }}>
        <LinkText>{t.events.openWeb}</LinkText>
      </Pressable>
    </ScrollView>
  );
}
