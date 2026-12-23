/** Events and offers as rows of a list – grouped in one white block, like a calendar app. */
import { Image } from "expo-image";
import { router } from "expo-router";
import { View, ViewStyle } from "react-native";

import { t } from "@/i18n/de";
import { cardTone, tileTone } from "@/lib/color";
import { useFavorites } from "@/lib/favorites";
import { berlinDate } from "@/lib/time";
import type { Category, ImageRef, Occurrence, Offer } from "@/lib/types";
import { font, radius, space, Theme, useTheme } from "@/theme";
import { HeartIcon } from "./Heart";
import { AppText, Badge, categoryIcon, Icon, IconTile, PressableRow, PressableScale } from "./ui";

export const openEvent = (e: { slug: string }) => router.push({ pathname: "/events/[slug]", params: { slug: e.slug } });
export const openOffer = (o: { slug: string }) => router.push({ pathname: "/offers/[slug]", params: { slug: o.slug } });

/** The coloured dot that stands for a category everywhere in the app. */
export function Dot({ category, size = 11 }: { category?: Category | null; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: tileTone(category?.color).bg }} />;
}

/** Position in a block decides about round corners and the dividing line. */
function blockStyle(theme: Theme, first: boolean, last: boolean): ViewStyle {
  return {
    backgroundColor: theme.card, marginHorizontal: space.lg, overflow: "hidden",
    borderTopLeftRadius: first ? radius.lg : 0, borderTopRightRadius: first ? radius.lg : 0,
    borderBottomLeftRadius: last ? radius.lg : 0, borderBottomRightRadius: last ? radius.lg : 0,
  };
}

function Divider({ inset }: { inset: number }) {
  const theme = useTheme();
  return <View style={{ position: "absolute", top: 0, right: 0, left: inset, height: 1, backgroundColor: theme.cardBorder }} />;
}

function Thumb({ image }: { image: ImageRef }) {
  if (!image) return null;
  return <Image source={{ uri: image.small }} style={{ width: 52, height: 52, borderRadius: radius.sm }} contentFit="cover" transition={150} accessibilityIgnoresInvertColors />;
}

type Position = { first?: boolean; last?: boolean };

/**
 * One event. Under a day heading the time stands on the right; with `showDate` (lists without
 * day headings) the full date is part of the text instead.
 */
export function EventRow({ item, first = true, last = true, day, showDate, onPress }: Position & {
  item: Occurrence; day?: string; showDate?: boolean; onPress?: () => void;
}) {
  const theme = useTheme();
  const saved = useFavorites().isFavorite(item.slug);
  const startsToday = !day || item.start.startsWith(day);
  const running = item.ongoing && (!day || day === berlinDate()); // "now" only under today
  const time = running ? t.events.now : startsToday ? item.start.slice(11, 16) : t.events.allDay;
  const spoken = [item.title, item.when, item.location_name, item.price, item.ongoing && t.badges.now, saved && t.favorites.saved].filter(Boolean).join(", ");
  return (
    <View style={blockStyle(theme, first, last)}>
      <PressableRow onPress={onPress ?? (() => openEvent(item))} accessibilityLabel={spoken} style={{ minHeight: 72, gap: space.md }}>
        <IconTile icon={categoryIcon(item.category?.icon)} tone={tileTone(item.category?.color)} />
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="row" numberOfLines={2}>{item.title}</AppText>
          {showDate ? <AppText variant="small" numberOfLines={1} style={{ color: item.ongoing ? theme.now : theme.textSoft }}>{item.when}</AppText> : null}
          <AppText variant="small" muted numberOfLines={1}>{item.location_name}{item.is_free ? ` · ${t.badges.free}` : ""}</AppText>
          {item.is_featured || item.is_premium ? (
            <View style={{ flexDirection: "row", gap: 6, marginTop: 3 }}>
              {item.is_featured ? <Badge kind="tip">{t.badges.tip}</Badge> : null}
              {item.is_premium ? <Badge kind="premium">{t.badges.premium}</Badge> : null}
            </View>
          ) : null}
        </View>
        <Thumb image={item.image} />
        {saved ? <HeartIcon filled size={14} /> : null}
        {showDate ? <Icon name="chevron-right" size={18} color={theme.textFaint} /> : (
          <AppText style={{ fontWeight: running ? font.semibold : font.regular, color: running ? theme.now : theme.textSoft, fontVariant: ["tabular-nums"] }}>{time}</AppText>
        )}
      </PressableRow>
      {first ? null : <Divider inset={space.lg + 44 + space.md} />}
    </View>
  );
}

