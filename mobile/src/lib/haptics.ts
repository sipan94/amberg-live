/** Short vibration feedback. Always together with something visible, never on its own. */
import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

const run = (fn: () => Promise<void>) => {
  if (Platform.OS !== "web") void fn().catch(() => undefined);
};

export const haptic = {
  select: () => run(() => Haptics.selectionAsync()),
  light: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  success: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  error: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
};
