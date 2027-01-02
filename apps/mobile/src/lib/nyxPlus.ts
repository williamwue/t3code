import { getThemeColorsForAppearance, type ThemeDefinition } from "@t3tools/shared/themePalettes";
import type { ViewStyle } from "react-native";

import {
  findCustomMobileTheme,
  type MobileThemeAppearance,
  type MobileThemeId,
} from "./mobileTheme";

export type NyxBackdropSurface = "empty" | "chat" | "list";

export interface NyxPlusBackdropStyle {
  readonly backgroundColor: string;
  readonly opacity: Readonly<Record<NyxBackdropSurface, number>>;
  readonly gridColor: string;
  readonly gridOpacity: number;
  readonly gridStrokeWidth: number;
}

export interface NyxPlusMarkStyle {
  readonly color: string;
  readonly opacity: number;
}

export interface NyxPlusTheme {
  readonly appearance: MobileThemeAppearance;
  readonly backdrop: NyxPlusBackdropStyle;
  readonly mark: NyxPlusMarkStyle;
  readonly composer: ViewStyle;
  readonly bubble: ViewStyle;
  readonly selected: ViewStyle;
  readonly action: ViewStyle;
  readonly stop: ViewStyle;
}

const DARK_INSET = "inset 0 -14px 22px -16px #7864ff8c, inset 0 1px 0 #ffffff0a";
const LIGHT_INSET = "inset 0 -12px 20px -16px #675dd559, inset 0 1px 0 #ffffffd9";

const NYX_THEMES = {
  dark: {
    appearance: "dark",
    backdrop: {
      backgroundColor: "#000",
      opacity: { empty: 0.94, chat: 0.32, list: 0.43 },
      gridColor: "#000",
      gridOpacity: 1,
      gridStrokeWidth: 1.5,
    },
    mark: {
      color: "#c6c2ff",
      opacity: 0.62,
    },
    composer: {
      backgroundColor: "#0b0a1ee6",
      experimental_backgroundImage: "linear-gradient(90deg, #8a7fe830, #6f8cff12 60%, #6f8cff05)",
      boxShadow: "inset 0 -18px 28px -20px #7864ff66, inset 0 1px 0 #ffffff0d",
    },
    bubble: {
      experimental_backgroundImage: "linear-gradient(90deg, #8a7fe83d, #6f8cff1a 60%, #6f8cff0a)",
      boxShadow: DARK_INSET,
    },
    selected: {
      backgroundColor: "#0d0b26",
      experimental_backgroundImage: "linear-gradient(90deg, #8a7fe852, #6f8cff1f 60%, #6f8cff08)",
      boxShadow: DARK_INSET,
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
  },
  light: {
    appearance: "light",
    backdrop: {
      backgroundColor: "#f4f4ff",
      opacity: { empty: 0.86, chat: 0.26, list: 0.38 },
      gridColor: "#ffffff",
      gridOpacity: 0.6,
      gridStrokeWidth: 1.25,
    },
    mark: {
      color: "#5545c4",
      opacity: 0.34,
    },
    composer: {
      backgroundColor: "#fbfbffe8",
      experimental_backgroundImage: "linear-gradient(90deg, #ad9df929, #c5d5ff24 60%, #ffffff4d)",
      boxShadow: "inset 0 -16px 26px -22px #8174df40, inset 0 1px 0 #ffffff",
    },
    bubble: {
      experimental_backgroundImage: "linear-gradient(90deg, #ad9df93d, #c5d5ff36 60%, #ffffff40)",
      boxShadow: LIGHT_INSET,
    },
    selected: {
      backgroundColor: "#5844bb22",
      experimental_backgroundImage: "linear-gradient(90deg, #ad9df938, #c5d5ff2e 60%, #ffffff2e)",
      boxShadow: LIGHT_INSET,
    },
    action: {
      backgroundColor: "#5145bd",
      experimental_backgroundImage: "linear-gradient(150deg, #8676ed, #5145bd)",
      boxShadow: "inset 0 1px 0 #ffffff47, inset 0 -8px 14px -10px #8e7dffcc",
    },
    stop: {
      backgroundColor: "#fde6ec",
      experimental_backgroundImage: "linear-gradient(150deg, #ffd6e2, #fce8ee 65%, #f7d6e4)",
      boxShadow: "inset 0 1px 0 #ffffffd9, inset 0 -8px 14px -10px #e0648f80",
    },
  },
} satisfies Record<MobileThemeAppearance, NyxPlusTheme>;

const NYX_THEME_ID_PATTERN = /^nyx(?:-plus)?(?:-\d+)?$/;
const NYX_THEME_LABEL_PATTERN = /^nyx(?:[\s-]+plus|\s*\+)?(?:\s*(?:\(\d+\)|\d+))?$/;

export function isNyxTheme(
  theme: Pick<ThemeDefinition, "id" | "label"> | null | undefined,
): boolean {
  if (!theme) return false;
  const id = theme.id.trim().toLowerCase();
  const label = theme.label.trim().toLowerCase();
  return NYX_THEME_ID_PATTERN.test(id) || NYX_THEME_LABEL_PATTERN.test(label);
}

export function nyxPlusStyles(
  platform: string,
  appearance: MobileThemeAppearance,
  themeId: MobileThemeId,
  customThemes: ReadonlyArray<ThemeDefinition>,
): NyxPlusTheme | null {
  if (platform !== "android") return null;
  const theme = findCustomMobileTheme(themeId, customThemes);
  if (!theme || !isNyxTheme(theme)) return null;
  if (getThemeColorsForAppearance(theme, appearance) === null) return null;
  return NYX_THEMES[appearance];
}
