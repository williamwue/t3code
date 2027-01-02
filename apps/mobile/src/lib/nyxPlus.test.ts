import { copyOfInstalledTheme, readMobileThemeImport } from "@t3tools/client-runtime/theme-editor";
import {
  T3_CODE_DARK_THEME_COLORS,
  T3_CODE_LIGHT_THEME_COLORS,
  type ThemeDefinition,
} from "@t3tools/shared/themePalettes";
import { describe, expect, it } from "vite-plus/test";

import { customMobileThemeId } from "./mobileTheme";
import { isNyxTheme, nyxPlusStyles } from "./nyxPlus";

function makeDualTheme(id: string, label: string): ThemeDefinition {
  return {
    id,
    label,
    appearance: "dark",
    colors: T3_CODE_DARK_THEME_COLORS,
    variants: { light: T3_CODE_LIGHT_THEME_COLORS },
  };
}

describe("nyxPlus", () => {
  it("recognizes Nyx and Nyx Plus themes including official imports and numbered copies", () => {
    const nyxSource = JSON.stringify({
      version: 1,
      name: "Nyx",
      appearance: "dark",
      colors: { canvas: "#000000", messageAction: "#7f78e6" },
      variants: { light: { canvas: "#f4f4ff", messageAction: "#594dc4" } },
    });
    const nyxPlusSource = JSON.stringify({
      version: 1,
      name: "Nyx Plus",
      appearance: "dark",
      colors: { canvas: "#000000", messageAction: "#7f78e6" },
      variants: { light: { canvas: "#f4f4ff", messageAction: "#594dc4" } },
    });

    const nyx = readMobileThemeImport(nyxSource, []).theme;
    const nyxPlus = readMobileThemeImport(nyxPlusSource, [nyx]).theme;
    const nyxPlusCopy1 = copyOfInstalledTheme(nyxPlus, [nyx, nyxPlus]);
    const nyxPlusCopy2 = copyOfInstalledTheme(nyxPlus, [nyx, nyxPlus, nyxPlusCopy1]);

    expect(isNyxTheme(nyx)).toBe(true);
    expect(isNyxTheme(nyxPlus)).toBe(true);
    expect(isNyxTheme(nyxPlusCopy1)).toBe(true);
    expect(isNyxTheme(nyxPlusCopy2)).toBe(true);
    expect(isNyxTheme({ id: "custom-id", label: "  NYX PLUS (2)  " })).toBe(true);
    expect(isNyxTheme({ id: "nyx-2", label: "NYX (2)" })).toBe(true);
    expect(isNyxTheme({ id: "custom-id", label: "Nyx+" })).toBe(true);
  });

  it("excludes nyxmas and unrelated themes", () => {
    expect(isNyxTheme({ id: "nyxmas", label: "Nyxmas" })).toBe(false);
    expect(isNyxTheme({ id: "nyxmas-1", label: "Nyxmas (1)" })).toBe(false);
    expect(isNyxTheme({ id: "nyxmas-plus", label: "Nyxmas Plus" })).toBe(false);
    expect(isNyxTheme({ id: "onyx", label: "Onyx" })).toBe(false);
    expect(isNyxTheme({ id: "nyx-blue", label: "Nyx Blue" })).toBe(false);
    expect(isNyxTheme({ id: "iris", label: "Iris" })).toBe(false);
    expect(isNyxTheme(null)).toBe(false);
    expect(isNyxTheme(undefined)).toBe(false);
  });

  it("returns distinct dark and light (Daylight) styles on Android for active Nyx custom themes", () => {
    const nyxPlus = makeDualTheme("nyx-plus", "Nyx Plus");
    const nyxmas = makeDualTheme("nyxmas", "Nyxmas");
    const customThemes = [nyxPlus, nyxmas];
    const nyxThemeId = customMobileThemeId(nyxPlus);

    const dark = nyxPlusStyles("android", "dark", nyxThemeId, customThemes);
    expect(dark).not.toBeNull();
    expect(dark?.appearance).toBe("dark");
    expect(dark?.backdrop.backgroundColor).toBe("#000");
    expect(dark?.backdrop.gridColor).toBe("#000");
    expect(dark?.mark.color).toBe("#c6c2ff");
    expect(dark?.composer.backgroundColor).toBe("#0b0a1ee6");

    const light = nyxPlusStyles("android", "light", nyxThemeId, customThemes);
    expect(light).not.toBeNull();
    expect(light?.appearance).toBe("light");
    expect(light?.backdrop.backgroundColor).toBe("#f4f4ff");
    expect(light?.backdrop.gridColor).toBe("#ffffff");
    expect(light?.mark.color).toBe("#5545c4");
    expect(light?.action.backgroundColor).toBe("#5145bd");
    expect(light?.selected.backgroundColor).toBe("#5844bb22");

    expect(nyxPlusStyles("ios", "dark", nyxThemeId, customThemes)).toBeNull();
    expect(nyxPlusStyles("ios", "light", nyxThemeId, customThemes)).toBeNull();
    expect(nyxPlusStyles("web", "dark", nyxThemeId, customThemes)).toBeNull();
    expect(nyxPlusStyles("android", "dark", "t3-code", customThemes)).toBeNull();
    expect(nyxPlusStyles("android", "dark", "material-you", customThemes)).toBeNull();
    expect(nyxPlusStyles("android", "light", "iris", customThemes)).toBeNull();
    expect(nyxPlusStyles("android", "dark", customMobileThemeId(nyxmas), customThemes)).toBeNull();
    expect(nyxPlusStyles("android", "dark", "custom:nyx-plus", [])).toBeNull();
  });

  it("does not activate light styles for a dark-only Nyx theme", () => {
    const darkOnly: ThemeDefinition = {
      id: "nyx",
      label: "Nyx",
      appearance: "dark",
      colors: T3_CODE_DARK_THEME_COLORS,
    };
    const id = customMobileThemeId(darkOnly);

    expect(nyxPlusStyles("android", "dark", id, [darkOnly])?.appearance).toBe("dark");
    expect(nyxPlusStyles("android", "light", id, [darkOnly])).toBeNull();
  });
});
