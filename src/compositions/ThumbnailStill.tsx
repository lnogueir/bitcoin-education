import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import type { ShortScript } from "../schema/episode";
import { EditorialBackdrop } from "../components/EditorialBackdrop";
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
        {/* Top PLAIN MONEY brand header */}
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
              gap: 14,
              backgroundColor: COLORS.orange,
              color: COLORS.ink,
              border: `3px solid ${COLORS.ink}`,
              borderRadius: 18,
              padding: layout.isPortrait ? "14px 26px" : "10px 22px",
              boxShadow: "0 8px 0 rgba(17, 19, 24, 0.2)",
            }}
          >
            <span
              style={{
                width: 14,
                height: 14,
                borderRadius: 999,
                backgroundColor: COLORS.ink,
              }}
            />
            <span
              style={{
                fontFamily: FONTS.display,
                fontSize: layout.isPortrait ? 30 : 25,
                fontWeight: 800,
                letterSpacing: "0.08em",
              }}
            >
              {CHANNEL_BRAND.name}
            </span>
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
            padding: layout.isPortrait ? "20px 30px" : "16px 28px",
          }}
        >
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: layout.isPortrait ? 24 : 20,
              fontWeight: 700,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
            }}
          >
            {short.series}
          </span>
          <span
            style={{
              fontFamily: FONTS.display,
              fontSize: layout.isPortrait ? 26 : 22,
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
