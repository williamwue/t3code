import {
  copyOfInstalledTheme,
  readMobileThemeImport,
  withMobileTheme,
} from "@t3tools/client-runtime/theme-editor";
import {
  T3_CODE_DARK_THEME_COLORS,
  T3_CODE_LIGHT_THEME_COLORS,
  type ThemeDefinition,
} from "@t3tools/shared/themePalettes";
import { describe, expect, it } from "vite-plus/test";

import {
  createMobileThemePairPatch,
  createMobileThemeSelectionPatch,
  customMobileThemeId,
  readSavedMobileThemes,
  resolveMobileThemeIds,
} from "./mobileTheme";
import { getMobileThemeRuntimeVariables } from "./mobileThemeVariables";
import {
  BUNDLED_NYX_PLUS_THEME,
  BUNDLED_NYX_PLUS_THEME_ID,
  createAndroidCustomThemesPatch,
  isBundledAndroidThemeWithoutOverride,
  isNyxTheme,
  nyxPlusStyles,
  withBundledAndroidThemes,
  withDefaultAndroidPreferences,
} from "./nyxPlus";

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

  it("provides a valid dual-appearance bundled Nyx Plus theme for runtime variables and Android visual styles", () => {
    expect(BUNDLED_NYX_PLUS_THEME.id).toBe("nyx-plus");
    expect(BUNDLED_NYX_PLUS_THEME.label).toBe("Nyx Plus");
    expect(BUNDLED_NYX_PLUS_THEME.appearance).toBe("dark");
    expect(BUNDLED_NYX_PLUS_THEME_ID).toBe(customMobileThemeId(BUNDLED_NYX_PLUS_THEME));
    expect(readSavedMobileThemes([BUNDLED_NYX_PLUS_THEME])).toEqual([BUNDLED_NYX_PLUS_THEME]);

    const bundledThemes = withBundledAndroidThemes("android", []);
    const darkVars = getMobileThemeRuntimeVariables(
      BUNDLED_NYX_PLUS_THEME_ID,
      "dark",
      "android",
      bundledThemes,
    );
    const lightVars = getMobileThemeRuntimeVariables(
      BUNDLED_NYX_PLUS_THEME_ID,
      "light",
      "android",
      bundledThemes,
    );
    expect(darkVars["--color-screen"]).toBe("#000000");
    expect(lightVars["--color-screen"]).not.toBe("#000000");
    expect(lightVars["--color-screen"]).toMatch(/^#[\da-f]{6}$/);

    expect(
      nyxPlusStyles("android", "dark", BUNDLED_NYX_PLUS_THEME_ID, bundledThemes)?.appearance,
    ).toBe("dark");
    expect(
      nyxPlusStyles("android", "light", BUNDLED_NYX_PLUS_THEME_ID, bundledThemes)?.appearance,
    ).toBe("light");
    expect(nyxPlusStyles("ios", "dark", BUNDLED_NYX_PLUS_THEME_ID, bundledThemes)).toBeNull();
    expect(nyxPlusStyles("ios", "light", BUNDLED_NYX_PLUS_THEME_ID, bundledThemes)).toBeNull();

    const imported = readMobileThemeImport(
      JSON.stringify({
        version: 1,
        name: "Nyx Plus",
        appearance: "dark",
        colors: { canvas: "#010104", messageAction: "#7f78e6" },
        variants: { light: { canvas: "#f5f4ff", messageAction: "#594dc4" } },
      }),
      bundledThemes,
    );
    expect(imported.replaces).toBe(true);
    expect(imported.theme.id).toBe("nyx-plus");
  });

  it("defaults empty Android preferences to Nyx Plus while preserving single and dual theme switches", () => {
    expect(resolveMobileThemeIds(withDefaultAndroidPreferences("android", {}))).toEqual({
      light: BUNDLED_NYX_PLUS_THEME_ID,
      dark: BUNDLED_NYX_PLUS_THEME_ID,
    });
    expect(resolveMobileThemeIds(withDefaultAndroidPreferences("ios", {}))).toEqual({
      light: "t3-code",
      dark: "t3-code",
    });

    // Switching only light back to T3 Code keeps dark on Nyx Plus.
    const selectedFromDefault = resolveMobileThemeIds(withDefaultAndroidPreferences("android", {}));
    const lightOnlyPatch = createMobileThemeSelectionPatch(
      selectedFromDefault,
      "dark",
      "light",
      "t3-code",
    );
    expect(lightOnlyPatch).toEqual({
      lightThemeId: "t3-code",
      darkThemeId: BUNDLED_NYX_PLUS_THEME_ID,
      themeId: BUNDLED_NYX_PLUS_THEME_ID,
    });
    expect(resolveMobileThemeIds(withDefaultAndroidPreferences("android", lightOnlyPatch))).toEqual(
      {
        light: "t3-code",
        dark: BUNDLED_NYX_PLUS_THEME_ID,
      },
    );

    // Switching both appearances away to T3 Code or Material You persists cleanly.
    const t3CodePair = createMobileThemePairPatch("t3-code");
    expect(resolveMobileThemeIds(withDefaultAndroidPreferences("android", t3CodePair))).toEqual({
      light: "t3-code",
      dark: "t3-code",
    });

    const materialYouPair = createMobileThemePairPatch("material-you");
    expect(
      resolveMobileThemeIds(withDefaultAndroidPreferences("android", materialYouPair)),
    ).toEqual({
      light: "material-you",
      dark: "material-you",
    });
  });

  it("prioritizes user Nyx Plus overrides, reverts on delete, and keeps persistence hygienic", () => {
    const nordDarkOnly: ThemeDefinition = {
      id: "nord",
      label: "Nord",
      appearance: "dark",
      colors: T3_CODE_DARK_THEME_COLORS,
    };

    // Adding an unrelated theme must not redundantly persist the bundled Nyx Plus theme,
    // and keeps the untouched light appearance on Nyx Plus.
    const addNordPatch = createAndroidCustomThemesPatch(
      "android",
      {},
      withMobileTheme([], nordDarkOnly),
      "dark",
      nordDarkOnly,
    );
    expect(addNordPatch.customThemes).toEqual([nordDarkOnly]);
    expect(addNordPatch.lightThemeId).toBe(BUNDLED_NYX_PLUS_THEME_ID);
    expect(addNordPatch.darkThemeId).toBe("custom:nord");
    expect(addNordPatch.themeId).toBe("custom:nord");

    // Reference stability when storedThemes is empty or unchanged.
    expect(withBundledAndroidThemes("android", [])).toBe(withBundledAndroidThemes("android", []));
    expect(isBundledAndroidThemeWithoutOverride("android", "nyx-plus", [])).toBe(true);
    expect(isBundledAndroidThemeWithoutOverride("android", "nyx-plus", [nordDarkOnly])).toBe(true);
    expect(isBundledAndroidThemeWithoutOverride("android", "nord", [nordDarkOnly])).toBe(false);
    expect(isBundledAndroidThemeWithoutOverride("ios", "nyx-plus", [])).toBe(false);

    // Importing/editing a user override for nyx-plus takes precedence over the bundled definition.
    const userNyxOverride: ThemeDefinition = {
      ...BUNDLED_NYX_PLUS_THEME,
      label: "Nyx Plus Custom",
    };
    const overridePatch = createAndroidCustomThemesPatch(
      "android",
      {},
      withMobileTheme([], userNyxOverride),
      "dark",
      userNyxOverride,
    );
    expect(overridePatch.customThemes).toEqual([userNyxOverride]);
    expect(
      isBundledAndroidThemeWithoutOverride("android", "nyx-plus", overridePatch.customThemes),
    ).toBe(false);
    const mergedWithOverride = withBundledAndroidThemes("android", overridePatch.customThemes);
    expect(mergedWithOverride).toBe(overridePatch.customThemes);
    expect(mergedWithOverride.find((theme) => theme.id === "nyx-plus")?.label).toBe(
      "Nyx Plus Custom",
    );

    // Removing the user override falls back smoothly to the bundled Nyx Plus theme.
    const removeOverridePatch = createAndroidCustomThemesPatch(
      "android",
      overridePatch,
      overridePatch.customThemes.filter((theme) => theme.id !== "nyx-plus"),
      "dark",
    );
    expect(removeOverridePatch.customThemes).toEqual([]);
    expect(removeOverridePatch.lightThemeId).toBe(BUNDLED_NYX_PLUS_THEME_ID);
    expect(removeOverridePatch.darkThemeId).toBe(BUNDLED_NYX_PLUS_THEME_ID);
    expect(withBundledAndroidThemes("android", removeOverridePatch.customThemes)[0]).toBe(
      BUNDLED_NYX_PLUS_THEME,
    );
  });
});
