/** Description text with tappable web and e-mail addresses. */
import { TextProps } from "react-native";

import { linkify } from "@/lib/linkify";
import { mail, openWeb } from "@/lib/links";
import { useTheme } from "@/theme";
import { AppText } from "./ui";

export function RichText({ text, style }: { text: string; style?: TextProps["style"] }) {
  const theme = useTheme();
  return (
    <AppText style={style} selectable>
      {linkify(text).map((part, i) => part.href ? (
        <AppText key={i} accessibilityRole="link" style={{ color: theme.accentText, textDecorationLine: "underline" }}
          onPress={() => void (part.href!.startsWith("mailto:") ? mail(part.text) : openWeb(part.href!))}>
          {part.text}
        </AppText>
      ) : part.text)}
    </AppText>
  );
}
