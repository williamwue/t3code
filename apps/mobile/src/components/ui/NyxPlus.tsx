import { T3Wordmark } from "../T3Wordmark";
import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";
import Svg, { Defs, Path, Pattern, Rect } from "react-native-svg";
import { useNyxPlus } from "../../features/settings/appearance/AppearancePreferencesProvider";

export function NyxBackdrop({ surface }: { readonly surface: "empty" | "chat" | "list" }) {
  if (!useNyxPlus()) return null;
  return (
    <View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, { backgroundColor: "#000" }]}
    >
      <Image
        source={require("../../../assets/nyx-plus.webp")}
        contentFit="cover"
        contentPosition="center"
        style={[
          StyleSheet.absoluteFill,
          { opacity: surface === "empty" ? 0.94 : surface === "chat" ? 0.32 : 0.43 },
        ]}
      />
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id="grid" patternUnits="userSpaceOnUse" width={4} height={4}>
            <Path d="M0 4V0H4" stroke="#000" strokeWidth={1.5} fill="none" />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#grid)" />
      </Svg>
    </View>
  );
}

export function NyxOverlay({
  surface,
  radius,
}: {
  readonly surface: "bubble" | "composer";
  readonly radius: number;
}) {
  const nyx = useNyxPlus();
  if (!nyx) return null;
  return (
    <View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, nyx[surface], { borderRadius: radius }]}
    />
  );
}

export function NyxMark() {
  if (!useNyxPlus()) return null;
  return (
    <View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      style={{
        width: "75%",
        maxWidth: 224,
        height: 134,
        marginBottom: 18,
        flexShrink: 1,
        opacity: 0.62,
      }}
    >
      <T3Wordmark height="100%" color="#c6c2ff" />
    </View>
  );
}
