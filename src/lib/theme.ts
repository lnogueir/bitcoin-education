import type { Accent, Bridge, CanvasMood, Tone } from "../schema/episode";
import { FONT_FAMILIES } from "./fonts";

export const CHANNEL_BRAND = {
  name: "UNPRINTABLE",
  mark: "21M · OPEN RULES",
} as const;

export const COLORS = {
  // Core Modern Press Pop tokens
  cream: "#FAF6EE",
  creamWarm: "#F2E9D8",
  creamCard: "#FFFFFF",
  creamAlt: "#EFE6D5",
  ink: "#111318",
  inkSecondary: "#3E4554",
  inkMuted: "#646D80",

  cobalt: "#0E1A38",
  cobaltMid: "#162957",
  cobaltBright: "#1D4ED8",
  cobaltSoft: "#C8D6F0",

  orange: "#FF6B00",
  orangeDeep: "#E55200",
  orangeGlow: "#FF7A1A",

  crimson: "#D92647",
  crimsonDeep: "#B81D38",
  crimsonDark: "#7A1024",
  crimsonBright: "#FF4D6D",

  emerald: "#009E73",
  emeraldBright: "#00E0A4",

  gold: "#FF6B00",
  goldLight: "#FFD166",
  highlighterYellow: "#FFE600",
  ivory: "#FAF6EE",
  muted: "#6B7280",
} as const;

export const FONTS = {
  display: FONT_FAMILIES.display,
  serif: FONT_FAMILIES.display,
  sans: FONT_FAMILIES.body,
  body: FONT_FAMILIES.body,
  mono: FONT_FAMILIES.mono,
} as const;

export type ResolvedCanvasMood = "light" | "deep" | "alert" | "pop";

export interface CanvasTheme {
  mood: ResolvedCanvasMood;
  isDark: boolean;
  bgFrom: string;
  bgTo: string;
  ribbonColor: string;
  ribbonAltColor: string;
  gridDotColor: string;
  spotlightColor: string;
  inkPrimary: string;
  inkSecondary: string;
  inkMuted: string;
  cardBg: string;
  cardAltBg: string;
  cardBorder: string;
  cardShadow: string;
  accent: string;
  accentBright: string;
  accentInk: string;
  accentSoft: string;
  accentBorder: string;
  accentGlow: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  captionText: string;
  captionStroke: string;
  captionPillBg: string;
  captionPillText: string;
  progressTrack: string;
  progressFill: string;
  positiveColor: string;
  negativeColor: string;
  neutralColor: string;
}

export interface AccentPalette {
  main: string;
  bright: string;
  soft: string;
  border: string;
  glow: string;
}

export function getAccentColor(accent: Accent = "orange"): string {
  switch (accent) {
    case "crimson":
      return COLORS.crimson;
    case "emerald":
      return COLORS.emerald;
    case "cobalt":
      return COLORS.cobaltBright;
    case "ivory":
      return COLORS.cream;
    case "gold":
    case "orange":
    default:
      return COLORS.orange;
  }
}

export function getAccentPalette(accent: Accent = "orange"): AccentPalette {
  switch (accent) {
    case "crimson":
      return {
        main: COLORS.crimson,
        bright: COLORS.crimsonBright,
        soft: "rgba(217, 38, 71, 0.14)",
        border: "rgba(217, 38, 71, 0.45)",
        glow: "rgba(217, 38, 71, 0.28)",
      };
    case "emerald":
      return {
        main: COLORS.emerald,
        bright: COLORS.emeraldBright,
        soft: "rgba(0, 158, 115, 0.14)",
        border: "rgba(0, 158, 115, 0.45)",
        glow: "rgba(0, 224, 164, 0.26)",
      };
    case "cobalt":
      return {
        main: COLORS.cobaltBright,
        bright: "#4F83FF",
        soft: "rgba(29, 78, 216, 0.14)",
        border: "rgba(29, 78, 216, 0.45)",
        glow: "rgba(79, 131, 255, 0.28)",
      };
    case "ivory":
      return {
        main: COLORS.cream,
        bright: "#FFFFFF",
        soft: "rgba(250, 246, 238, 0.16)",
        border: "rgba(250, 246, 238, 0.42)",
        glow: "rgba(250, 246, 238, 0.2)",
      };
    case "gold":
    case "orange":
    default:
      return {
        main: COLORS.orange,
        bright: COLORS.goldLight,
        soft: "rgba(255, 107, 0, 0.14)",
        border: "rgba(255, 107, 0, 0.48)",
        glow: "rgba(255, 107, 0, 0.28)",
      };
  }
}

