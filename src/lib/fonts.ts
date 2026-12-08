import { loadFont as loadBricolageGrotesque } from "@remotion/google-fonts/BricolageGrotesque";
import { loadFont as loadPlusJakartaSans } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as loadSpaceMono } from "@remotion/google-fonts/SpaceMono";

const displayFont = loadBricolageGrotesque("normal", {
  weights: ["600", "700", "800"],
  subsets: ["latin"],
});

const bodyFont = loadPlusJakartaSans("normal", {
  weights: ["500", "600", "700", "800"],
  subsets: ["latin"],
});

const monoFont = loadSpaceMono("normal", {
  weights: ["400", "700"],
  subsets: ["latin"],
});

export const FONT_FAMILIES = {
  display: `"${displayFont.fontFamily}", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`,
  body: `"${bodyFont.fontFamily}", "Inter", -apple-system, BlinkMacSystemFont, sans-serif`,
  mono: `"${monoFont.fontFamily}", "JetBrains Mono", "SF Mono", Menlo, monospace`,
} as const;