export function EventGroup({ items, day, showDate }: { items: Occurrence[]; day?: string; showDate?: boolean }) {
  return (
    <View>
      {items.map((e, i) => <EventRow key={`${e.id}-${e.start}`} item={e} day={day} showDate={showDate} first={i === 0} last={i === items.length - 1} />)}
    </View>
  );
}

export function OfferRow({ item, first = true, last = true }: Position & { item: Offer }) {
  const theme = useTheme();
  const image = item.image ?? item.organization.logo;
  return (
    <View style={blockStyle(theme, first, last)}>
      <PressableRow onPress={() => openOffer(item)} accessibilityLabel={[item.title, item.organization.name, item.validity].join(", ")} style={{ minHeight: 72, gap: space.md }}>
        {image ? <Thumb image={image} /> : (
          <IconTile icon="tag" tone={{ bg: theme.accent, ink: theme.onAccent }} />
        )}
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="row" numberOfLines={2}>{item.title}</AppText>
          <AppText variant="small" muted numberOfLines={1}>{item.organization.name}</AppText>
          <AppText variant="small" muted numberOfLines={1}>{item.validity}</AppText>
          {item.is_featured ? <View style={{ flexDirection: "row", marginTop: 3 }}><Badge kind="tip">{t.badges.tip}</Badge></View> : null}
        </View>
        <Icon name="chevron-right" size={18} color={theme.textFaint} />
      </PressableRow>
      {first ? null : <Divider inset={space.lg + 44 + space.md} />}
    </View>
  );
}

export function OfferGroup({ items }: { items: Offer[] }) {
  return <View>{items.map((o, i) => <OfferRow key={o.id} item={o} first={i === 0} last={i === items.length - 1} />)}</View>;
}

/** Large coloured card for the highlights on the start screen: photo, or the category's colour and icon. */
export function HighlightCard({ item, width }: { item: Occurrence; width: number }) {
  const saved = useFavorites().isFavorite(item.slug);
  const label = item.is_featured ? t.badges.tip : item.is_premium ? t.badges.premium : null;
  const tone = cardTone(item.category?.color);
  const ink = item.image ? "#ffffff" : tone.ink;
  return (
    <PressableScale onPress={() => openEvent(item)} accessibilityRole="button"
      accessibilityLabel={[label, item.title, item.when, item.location_name].filter(Boolean).join(", ")}
      style={{ width, height: 196, borderRadius: 22, overflow: "hidden", backgroundColor: tone.bg, justifyContent: "space-between" }}>
      {item.image ? <Image source={{ uri: item.image.url }} style={{ position: "absolute", width: "100%", height: "100%" }} contentFit="cover" transition={150} /> : (
        <View style={{ position: "absolute", right: -14, top: 10, opacity: 0.22 }}><Icon name={categoryIcon(item.category?.icon)} size={124} color={ink} /></View>
      )}
      <View style={{ flexDirection: "row", gap: 6, padding: space.md }}>
        <Pill text={item.ongoing ? t.badges.now : item.when.split(",").slice(0, 2).join(",")} />
        {label ? <Pill text={label} /> : null}
        <View style={{ flex: 1 }} />
        {saved ? <HeartIcon filled size={18} /> : null}
      </View>
      {/* On a photo the text needs its own dark ground. */}
      <View style={{ padding: space.lg, gap: 3, backgroundColor: item.image ? "rgba(8,15,14,0.66)" : "transparent" }}>
        <AppText variant="heading" numberOfLines={2} style={{ color: ink, fontSize: 24, lineHeight: 28 }}>{item.title}</AppText>
        <AppText variant="small" numberOfLines={1} style={{ color: ink }}>{item.location_name}</AppText>
      </View>
    </PressableScale>
  );
}

function Pill({ text }: { text: string }) {
  return (
    <View style={{ backgroundColor: "#ffffff", borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 5 }}>
      <AppText variant="label" maxFontSizeMultiplier={1.2} style={{ color: "#10201e", fontWeight: font.semibold }}>{text}</AppText>
    </View>
  );
}