export function getTonePalette(
  tone: Tone = "muted",
  isDark = true
): AccentPalette {
  if (tone === "muted") {
    return isDark
      ? {
          main: "#94A3B8",
          bright: "#CBD5E1",
          soft: "rgba(148, 163, 184, 0.16)",
          border: "rgba(203, 213, 225, 0.34)",
          glow: "rgba(148, 163, 184, 0.18)",
        }
      : {
          main: "#475569",
          bright: "#334155",
          soft: "rgba(71, 85, 105, 0.1)",
          border: "rgba(71, 85, 105, 0.32)",
          glow: "rgba(71, 85, 105, 0.15)",
        };
  }
  return getAccentPalette(tone);
}

function resolveAutoMood(
  accent: Accent = "orange",
  sceneIndex = 0
): ResolvedCanvasMood {
  // Energetic editorial rhythm: never traps consecutive beats in dull monochrome
  const rhythm: ResolvedCanvasMood[] = [
    "light",
    "deep",
    "light",
    "pop",
    "deep",
    "alert",
  ];

  if (accent === "crimson") {
    return sceneIndex % 2 === 1 ? "alert" : "light";
  }
  if (accent === "orange" && sceneIndex % 3 === 2) {
    return "pop";
  }
  if (accent === "cobalt") {
    return sceneIndex % 2 === 0 ? "deep" : "light";
  }
  return rhythm[sceneIndex % rhythm.length] ?? "light";
}

