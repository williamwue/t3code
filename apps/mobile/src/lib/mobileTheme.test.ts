import { nyxPlusStyles } from "./nyxPlus";
import { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import type { EnvironmentTheme } from "@t3tools/contracts/server";
import {
  mobileThemeCatalog,
  environmentSelectionPatch,
  mobileEnvironmentTheme,
  readMobileEnvironmentTheme,
  resolveMobileEnvironmentTheme,
} from "./environmentTheme";
import { describe, expect, it } from "vite-plus/test";
import {
  BUILT_IN_THEMES,
  T3_CHAT_THEME,
  T3_CODE_LIGHT_THEME_COLORS,
  T3_CODE_DARK_THEME_COLORS,
  MOBILE_THEME_IDS,
  getThemeColorsForAppearance,
} from "@t3tools/shared/themePalettes";
import {
  readDefaultMobileThemeVariables,
  readGeneratedMobileThemeVariables,
} from "./mobileTheme.test-support";
import { getMobileThemeRuntimeVariables } from "./mobileThemeVariables";

import {
  createMobileThemeVariables,
  DEFAULT_MOBILE_THEME_ID,
  flattenThemeColor,
  getMobileThemeVariables,
  resolveMobileThemeIds,
  themeColorWithAlpha,
  themeColorToNativeColor,
} from "./mobileTheme";

function relativeLuminance(hex: string): number {
  const channels = hex
    .slice(1)
    .match(/.{2}/g)!
    .map((channel) => Number.parseInt(channel, 16) / 255)
    .map((channel) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4));
  return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!;
}

function contrastRatio(first: string, second: string): number {
  const firstLuminance = relativeLuminance(first);
  const secondLuminance = relativeLuminance(second);
  return (
    (Math.max(firstLuminance, secondLuminance) + 0.05) /
    (Math.min(firstLuminance, secondLuminance) + 0.05)
  );
}

