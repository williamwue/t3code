import type { ViewStyle } from "react-native";
import type { MobileEnvironmentTheme } from "./environmentTheme";
import type { MobileThemeAppearance } from "./mobileTheme";

const inset = "inset 0 -14px 22px -16px #7864ff8c, inset 0 1px 0 #ffffff0a";
const styles = {
  composer: {
    backgroundColor: "#0b0a1ee6",
    experimental_backgroundImage: "linear-gradient(90deg, #8a7fe830, #6f8cff12 60%, #6f8cff05)",
    boxShadow: "inset 0 -18px 28px -20px #7864ff66, inset 0 1px 0 #ffffff0d",
  },
  bubble: {
    experimental_backgroundImage: "linear-gradient(90deg, #8a7fe83d, #6f8cff1a 60%, #6f8cff0a)",
    boxShadow: inset,
  },
  selected: {
    backgroundColor: "#0d0b26",
    experimental_backgroundImage: "linear-gradient(90deg, #8a7fe852, #6f8cff1f 60%, #6f8cff08)",
    boxShadow: inset,
  },
  action: {
    backgroundColor: "#0d0b26",
    experimental_backgroundImage: "linear-gradient(150deg, #8a7fe899, #6f8cff36 60%, #4a3cc426)",
    boxShadow: "inset 0 1px 0 #ffffff26, inset 0 -8px 14px -10px #a99fffcc",
  },
  stop: {
    backgroundColor: "#310f22",
    experimental_backgroundImage: "linear-gradient(150deg, #e0648f99, #e0648f26 60%, #a8325e26)",
    boxShadow: "inset 0 1px 0 #ffffff26, inset 0 -8px 14px -10px #ff7aa6cc",
  },
} satisfies Record<string, ViewStyle>;

export function nyxPlusStyles(
  platform: string,
  appearance: MobileThemeAppearance,
  theme: MobileEnvironmentTheme | null,
) {
  return platform === "android" && appearance === "dark" && theme?.themeId === "nyx-plus"
    ? styles
    : null;
}
