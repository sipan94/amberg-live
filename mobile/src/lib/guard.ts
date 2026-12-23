/** Asks before leaving a form with unsaved changes (back button, swipe, Android back). */
import { usePreventRemove } from "expo-router";
import { useState } from "react";
import { Alert, Platform } from "react-native";

import { t } from "@/i18n/de";

/**
 * `snapshot`: all form values as text; `loaded`: the form has its starting values.
 * Returns a function to call after saving, right before leaving the screen.
 */
export function useUnsavedGuard(snapshot: string, loaded: boolean): () => void {
  const [start, setStart] = useState<string | null>(null);
  const [released, setReleased] = useState(false);
  if (loaded && start === null) setStart(snapshot);

  const dirty = !released && start !== null && start !== snapshot;
  const disable = usePreventRemove(dirty, ({ repeat }) => {
    const leave = () => {
      setReleased(true);
      repeat();
    };
    if (Platform.OS === "web") return leave();
    Alert.alert(t.forms.unsavedTitle, t.forms.unsavedText, [
      { text: t.forms.keepEditing, style: "cancel" },
      { text: t.forms.discard, style: "destructive", onPress: leave },
    ]);
  });

  return () => {
    setReleased(true);
    disable();
  };
}
