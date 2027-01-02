import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";
import Svg, { Defs, Path, Pattern, Rect } from "react-native-svg";

import { useNyxPlus } from "../../features/settings/appearance/AppearancePreferencesProvider";
import type { NyxBackdropSurface } from "../../lib/nyxPlus";
import { T3Wordmark } from "../T3Wordmark";

const NYX_WALLPAPERS = {
  dark: require("../../../assets/nyx-plus.webp"),
  light: require("../../../assets/nyx-plus-day.webp"),
} as const;

export function NyxBackdrop({ surface }: { readonly surface: NyxBackdropSurface }) {
  const nyx = useNyxPlus();
  if (!nyx) return null;
  const { backdrop } = nyx;
  return (
    <View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, { backgroundColor: backdrop.backgroundColor }]}
    >
      <Image
        source={NYX_WALLPAPERS[nyx.appearance]}
        contentFit="cover"
        contentPosition="center"
        style={[StyleSheet.absoluteFill, { opacity: backdrop.opacity[surface] }]}
      />
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id="grid" patternUnits="userSpaceOnUse" width={4} height={4}>
            <Path
              d="M0 4V0H4"
              stroke={backdrop.gridColor}
              strokeOpacity={backdrop.gridOpacity}
              strokeWidth={backdrop.gridStrokeWidth}
              fill="none"
            />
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
  const nyx = useNyxPlus();
  if (!nyx) return null;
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
        opacity: nyx.mark.opacity,
      }}
    >
      <T3Wordmark height="100%" color={nyx.mark.color} />
    </View>
  );
}
