import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { QuoteMomentScene as QuoteMomentSceneType } from "../../schema/episode";
import { FONTS, getLayoutMetrics, type CanvasTheme } from "../../lib/theme";

interface Props {
  scene: QuoteMomentSceneType;
  durationFrames: number;
  canvasTheme: CanvasTheme;
  sceneIndex: number;
}

export const QuoteMomentScene: React.FC<Props> = ({
  scene,
  durationFrames,
  canvasTheme,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const layout = getLayoutMetrics(width, height);
  const { quote, author, year, context } = scene.visual;

  const barStart = Math.round(durationFrames * 0.06);
  const quoteStart = Math.round(durationFrames * 0.14);
  const authorStart = Math.round(durationFrames * 0.52);

  const barSpring = spring({
    frame: Math.max(0, frame - barStart),
    fps,
    config: { damping: 16, stiffness: 150 },
  });

  const quoteSpring = spring({
    frame: Math.max(0, frame - quoteStart),
    fps,
    config: { damping: 16, stiffness: 140 },
  });

  const authorSpring = spring({
    frame: Math.max(0, frame - authorStart),
    fps,
    config: { damping: 15, stiffness: 160 },
  });

  const quoteFontSize =
    quote.length > 150
      ? layout.isPortrait
        ? 44
        : 40
      : quote.length > 95
        ? layout.isPortrait
          ? 52
          : 46
        : layout.isPortrait
          ? 60
          : 54;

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
          backgroundColor: canvasTheme.cardBg,
          border: `3px solid ${canvasTheme.cardBorder}`,
          borderRadius: 28,
          padding: layout.isPortrait
            ? "52px 46px 48px 56px"
            : "44px 60px 40px 68px",
          boxShadow: canvasTheme.cardShadow,
          overflow: "hidden",
        }}
      >
        {/* Giant press-pop quotation watermark */}
        <div
          style={{
            position: "absolute",
            top: layout.isPortrait ? -24 : -32,
            right: 32,
            fontFamily: FONTS.display,
            fontSize: layout.isPortrait ? 240 : 200,
            fontWeight: 800,
            lineHeight: 1,
            color: canvasTheme.accent,
            opacity: interpolate(barSpring, [0, 1], [0, 0.18]),
            userSelect: "none",
            pointerEvents: "none",
          }}
        >
          “
        </div>

        {/* Animated left editorial bar */}
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: 12,
            height: `${interpolate(barSpring, [0, 1], [0, 100])}%`,
            backgroundColor: canvasTheme.accent,
          }}
        />

        {/* Quote text */}
        <blockquote
          style={{
            margin: 0,
            fontFamily: FONTS.display,
            fontSize: quoteFontSize,
            fontWeight: 700,
            lineHeight: 1.22,
            letterSpacing: "-0.02em",
            color: canvasTheme.inkPrimary,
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
            marginTop: layout.isPortrait ? 36 : 28,
            paddingTop: 22,
            borderTop: `2px solid ${canvasTheme.progressTrack}`,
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
                fontFamily: FONTS.display,
                fontSize: layout.isPortrait ? 34 : 28,
                fontWeight: 800,
                color: canvasTheme.accent,
                letterSpacing: "-0.01em",
              }}
            >
              — {author}
            </span>
            {context && (
              <span
                style={{
                  fontFamily: FONTS.body,
                  fontSize: layout.isPortrait ? 23 : 20,
                  fontWeight: 600,
                  color: canvasTheme.inkSecondary,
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
                letterSpacing: "0.1em",
                color: canvasTheme.badgeText,
                padding: "8px 18px",
                borderRadius: 12,
                backgroundColor: canvasTheme.badgeBg,
                border: `2px solid ${canvasTheme.badgeBorder}`,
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