describe("mobile themes", () => {
  it("applies only palette colors and follows updates from the selected server until deletion", () => {
    const id = EnvironmentId.make("mac");
    const other = EnvironmentId.make("other");
    const published: EnvironmentTheme = {
      id: "nyx-plus",
      name: "Nyx Plus",
      appearance: "dark",
      colors: {
        canvas: "#000",
        messageAction: "#7f78e6",
        messageSurface: "#1e1b48",
        text: "var(--remote)",
        extra: "#ffffff",
      },
      css: "body { color: red }",
      background: "image",
    };
    expect(mobileEnvironmentTheme(id, published, "light")).toBeNull();
    const selected = mobileEnvironmentTheme(id, published, "dark");
    expect(selected).toEqual({
      environmentId: id,
      themeId: "nyx-plus",
      name: "Nyx Plus",
      colors: { canvas: "#000000", messageAction: "#7f78e6", messageSurface: "#1e1b48" },
    });
    expect(nyxPlusStyles("android", "dark", selected)).not.toBeNull();
    expect(nyxPlusStyles("ios", "dark", selected)).toBeNull();
    expect(nyxPlusStyles("android", "light", selected)).toBeNull();
    expect(nyxPlusStyles("android", "dark", null)).toBeNull();
    expect(nyxPlusStyles("android", "dark", { ...selected!, themeId: "other" })).toBeNull();
    const restored = readMobileEnvironmentTheme({
      ...selected,
      colors: published.colors,
      css: published.css,
    });
    expect(restored).toEqual(selected);
    const updated = { ...published, colors: { canvas: "#112233" } };
    const configs = new Map([[other, { environmentThemes: [updated] }]]);
    const offline = resolveMobileEnvironmentTheme(restored, "dark", configs);
    const local = { light: "iris", dark: "material-you" } as const;
    const active = mobileThemeCatalog(local, [], { dark: offline, light: null });
    const variables = getMobileThemeRuntimeVariables(
      active.themeIds.dark,
      "dark",
      "android",
      active.customThemes,
    );
    expect(variables["--color-screen"]).toBe("#000000");
    expect(variables["--color-primary"]).toBe("#7f78e6");
    expect(variables["--color-user-bubble"]).toBe("#1e1b48");
    configs.set(id, { environmentThemes: [updated] });
    expect(resolveMobileEnvironmentTheme(restored, "dark", configs)?.colors.canvas).toBe("#112233");
    configs.set(id, { environmentThemes: [] });
    const removed = resolveMobileEnvironmentTheme(restored, "dark", configs);
    expect(removed).toBeNull();
    expect(mobileThemeCatalog(local, [], { dark: removed, light: null }).themeIds).toEqual(local);
    expect(environmentSelectionPatch(active.customThemes[0])).toEqual({
      darkEnvironmentTheme: null,
    });
    expect(environmentSelectionPatch()).toEqual({});
  });

  it("selects a seed palette or its opposite variant without mixing appearances", () => {
    const id = EnvironmentId.make("laptop");
    const theme: EnvironmentTheme = {
      id: "night",
      name: "Night",
      appearance: "dark",
      canvas: "#123",
      accent: "#abc",
      variants: { light: { canvas: "oklch(1 0 0)", accent: "#123456" } },
    };
    const local = { light: "iris", dark: "iris" } as const;
    const choices = {
      light: mobileEnvironmentTheme(id, theme, "light"),
      dark: mobileEnvironmentTheme(id, theme, "dark"),
    };
    const { themeIds, customThemes } = mobileThemeCatalog(local, [], choices);
    expect(themeIds.light).toBe(themeIds.dark);
    expect(customThemes).toHaveLength(1);
    expect(environmentSelectionPatch(customThemes[0])).toEqual({
      lightEnvironmentTheme: null,
      darkEnvironmentTheme: null,
    });
    const collision = mobileThemeCatalog(local, customThemes, choices);
    expect(collision.themeIds.dark).not.toBe(themeIds.dark);
    const other = mobileThemeCatalog(local, [], {
      ...choices,
      light: mobileEnvironmentTheme(EnvironmentId.make("other"), theme, "light"),
    });
    expect(other.themeIds.light).not.toBe(other.themeIds.dark);
    const variables = (appearance: "light" | "dark") =>
      getMobileThemeRuntimeVariables(themeIds[appearance], appearance, "android", customThemes);
    expect(variables("dark")["--color-primary"]).toBe("#aabbcc");
    expect(variables("light")["--color-screen"]).toBe("#ffffff");
    expect(variables("light")["--color-primary"]).toBe("#123456");
  });

  it("declares every runtime theme variable in the static stylesheet", () => {
    const generatedVariables = createMobileThemeVariables(T3_CHAT_THEME.colors, "light");
    expect(Object.keys(readDefaultMobileThemeVariables("light")).sort()).toEqual(
      Object.keys(generatedVariables).sort(),
    );
    expect(Object.keys(readDefaultMobileThemeVariables("dark")).sort()).toEqual(
      Object.keys(generatedVariables).sort(),
    );
  });

  it.each(MOBILE_THEME_IDS)("uses the web color roles for %s in both appearances", (themeId) => {
    for (const appearance of ["light", "dark"] as const) {
      const theme = BUILT_IN_THEMES.find((candidate) => candidate.id === themeId);
      const colors = theme
        ? getThemeColorsForAppearance(theme, appearance)!
        : appearance === "dark"
          ? T3_CODE_DARK_THEME_COLORS
          : T3_CODE_LIGHT_THEME_COLORS;
      const variables =
        themeId === DEFAULT_MOBILE_THEME_ID
          ? readDefaultMobileThemeVariables(appearance)
          : getMobileThemeVariables(themeId, appearance);
      expect(variables["--color-screen"]).toBe(themeColorToNativeColor(colors.canvas));
      expect(variables["--color-thread-canvas"]).toBe(variables["--color-screen"]);
      expect(variables["--color-drawer"]).toBe(themeColorToNativeColor(colors.sidebar));
      expect(variables["--color-thread-hover"]).toBe(
        themeColorToNativeColor(colors.sidebarRowHover),
      );
      expect(variables["--color-card"]).toBe(themeColorToNativeColor(colors.surface));
      expect(variables["--color-composer-surface"]).toBe(
        themeColorWithAlpha(variables["--color-grouped-card"], appearance === "dark" ? 0.9 : 0.94),
      );
      expect(variables["--color-thread-selected"]).toBe(
        themeColorToNativeColor(colors.sidebarRowActive),
      );
      expect(variables["--color-thread-selected-foreground"]).toBe(
        themeColorToNativeColor(colors.sidebarForeground),
      );
      expect(variables["--color-primary"]).toBe(themeColorToNativeColor(colors.messageAction));
      if (themeId !== DEFAULT_MOBILE_THEME_ID) {
        expect(variables["--color-user-bubble"]).toBe(
          themeColorToNativeColor(colors.messageSurface),
        );
      }
      expect(
        contrastRatio(variables["--color-foreground"], variables["--color-screen"]),
      ).toBeGreaterThanOrEqual(4.5);
      for (const [foreground, surface] of [
        ["--color-drawer-foreground", "--color-drawer"],
        ["--color-drawer-foreground-muted", "--color-drawer"],
        ["--color-drawer-foreground", "--color-thread-hover"],
        ["--color-drawer-foreground-muted", "--color-thread-hover"],
        ["--color-thread-selected-foreground-muted", "--color-thread-selected"],
        ["--color-primary-foreground", "--color-primary"],
        ["--color-primary-text", "--color-screen"],
        ["--color-primary-text", "--color-card"],
        ["--color-primary-text", "--color-card-alt"],
        ["--color-primary-text", "--color-sheet-solid"],
        ["--color-foreground", "--color-sheet-solid"],
        ["--color-foreground-muted", "--color-sheet-solid"],
        ["--color-primary-text", "--color-grouped-card"],
        ["--color-foreground", "--color-grouped-card"],
        ["--color-foreground-muted", "--color-grouped-card"],
        ["--color-placeholder", "--color-grouped-card"],
        ["--color-secondary-foreground", "--color-secondary"],
        ["--color-user-bubble-foreground", "--color-user-bubble"],
        ["--color-warning-foreground", "--color-warning"],
        ["--color-danger-foreground", "--color-danger"],
        ["--color-md-body", "--color-screen"],
        ["--color-md-strong", "--color-screen"],
        ["--color-md-link", "--color-screen"],
        ["--color-md-code-text", "--color-md-code-bg"],
      ] as const) {
        expect(
          contrastRatio(variables[foreground], variables[surface]),
          `${appearance}: ${foreground} on ${surface}`,
        ).toBeGreaterThanOrEqual(4.5);
      }
      expect(
        contrastRatio(
          variables["--color-thread-selected-foreground"],
          variables["--color-thread-selected"],
        ),
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(MOBILE_THEME_IDS)("separates %s filled groups from their sheets", (themeId) => {
    for (const appearance of ["light", "dark"] as const) {
      const generated = readGeneratedMobileThemeVariables(
        themeId === DEFAULT_MOBILE_THEME_ID ? appearance : `${themeId}-${appearance}`,
      );
      expect(generated).toEqual(getMobileThemeVariables(themeId, appearance));
      for (const platform of ["ios", "android"]) {
        const variables = getMobileThemeRuntimeVariables(themeId, appearance, platform);
        const sheet = variables["--color-sheet-solid"];
        const group = variables["--color-grouped-card"];
        expect(
          contrastRatio(group, sheet),
          `${platform} ${appearance}: grouped surface on sheet`,
        ).toBeGreaterThanOrEqual(1.025);
        for (const role of [
          "--color-foreground",
          "--color-foreground-secondary",
          "--color-foreground-muted",
          "--color-placeholder",
          "--color-primary-text",
        ] as const) {
          expect(
            contrastRatio(variables[role], group),
            `${platform} ${appearance}: ${role} on grouped surface`,
          ).toBeGreaterThanOrEqual(4.5);
        }
        if (platform === "android") {
          const header = flattenThemeColor(variables["--color-header"], sheet);
          for (const role of ["--color-header-foreground", "--color-foreground-muted"] as const) {
            expect(
              contrastRatio(variables[role], header),
              `${appearance}: ${role} on Android header`,
            ).toBeGreaterThanOrEqual(4.5);
          }
          if (appearance === "dark") {
            for (const surface of [variables["--color-screen"], header]) {
              expect(
                contrastRatio(group, surface),
                `dark grouped surface on Android ${surface}`,
              ).toBeGreaterThanOrEqual(1.2);
            }
          }
        }
        const selected = variables["--color-thread-selected"];
        expect(
          contrastRatio(selected, flattenThemeColor(variables["--color-drawer"], sheet)),
          `${platform} ${appearance}: selected row on drawer`,
        ).toBeGreaterThanOrEqual(1.2);
        for (const role of [
          "--color-thread-selected-foreground",
          "--color-thread-selected-foreground-muted",
        ] as const) {
          expect(
            contrastRatio(variables[role], selected),
            `${platform} ${appearance}: ${role} on selected row`,
          ).toBeGreaterThanOrEqual(4.5);
        }
        expect(
          contrastRatio(variables["--color-foreground-muted"], variables["--color-secondary"]),
          `${platform} ${appearance}: muted label on secondary surface`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("migrates one theme choice to both appearances and preserves independent choices", () => {
    expect(resolveMobileThemeIds({ themeId: "grove" })).toEqual({
      light: "grove",
      dark: "grove",
    });
    expect(
      resolveMobileThemeIds({ themeId: "grove", lightThemeId: "iris", darkThemeId: "ocean" }),
    ).toEqual({ light: "iris", dark: "ocean" });
    expect(resolveMobileThemeIds({ themeId: "grove", lightThemeId: "missing" })).toEqual({
      light: DEFAULT_MOBILE_THEME_ID,
      dark: "grove",
    });
  });
});
