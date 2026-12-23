/** Tap a photo to see all of it: event posters are cropped in the header, but people need the small print. */
import { Image } from "expo-image";
import { useState } from "react";
import { Modal, Pressable, ScrollView, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { t } from "@/i18n/de";
import type { Category, ImageRef } from "@/lib/types";
import { Cover } from "./cards";
import { Icon } from "./ui";

export function ZoomableCover({ image, category, height, label }: { image: ImageRef; category?: Category | null; height: number; label: string }) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const win = useWindowDimensions();
  // The cover shows the large version; list cards use the small one.
  const cover = <Cover image={image ? { url: image.url, small: image.url } : null} category={category} height={height} />;
  if (!image) return cover;
  const close = () => setOpen(false);
  return (
    <>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="imagebutton" accessibilityLabel={`${t.common.showImage}: ${label}`}>
        {cover}
        <View style={{ position: "absolute", right: 12, bottom: 12, width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(26,24,21,0.6)" }}>
          <Icon name="maximize-2" size={16} color="#ffffff" />
        </View>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
        <View style={{ flex: 1, backgroundColor: "#0f0e0c" }}>
          <ScrollView maximumZoomScale={4} minimumZoomScale={1} centerContent contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}>
            <Image source={{ uri: image.url }} style={{ width: win.width, height: win.height * 0.86 }} contentFit="contain" accessibilityLabel={label} />
          </ScrollView>
          <Pressable onPress={close} accessibilityRole="button" accessibilityLabel={t.common.close}
            style={{ position: "absolute", top: insets.top + 8, right: 12, width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.16)" }}>
            <Icon name="x" size={22} color="#ffffff" />
          </Pressable>
        </View>
      </Modal>
    </>
  );
}
