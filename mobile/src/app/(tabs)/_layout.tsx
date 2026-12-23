import { Feather } from "@expo/vector-icons";
import { useNetworkState } from "expo-network";
import { Tabs } from "expo-router";
import { ComponentProps } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/ui";
import { t } from "@/i18n/de";
import { useAuth } from "@/lib/auth";
import { font, useTheme } from "@/theme";

type IconName = ComponentProps<typeof Feather>["name"];

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: "index", title: t.tabs.home, icon: "home" },
  { name: "events", title: t.tabs.events, icon: "calendar" },
  { name: "offers", title: t.tabs.offers, icon: "tag" },
  { name: "places", title: t.tabs.places, icon: "map-pin" },
  { name: "account", title: t.tabs.account, icon: "user" },
];

export default function TabLayout() {
  const theme = useTheme();
  const pending = useAuth().user?.pending;
  return (
    <View style={{ flex: 1 }}>
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: theme.bg },
        tabBarActiveTintColor: theme.accentText,
        tabBarInactiveTintColor: theme.textMuted,
        tabBarStyle: { backgroundColor: theme.tabBar, borderTopColor: theme.cardBorder },
        tabBarLabelStyle: { fontFamily: font.medium, fontSize: 11 },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarBadge: tab.name === "account" && pending ? pending : undefined,
            tabBarBadgeStyle: { backgroundColor: theme.accent, color: "#1a1815", fontFamily: font.semibold, fontSize: 11 },
            tabBarIcon: ({ color, size }) => <Feather name={tab.icon} color={String(color)} size={size - 2} />,
          }}
        />
      ))}
    </Tabs>
    <OfflineNote />
    </View>
  );
}

/** Small note above the tab bar while the phone has no connection. */
function OfflineNote() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const offline = useNetworkState().isConnected === false;
  if (!offline) return null;
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, bottom: insets.bottom + 56, alignItems: "center" }}>
      <View accessibilityLiveRegion="polite" style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: theme.card, borderWidth: 1, borderColor: theme.cardBorder }}>
        <Feather name="wifi-off" size={13} color={theme.textMuted} />
        <AppText variant="label" muted>{t.common.offline}</AppText>
      </View>
    </View>
  );
}
