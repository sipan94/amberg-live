/** Scrollable screen for forms: moves up with the keyboard, jumps to the message after an error. */
import { useHeaderHeight } from "expo-router/react-navigation";
import { ReactNode, useEffect, useRef } from "react";
import { KeyboardAvoidingView, ScrollView, ScrollViewInstance } from "react-native";

import { space } from "@/theme";
import { FormError } from "./form";

export function FormScreen({ children, error }: { children: ReactNode; error?: string | null }) {
  const headerHeight = useHeaderHeight();
  const scroll = useRef<ScrollViewInstance>(null);

  // The send button is at the end of a long form; without this the message would appear off-screen.
  useEffect(() => {
    if (error) scroll.current?.scrollTo({ y: 0, animated: true });
  }, [error]);

  return (
    // "padding" on Android too: with edge-to-edge screens the system no longer makes room itself.
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={headerHeight}>
      <ScrollView
        ref={scroll}
        contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: space.xxl * 2, width: "100%", maxWidth: 680, alignSelf: "center" }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <FormError message={error} />
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
