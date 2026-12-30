import { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import { EnvironmentThemeId, type EnvironmentTheme } from "@t3tools/contracts/server";
import {
  THEME_COLOR_ROLES,
  UNPUBLISHABLE_THEME_IDS,
  type ThemeDefinition,
  type ThemeColors,
  type ThemeColorRole,
} from "@t3tools/shared/themePalettes";
import * as Schema from "effect/Schema";
import {
  customMobileThemeId,
  mobileThemeAppearances,
  type MobileThemeIds,
  DEFAULT_MOBILE_THEME_ID,
  getMobileThemeColors,
  themeColorToNativeColor,
  themeColorWithContrast,
  type MobileThemeAppearance,
} from "./mobileTheme";

export interface MobileEnvironmentTheme {
  readonly environmentId: EnvironmentId;
  readonly themeId: string;
  readonly name: string;
  readonly colors: Partial<ThemeColors>;
}

const isEnvironmentId = Schema.is(EnvironmentId);
const isThemeId = Schema.is(EnvironmentThemeId);

function paletteColor(value: unknown) {
  if (typeof value !== "string" || value.length > 64) return undefined;
  if (/^#[a-f\d]{3,4}$/i.test(value)) {
    return "#" + value.slice(1).replace(/./g, "$&$&");
  }
  if (/^#[a-f\d]{6}(?:[a-f\d]{2})?$/i.test(value)) return value;
  const match = /^oklch\(([\d.]+)\s+([\d.]+)\s+(-?[\d.]+)(?:\s*\/\s*([\d.]+))?\)$/.exec(value);
  if (!match) return undefined;
  const [, lightness, chroma, hue, alpha = "1"] = match;
  if (
    ![lightness, chroma, hue, alpha].every((n) => Number.isFinite(Number(n))) ||
    Number(lightness) > 1 ||
    Number(chroma) > 1 ||
    Number(alpha) > 1
  )
    return undefined;
  return value;
}

function palette(value: unknown) {
  const colors: Partial<Record<ThemeColorRole, string>> = {};
  if (typeof value === "object" && value !== null) {
    for (const role of THEME_COLOR_ROLES) {
      const color = paletteColor((value as Record<string, unknown>)[role]);
      if (color) colors[role] = color;
    }
  }
  return colors;
}

export function readMobileEnvironmentTheme(value: unknown): MobileEnvironmentTheme | null {
  if (!value || typeof value !== "object") return null;
  const { environmentId, themeId, name, colors } = value as Partial<MobileEnvironmentTheme>;
  if (
    !isEnvironmentId(environmentId) ||
    !isThemeId(themeId) ||
    UNPUBLISHABLE_THEME_IDS.has(themeId) ||
    typeof name !== "string" ||
    !name.trim() ||
    name.length > 48
  )
    return null;
  const sanitized = palette(colors);
  return Object.keys(sanitized).length ? { environmentId, themeId, name, colors: sanitized } : null;
}

export function mobileEnvironmentTheme(
  environmentId: EnvironmentId,
  theme: EnvironmentTheme,
  appearance: MobileThemeAppearance,
): MobileEnvironmentTheme | null {
  if (UNPUBLISHABLE_THEME_IDS.has(theme.id)) return null;
  const primary = appearance === theme.appearance;
  const colors = palette(primary ? theme.colors : theme.variants?.[appearance]);
  if (primary && theme.canvas && theme.accent) {
    const canvas = paletteColor(theme.canvas);
    const accent = paletteColor(theme.accent);
    if (canvas && accent) {
      colors.canvas ??= canvas;
      colors.accent ??= accent;
    }
  }
  if (!Object.keys(colors).length) return null;
  return { environmentId, themeId: theme.id, name: theme.name, colors };
}

export function resolveMobileEnvironmentTheme(
  selected: MobileEnvironmentTheme | null | undefined,
  appearance: MobileThemeAppearance,
  configs: ReadonlyMap<
    EnvironmentId,
    { readonly environmentThemes?: readonly EnvironmentTheme[] | undefined }
  >,
) {
  if (!selected) return null;
  const themes = configs.get(selected.environmentId)?.environmentThemes;
  if (themes === undefined) return selected;
  const theme = themes.find((entry) => entry.id === selected.themeId);
  return theme ? mobileEnvironmentTheme(selected.environmentId, theme, appearance) : null;
}

export function environmentThemeColors(
  theme: MobileEnvironmentTheme,
  appearance: MobileThemeAppearance,
): ThemeColors {
  const base = getMobileThemeColors(DEFAULT_MOBILE_THEME_ID, appearance);
  const { colors } = theme;
  const accent = colors.accent ?? base.accent;
  const action = colors.messageAction ?? colors.accent ?? base.messageAction;
  return {
    ...base,
    ...colors,
    focus: colors.focus ?? accent,
    messageAction: action,
    messageActionForeground:
      colors.messageActionForeground ??
      (colors.messageAction ? undefined : colors.accentForeground) ??
      themeColorWithContrast(base.messageActionForeground, themeColorToNativeColor(action)),
  };
}

// Runtime only. Keep saved local choices intact for offline recovery and removal.
export function mobileThemeCatalog(
  local: MobileThemeIds,
  installed: readonly ThemeDefinition[],
  selected: Readonly<Record<MobileThemeAppearance, MobileEnvironmentTheme | null>>,
) {
  if (!selected.light && !selected.dark) return { themeIds: local, customThemes: installed };
  const themeIds = { ...local };
  const customThemes = [...installed];
  for (const appearance of ["light", "dark"] as const) {
    const theme = selected[appearance];
    if (!theme) continue;
    const colors = environmentThemeColors(theme, appearance);
    if (
      appearance === "dark" &&
      selected.light?.environmentId === theme.environmentId &&
      selected.light.themeId === theme.themeId
    ) {
      const index = customThemes.length - 1;
      customThemes[index] = { ...customThemes[index]!, variants: { dark: colors } };
      themeIds.dark = themeIds.light;
      continue;
    }
    let id = "env:" + JSON.stringify([theme.environmentId, theme.themeId]);
    while (customThemes.some((entry) => entry.id === id)) id += ":";
    customThemes.push({ id, label: theme.name, appearance, colors });
    themeIds[appearance] = customMobileThemeId({ id });
  }
  return { themeIds, customThemes };
}

export function environmentSelectionPatch(selected?: ThemeDefinition) {
  const modes = selected ? mobileThemeAppearances(selected) : [];
  return {
    ...(modes.includes("light") ? { lightEnvironmentTheme: null } : {}),
    ...(modes.includes("dark") ? { darkEnvironmentTheme: null } : {}),
  };
}
