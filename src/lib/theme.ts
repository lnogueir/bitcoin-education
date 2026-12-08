import type { Accent, Bridge, Tone } from "../schema/episode";

export const COLORS = {
  obsidian: "#090B0F",
  obsidianMid: "#11151E",
  obsidianElevated: "#161C28",
  surface: "rgba(18, 23, 34, 0.84)",
  surfaceStrong: "rgba(12, 16, 24, 0.92)",
  surfaceBorder: "rgba(245, 242, 234, 0.13)",
  hairline: "rgba(245, 242, 234, 0.08)",
  gold: "#F7931A",
  goldLight: "#FFB443",
  goldSoft: "rgba(247, 147, 26, 0.14)",
  goldBorder: "rgba(247, 147, 26, 0.42)",
  ivory: "#F5F2EA",
  ivorySoft: "rgba(245, 242, 234, 0.78)",
  ivoryMuted: "rgba(245, 242, 234, 0.56)",
  crimson: "#E05252",
  crimsonSoft: "rgba(224, 82, 82, 0.15)",
  crimsonBorder: "rgba(224, 82, 82, 0.42)",
  emerald: "#38C985",
  emeraldSoft: "rgba(56, 201, 133, 0.15)",
  emeraldBorder: "rgba(56, 201, 133, 0.42)",
  muted: "#8C96A8",
  mutedSoft: "rgba(140, 150, 168, 0.14)",
  mutedBorder: "rgba(140, 150, 168, 0.34)",
} as const;

export const FONTS = {
  serif:
    '"Iowan Old Style", "Palatino Linotype", "Georgia", "Times New Roman", serif',
  sans: '"Inter", "SF Pro Display", "Helvetica Neue", -apple-system, BlinkMacSystemFont, sans-serif',
  mono: '"JetBrains Mono", "SF Mono", "Menlo", "Monaco", Consolas, monospace',
} as const;

export interface AccentPalette {
  main: string;
  bright: string;
  soft: string;
  border: string;
  glow: string;
}

export function getAccentPalette(accent: Accent = "gold"): AccentPalette {
  switch (accent) {
    case "crimson":
      return {
        main: COLORS.crimson,
        bright: "#FF7878",
        soft: COLORS.crimsonSoft,
        border: COLORS.crimsonBorder,
        glow: "rgba(224, 82, 82, 0.24)",
      };
    case "emerald":
      return {
        main: COLORS.emerald,
        bright: "#64E8A8",
        soft: COLORS.emeraldSoft,
        border: COLORS.emeraldBorder,
        glow: "rgba(56, 201, 133, 0.22)",
      };
    case "ivory":
      return {
        main: COLORS.ivory,
        bright: "#FFFFFF",
        soft: "rgba(245, 242, 234, 0.12)",
        border: "rgba(245, 242, 234, 0.34)",
        glow: "rgba(245, 242, 234, 0.14)",
      };
    case "gold":
    default:
      return {
        main: COLORS.gold,
        bright: COLORS.goldLight,
        soft: COLORS.goldSoft,
        border: COLORS.goldBorder,
        glow: "rgba(247, 147, 26, 0.24)",
      };
  }
}

export function getTonePalette(tone: Tone = "muted"): AccentPalette {
  if (tone === "muted") {
    return {
      main: COLORS.muted,
      bright: "#B4BDD0",
      soft: COLORS.mutedSoft,
      border: COLORS.mutedBorder,
      glow: "rgba(140, 150, 168, 0.16)",
    };
  }
  return getAccentPalette(tone);
}

export const BRIDGE_LABELS: Record<Bridge, string> = {
  "history-philosophy": "HISTORY & PHILOSOPHY",
  "everyday-economics": "EVERYDAY ECONOMICS",
  "human-rights": "HUMAN RIGHTS",
  "investor-thesis": "MONETARY THESIS",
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
      padX: 76,
      topBarTop: 72,
      stageTop: 196,
      stageBottom: 420,
      captionBottom: 190,
      headlineSize: 78,
      subheadSize: 34,
      bodySize: 30,
      kickerSize: 22,
      captionSize: 40,
    };
  }

  // 1920x1080 YouTube Landscape
  return {
    isPortrait: false,
    width,
    height,
    padX: 120,
    topBarTop: 42,
    stageTop: 126,
    stageBottom: 205,
    captionBottom: 56,
    headlineSize: 74,
    subheadSize: 30,
    bodySize: 26,
    kickerSize: 19,
    captionSize: 34,
  };
}
