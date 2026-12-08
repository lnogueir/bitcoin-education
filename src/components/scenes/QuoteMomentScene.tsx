import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { QuoteMomentScene as QuoteMomentSceneType } from "../../schema/episode";
import {
  COLORS,
  FONTS,
  getAccentPalette,
  getLayoutMetrics,
} from "../../lib/theme";

interface Props {
  scene: QuoteMomentSceneType;
}

export const QuoteMomentScene: React.FC<Props> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const layout = getLayoutMetrics(width, height);
  const palette = getAccentPalette(scene.accent);
  const { quote, author, year, context } = scene.visual;

  const barSpring = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 110 },
  });

  const markSpring = spring({
    frame: Math.max(0, frame - 3),
    fps,
    config: { damping: 16, stiffness: 130 },
  });

  const quoteSpring = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 18, stiffness: 120 },
  });

  const authorSpring = spring({
    frame: Math.max(0, frame - 22),
    fps,
    config: { damping: 16, stiffness: 140 },
  });

  const quoteFontSize =
    quote.length > 150
      ? layout.isPortrait
        ? 44
        : 40
      : quote.length > 95
        ? layout.isPortrait
          ? 50
          : 46
        : layout.isPortrait
          ? 58
          : 52;

  return (
    <div
      style={{
        position: "absolute",
        top: layout.stageTop,
        bottom: layout.stageBottom,
        left: layout.padX,
        right: layout.padX,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          position: "relative",
          backgroundColor: COLORS.surface,
          border: `1px solid ${COLORS.surfaceBorder}`,
          borderRadius: 28,
          padding: layout.isPortrait ? "56px 48px 52px 56px" : "48px 64px 44px 72px",
          boxShadow: "0 24px 64px rgba(0, 0, 0, 0.48)",
          overflow: "hidden",
        }}
      >
        {/* Giant translucent quotation mark watermark */}
        <div
          style={{
            position: "absolute",
            top: layout.isPortrait ? -18 : -26,
            right: 36,
            fontFamily: FONTS.serif,
            fontSize: layout.isPortrait ? 240 : 210,
            lineHeight: 1,
            color: palette.main,
            opacity: interpolate(markSpring, [0, 1], [0, 0.14]),
            transform: `scale(${interpolate(markSpring, [0, 1], [0.85, 1])})`,
            userSelect: "none",
            pointerEvents: "none",
          }}
        >
          “
        </div>

        {/* Left vertical editorial accent bar */}
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: 7,
            height: `${interpolate(barSpring, [0, 1], [0, 100])}%`,
            background: `linear-gradient(180deg, ${palette.bright} 0%, ${palette.main} 75%, transparent 100%)`,
          }}
        />

        {/* Quote text */}
        <blockquote
          style={{
            margin: 0,
            fontFamily: FONTS.serif,
            fontStyle: "italic",
            fontSize: quoteFontSize,
            lineHeight: 1.32,
            letterSpacing: "-0.01em",
            color: COLORS.ivory,
            opacity: quoteSpring,
            transform: `translateY(${interpolate(quoteSpring, [0, 1], [24, 0])}px)`,
            position: "relative",
            zIndex: 2,
          }}
        >
          “{quote}”
        </blockquote>

        {/* Attribution footer */}
        <div
          style={{
            marginTop: layout.isPortrait ? 40 : 32,
            paddingTop: 24,
            borderTop: `1px solid ${COLORS.surfaceBorder}`,
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
            opacity: authorSpring,
            transform: `translateY(${interpolate(authorSpring, [0, 1], [16, 0])}px)`,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span
              style={{
                fontFamily: FONTS.sans,
                fontSize: layout.isPortrait ? 32 : 28,
                fontWeight: 700,
                color: palette.bright,
                letterSpacing: "0.01em",
              }}
            >
              — {author}
            </span>
            {context && (
              <span
                style={{
                  fontFamily: FONTS.sans,
                  fontSize: layout.isPortrait ? 23 : 20,
                  color: COLORS.ivoryMuted,
                }}
              >
                {context}
              </span>
            )}
          </div>

          {year && (
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: layout.isPortrait ? 24 : 21,
                fontWeight: 700,
                letterSpacing: "0.14em",
                color: COLORS.ivory,
                padding: "8px 18px",
                borderRadius: 12,
                backgroundColor: palette.soft,
                border: `1px solid ${palette.border}`,
              }}
            >
              {year}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