export function resolveCanvasTheme(
  canvas: CanvasMood | undefined,
  accent: Accent = "orange",
  sceneIndex = 0
): CanvasTheme {
  const mood: ResolvedCanvasMood =
    !canvas || canvas === "auto" ? resolveAutoMood(accent, sceneIndex) : canvas;

  if (mood === "light") {
    const accentHex =
      accent === "crimson"
        ? COLORS.crimson
        : accent === "emerald"
          ? COLORS.emerald
          : accent === "cobalt"
            ? COLORS.cobaltBright
            : COLORS.orange;
    const isOrangeAccent = accentHex === COLORS.orange;
    // Signal Orange (#FF6B00) achieves 7.28:1 AAA contrast with #111318 ink
    const accentForeground = isOrangeAccent ? COLORS.ink : COLORS.cream;

    return {
      mood: "light",
      isDark: false,
      bgFrom: COLORS.cream,
      bgTo: COLORS.creamWarm,
      ribbonColor: accentHex,
      ribbonAltColor: "rgba(17, 19, 24, 0.06)",
      gridDotColor: "rgba(17, 19, 24, 0.12)",
      spotlightColor:
        accent === "crimson"
          ? "rgba(217, 38, 71, 0.10)"
          : accent === "emerald"
            ? "rgba(0, 158, 115, 0.10)"
            : accent === "cobalt"
              ? "rgba(29, 78, 216, 0.10)"
              : "rgba(255, 107, 0, 0.12)",
      inkPrimary: COLORS.ink,
      inkSecondary: COLORS.inkSecondary,
      inkMuted: COLORS.inkMuted,
      cardBg: COLORS.creamCard,
      cardAltBg: COLORS.creamAlt,
      cardBorder: COLORS.ink,
      cardShadow: "0 14px 0 rgba(17, 19, 24, 0.12), 0 24px 44px rgba(17, 19, 24, 0.09)",
      accent: accentHex,
      accentBright: accentHex,
      accentInk: accentForeground,
      accentSoft:
        accent === "crimson"
          ? "rgba(217, 38, 71, 0.12)"
          : accent === "emerald"
            ? "rgba(0, 158, 115, 0.12)"
            : accent === "cobalt"
              ? "rgba(29, 78, 216, 0.12)"
              : "rgba(255, 107, 0, 0.14)",
      accentBorder: accentHex,
      accentGlow: "rgba(255, 107, 0, 0.24)",
      badgeBg: COLORS.ink,
      badgeText: COLORS.cream,
      badgeBorder: COLORS.ink,
      captionText: COLORS.ink,
      captionStroke: "rgba(250, 246, 238, 0.96)",
      captionPillBg: accentHex,
      captionPillText: accentForeground,
      progressTrack: "rgba(17, 19, 24, 0.16)",
      progressFill: accentHex,
      positiveColor: COLORS.emerald,
      negativeColor: COLORS.crimson,
      neutralColor: COLORS.inkMuted,
    };
  }

  if (mood === "deep") {
    const accentHex =
      accent === "crimson"
        ? COLORS.crimsonBright
        : accent === "emerald"
          ? COLORS.emeraldBright
          : accent === "gold"
            ? COLORS.goldLight
            : COLORS.orangeGlow;

    return {
      mood: "deep",
      isDark: true,
      bgFrom: COLORS.cobalt,
      bgTo: COLORS.cobaltMid,
      ribbonColor: accentHex,
      ribbonAltColor: "rgba(255, 255, 255, 0.06)",
      gridDotColor: "rgba(200, 214, 240, 0.18)",
      spotlightColor:
        accent === "emerald"
          ? "rgba(0, 224, 164, 0.16)"
          : accent === "crimson"
            ? "rgba(255, 77, 109, 0.18)"
            : "rgba(255, 122, 26, 0.18)",
      inkPrimary: COLORS.cream,
      inkSecondary: COLORS.cobaltSoft,
      inkMuted: "rgba(200, 214, 240, 0.72)",
      cardBg: "rgba(255, 255, 255, 0.08)",
      cardAltBg: "rgba(8, 15, 34, 0.54)",
      cardBorder: "rgba(250, 246, 238, 0.24)",
      cardShadow: "0 20px 54px rgba(4, 9, 24, 0.45)",
      accent: accentHex,
      accentBright:
        accent === "emerald"
          ? COLORS.emeraldBright
          : accent === "crimson"
            ? "#FF708A"
            : COLORS.goldLight,
      accentInk: COLORS.ink,
      accentSoft: "rgba(255, 122, 26, 0.18)",
      accentBorder: "rgba(255, 209, 102, 0.55)",
      accentGlow: "rgba(255, 122, 26, 0.34)",
      badgeBg: COLORS.cream,
      badgeText: COLORS.cobalt,
      badgeBorder: COLORS.cream,
      captionText: COLORS.cream,
      captionStroke: "rgba(9, 14, 30, 0.94)",
      captionPillBg: COLORS.highlighterYellow,
      captionPillText: COLORS.ink,
      progressTrack: "rgba(250, 246, 238, 0.22)",
      progressFill: COLORS.highlighterYellow,
      positiveColor: COLORS.emeraldBright,
      negativeColor: COLORS.crimsonBright,
      neutralColor: COLORS.cobaltSoft,
    };
  }

  if (mood === "alert") {
    return {
      mood: "alert",
      isDark: true,
      bgFrom: COLORS.crimsonDeep,
      bgTo: COLORS.crimsonDark,
      ribbonColor: COLORS.highlighterYellow,
      ribbonAltColor: "rgba(17, 19, 24, 0.16)",
      gridDotColor: "rgba(255, 214, 222, 0.2)",
      spotlightColor: "rgba(255, 230, 0, 0.16)",
      inkPrimary: COLORS.cream,
      inkSecondary: "#FFD6DE",
      inkMuted: "rgba(255, 214, 222, 0.78)",
      cardBg: "rgba(17, 19, 24, 0.30)",
      cardAltBg: "rgba(17, 19, 24, 0.48)",
      cardBorder: "rgba(250, 246, 238, 0.42)",
      cardShadow: "0 20px 54px rgba(56, 4, 15, 0.46)",
      accent: COLORS.highlighterYellow,
      accentBright: COLORS.highlighterYellow,
      accentInk: COLORS.ink,
      accentSoft: "rgba(255, 230, 0, 0.18)",
      accentBorder: "rgba(255, 230, 0, 0.65)",
      accentGlow: "rgba(255, 230, 0, 0.32)",
      badgeBg: COLORS.highlighterYellow,
      badgeText: COLORS.ink,
      badgeBorder: COLORS.ink,
      captionText: COLORS.cream,
      captionStroke: "rgba(42, 4, 12, 0.96)",
      captionPillBg: COLORS.highlighterYellow,
      captionPillText: COLORS.ink,
      progressTrack: "rgba(250, 246, 238, 0.26)",
      progressFill: COLORS.highlighterYellow,
      positiveColor: COLORS.emeraldBright,
      negativeColor: COLORS.highlighterYellow,
      neutralColor: "#FFD6DE",
    };
  }

  // mood === "pop" (Electric Signal Orange)
  return {
    mood: "pop",
    isDark: false,
    bgFrom: COLORS.orange,
    bgTo: COLORS.orangeDeep,
    ribbonColor: COLORS.ink,
    ribbonAltColor: "rgba(250, 246, 238, 0.16)",
    gridDotColor: "rgba(17, 19, 24, 0.16)",
    spotlightColor: "rgba(255, 240, 200, 0.24)",
    inkPrimary: COLORS.ink,
    inkSecondary: "#2B1404",
    inkMuted: "#472207",
    cardBg: COLORS.cream,
    cardAltBg: "rgba(17, 19, 24, 0.10)",
    cardBorder: COLORS.ink,
    cardShadow: "0 14px 0 rgba(17, 19, 24, 0.20), 0 24px 44px rgba(60, 20, 0, 0.22)",
    accent: COLORS.ink,
    accentBright: COLORS.cream,
    accentInk: COLORS.cream,
    accentSoft: "rgba(17, 19, 24, 0.12)",
    accentBorder: COLORS.ink,
    accentGlow: "rgba(17, 19, 24, 0.25)",
    badgeBg: COLORS.cream,
    badgeText: COLORS.ink,
    badgeBorder: COLORS.ink,
    captionText: COLORS.cream,
    captionStroke: "rgba(17, 19, 24, 0.96)",
    captionPillBg: COLORS.ink,
    captionPillText: COLORS.cream,
    progressTrack: "rgba(17, 19, 24, 0.24)",
    progressFill: COLORS.cream,
    positiveColor: COLORS.ink,
    negativeColor: COLORS.crimsonDark,
    neutralColor: "#2B1404",
  };
}

