import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import type { ShortScript } from "../schema/episode";
import { EditorialBackdrop } from "../components/EditorialBackdrop";
import { UnprintableLogo } from "../components/UnprintableLogo";
import {
  BRIDGE_LABELS,
  CHANNEL_BRAND,
  COLORS,
  FONTS,
  getLayoutMetrics,
  resolveCanvasTheme,
} from "../lib/theme";

export interface ThumbnailStillProps {
  short: ShortScript;
}

export const ThumbnailStill: React.FC<ThumbnailStillProps> = ({ short }) => {
  const { width, height } = useVideoConfig();
  const layout = getLayoutMetrics(width, height);
  const firstScene = short.scenes[0];
  const preferredMood =
    firstScene?.canvas === "deep" || firstScene?.accent === "cobalt"
      ? "deep"
      : "light";
  const theme = resolveCanvasTheme(
    preferredMood,
    firstScene?.accent ?? "orange",
    0
  );

  const titleSize =
    short.title.length > 42
      ? layout.isPortrait
        ? 88
        : 80
      : layout.isPortrait
        ? 104
        : 92;

  return (
    <AbsoluteFill>
      <EditorialBackdrop
        canvasTheme={theme}
        accent={firstScene?.accent ?? "orange"}
        sceneIndex={0}
      />

      <div
        style={{
          position: "absolute",
          inset: 0,
          padding: layout.isPortrait ? "108px 72px" : "82px 116px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        {/* Top UNPRINTA₿LE brand header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
          }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              backgroundColor: COLORS.orange,
              color: COLORS.ink,
              border: `3px solid ${COLORS.ink}`,
              borderRadius: 18,
              padding: layout.isPortrait ? "12px 26px" : "9px 22px",
              boxShadow: "0 8px 0 rgba(17, 19, 24, 0.2)",
            }}
          >
            <UnprintableLogo
              fontSize={layout.isPortrait ? 31 : 25}
              letterSpacing="0.06em"
              textColor={COLORS.ink}
              btcColor="#F7931A"
              btcBgColor={COLORS.ink}
            />
          </div>

          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: layout.isPortrait ? 20 : 18,
              fontWeight: 700,
              letterSpacing: "0.12em",
              color: theme.badgeText,
              backgroundColor: theme.badgeBg,
              border: `2.5px solid ${theme.badgeBorder}`,
              borderRadius: 999,
              padding: "10px 22px",
            }}
          >
            {BRIDGE_LABELS[short.bridge]}
          </span>
        </div>

        {/* High-impact poster centerpiece readable at 150px feed size */}
        <div
          style={{
            backgroundColor: theme.cardBg,
            border: `4px solid ${theme.cardBorder}`,
            borderLeft: `14px solid ${COLORS.orange}`,
            borderRadius: 34,
            padding: layout.isPortrait ? "64px 54px" : "52px 62px",
            boxShadow: theme.cardShadow,
            display: "flex",
            flexDirection: "column",
            gap: layout.isPortrait ? 34 : 24,
          }}
        >
          <h1
            style={{
              margin: 0,
              fontFamily: FONTS.display,
              fontSize: titleSize,
              fontWeight: 800,
              lineHeight: 1.03,
              letterSpacing: "-0.03em",
              color: theme.inkPrimary,
            }}
          >
            {short.title}
          </h1>

          <p
            style={{
              margin: 0,
              fontFamily: FONTS.body,
              fontSize: layout.isPortrait ? 38 : 32,
              fontWeight: 700,
              lineHeight: 1.32,
              color: theme.inkSecondary,
            }}
          >
            {short.hook}
          </p>
        </div>

        {/* Bottom focal callout strip */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            backgroundColor: theme.badgeBg,
            color: theme.badgeText,
            border: `3px solid ${theme.badgeBorder}`,
            borderRadius: 20,
            padding: layout.isPortrait ? "18px 30px" : "14px 28px",
          }}
        >
          <UnprintableLogo
            fontSize={layout.isPortrait ? 26 : 22}
            letterSpacing="0.08em"
            textColor={theme.badgeText}
            btcColor="#F7931A"
            btcBgColor={theme.mood === "deep" ? COLORS.ink : undefined}
          />
          <span
            style={{
              fontFamily: FONTS.display,
              fontSize: layout.isPortrait ? 24 : 21,
              fontWeight: 800,
              color: COLORS.highlighterYellow,
              backgroundColor: COLORS.ink,
              borderRadius: 12,
              padding: "6px 16px",
            }}
          >
            {CHANNEL_BRAND.mark}
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
