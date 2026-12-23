import {
  SchibstedGrotesk_400Regular,
  SchibstedGrotesk_500Medium,
  SchibstedGrotesk_600SemiBold,
  SchibstedGrotesk_700Bold,
  useFonts,
} from "@expo-google-fonts/schibsted-grotesk";
import { Feather, FontAwesome } from "@expo/vector-icons";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import * as Notifications from "expo-notifications";
import { ErrorBoundaryProps, router, Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect, useState } from "react";
import { Platform, View } from "react-native";

import { ToastHost } from "@/components/Toast";
import { AppText, Button, Icon } from "@/components/ui";
import { t } from "@/i18n/de";
import { AuthProvider, useAuth } from "@/lib/auth";
import { FavoritesProvider } from "@/lib/favorites";
import { persistOptions, queryClient } from "@/lib/query";
import { font, loadThemeMode, space, useTheme } from "@/theme";

/** A link straight into an event still gets a back button to the start screen. */
export const unstable_settings = { anchor: "(tabs)" };

SplashScreen.preventAutoHideAsync();

/** Shown instead of a white screen if a screen crashes. */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  const theme = useTheme();
  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: space.lg, padding: space.xxl, backgroundColor: theme.bg }}>
      <Icon name="alert-circle" size={30} />
      <AppText style={{ textAlign: "center" }}>{t.errors.generic}</AppText>
      <Button title={t.common.retry} onPress={() => void retry()} />
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    SchibstedGrotesk_400Regular,
    SchibstedGrotesk_500Medium,
    SchibstedGrotesk_600SemiBold,
    SchibstedGrotesk_700Bold,
    ...Feather.font,
    ...FontAwesome.font,
  });
  const [themeReady, setThemeReady] = useState(false);

  useEffect(() => {
    void loadThemeMode().finally(() => setThemeReady(true));
  }, []);

  return (
    <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
      <AuthProvider>
        <FavoritesProvider>
          {/* A missing font must not keep the app on the splash screen. */}
          <Navigator assetsReady={(fontsLoaded || !!fontError) && themeReady} />
        </FavoritesProvider>
      </AuthProvider>
    </PersistQueryClientProvider>
  );
}

function Navigator({ assetsReady }: { assetsReady: boolean }) {
  const theme = useTheme();
  const { ready } = useAuth();
  const show = assetsReady && ready;

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(theme.bg);
  }, [theme.bg]);

  useEffect(() => {
    if (show) void SplashScreen.hideAsync();
  }, [show]);

  if (!show) return null;

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <StatusBar style={theme.dark ? "light" : "dark"} />
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: theme.bg },
          headerStyle: { backgroundColor: theme.bg },
          headerTintColor: theme.text,
          headerShadowVisible: false,
          headerTitleStyle: { fontFamily: font.semibold },
          headerBackTitleStyle: { fontFamily: font.regular },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: t.tabs.home }} />
        <Stack.Screen name="events/[slug]" options={{ title: "" }} />
        <Stack.Screen name="offers/[slug]" options={{ title: "" }} />
        <Stack.Screen name="places/[slug]" options={{ title: "" }} />
        <Stack.Screen name="favorites" options={{ title: t.favorites.title }} />
        {/* Titles here, so the header is right from the first moment (not only once data has loaded). */}
        <Stack.Screen name="forgot-password" options={{ title: t.auth.forgotTitle }} />
        <Stack.Screen name="settings/password" options={{ title: t.settings.changePassword }} />
        <Stack.Screen name="settings/delete" options={{ title: t.settings.deleteAccount }} />
        <Stack.Screen name="dashboard/index" options={{ title: t.dashboard.title }} />
        <Stack.Screen name="dashboard/profile" options={{ title: t.dashboard.profile }} />
        <Stack.Screen name="dashboard/event" options={{ title: "" }} />
        <Stack.Screen name="dashboard/offer" options={{ title: "" }} />
        <Stack.Screen name="admin/index" options={{ title: t.admin.title }} />
        <Stack.Screen name="admin/queue" options={{ title: t.admin.review }} />
        <Stack.Screen name="admin/item" options={{ title: "" }} />
        <Stack.Screen name="admin/content" options={{ title: t.admin.content }} />
        <Stack.Screen name="admin/users" options={{ title: t.admin.users }} />
        <Stack.Screen name="admin/categories" options={{ title: t.admin.categories }} />
        <Stack.Screen name="admin/log" options={{ title: t.admin.log }} />
        <Stack.Screen name="login" options={{ presentation: "modal", title: t.auth.loginTitle }} />
        <Stack.Screen name="register" options={{ presentation: "modal", title: t.auth.registerTitle }} />
      </Stack>
      <ToastHost />
      {Platform.OS === "web" ? null : <ReminderTaps />}
    </View>
  );
}

/** Tapping a reminder opens its event – also when the tap is what started the app. */
function ReminderTaps() {
  const response = Notifications.useLastNotificationResponse();
  useEffect(() => {
    const url = response?.notification.request.content.data?.url;
    if (typeof url !== "string" || !url.startsWith("/events/")) return;
    Notifications.clearLastNotificationResponse(); // open it once, not again on the next start
    router.push({ pathname: "/events/[slug]", params: { slug: url.slice("/events/".length) } });
  }, [response]);
  return null;
}