export const BRIDGE_LABELS: Record<Bridge, string> = {
  "history-philosophy": "HISTORY & IDEAS",
  "everyday-economics": "EVERYDAY MONEY",
  "human-rights": "OPEN ACCESS",
  "investor-thesis": "MONEY MATH",
};

export interface LayoutMetrics {
  isPortrait: boolean;
  width: number;
  height: number;
  padX: number;
  topBarTop: number;
  stageTop: number;
  stageBottom: number;
  captionBottom: number;
  headlineSize: number;
  subheadSize: number;
  bodySize: number;
  kickerSize: number;
  captionSize: number;
}

export function getLayoutMetrics(width: number, height: number): LayoutMetrics {
  const isPortrait = height > width;

  if (isPortrait) {
    // 1080x1920 Shorts / Reels / TikTok safe zones
    return {
      isPortrait: true,
      width,
      height,
      padX: 72,
      topBarTop: 64,
      stageTop: 184,
      stageBottom: 424,
      captionBottom: 176,
      headlineSize: 82,
      subheadSize: 34,
      bodySize: 30,
      kickerSize: 22,
      captionSize: 56,
    };
  }

  // 1920x1080 YouTube Landscape
  return {
    isPortrait: false,
    width,
    height,
    padX: 112,
    topBarTop: 38,
    stageTop: 120,
    stageBottom: 196,
    captionBottom: 46,
    headlineSize: 78,
    subheadSize: 30,
    bodySize: 26,
    kickerSize: 19,
    captionSize: 46,
  };
}

export const getSafeLayout = getLayoutMetrics;
