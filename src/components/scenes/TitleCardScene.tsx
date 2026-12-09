import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { TitleCardScene as TitleCardSceneType } from "../../schema/episode";
import { FONTS, getLayoutMetrics, type CanvasTheme } from "../../lib/theme";

interface Props {
  scene: TitleCardSceneType;
  durationFrames: number;
  canvasTheme: CanvasTheme;
  sceneIndex: number;
}

export const TitleCardScene: React.FC<Props> = ({
  scene,
  durationFrames,
  canvasTheme,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const layout = getLayoutMetrics(width, height);
  const { kicker, headline, subtitle } = scene.visual;

  const kickerStart = Math.round(durationFrames * 0.04);
  const wordsStart = Math.round(durationFrames * 0.08);
  const brushStart = Math.round(durationFrames * 0.3);
  const subtitleStart = Math.round(durationFrames * 0.44);

  const kickerSpring = spring({
    frame: Math.max(0, frame - kickerStart),
    fps,
    config: { damping: 15, stiffness: 190 },
  });

  const brushDraw = interpolate(frame, [brushStart, brushStart + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const words = headline.split(/\s+/).filter(Boolean);

  const subtitleSpring = spring({
    frame: Math.max(0, frame - subtitleStart),
    fps,
    config: { damping: 16, stiffness: 150 },
  });

  const headlineFontSize =
    headline.length > 44
      ? layout.headlineSize * 0.84
      : headline.length > 28
        ? layout.headlineSize * 0.96
        : layout.headlineSize * 1.1;

  const brushLen = 360;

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
        alignItems: "flex-start",
        gap: layout.isPortrait ? 30 : 22,
      }}
    >
      {/* Editorial Kicker Stamp */}
      {kicker && (
        <div
          style={{
            opacity: kickerSpring,
            transform: `translateY(${interpolate(kickerSpring, [0, 1], [16, 0])}px)`,
            display: "inline-flex",
            alignItems: "center",
            gap: 12,
            padding: layout.isPortrait ? "10px 22px" : "8px 18px",
            borderRadius: 12,
            backgroundColor: canvasTheme.badgeBg,
            color: canvasTheme.badgeText,
            border: `2px solid ${canvasTheme.badgeBorder}`,
            boxShadow: canvasTheme.isDark
              ? "0 8px 20px rgba(0,0,0,0.28)"
              : "0 5px 0 rgba(17,19,24,0.16)",
          }}
        >
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: 999,
              backgroundColor:
                canvasTheme.mood === "pop" ? "#FF6B00" : canvasTheme.accent,
            }}
          />
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: layout.kickerSize,
              fontWeight: 700,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
            }}
          >
            {kicker}
          </span>
        </div>
      )}

      {/* Masked Line-by-Line / Word-by-Word Kinetic Typography Headline */}
      <h1
        style={{
          margin: 0,
          fontFamily: FONTS.display,
          fontSize: headlineFontSize,
          fontWeight: 800,
          lineHeight: 1.06,
          letterSpacing: "-0.03em",
          color: canvasTheme.inkPrimary,
          maxWidth: layout.isPortrait ? "100%" : "86%",
          display: "flex",
          flexWrap: "wrap",
          columnGap: headlineFontSize * 0.24,
          rowGap: headlineFontSize * 0.08,
        }}
      >
        {words.map((word, idx) => {
          const delay = wordsStart + Math.min(idx, 7) * 5;
          const wordSpring = spring({
            frame: Math.max(0, frame - delay),
            fps,
            config: { damping: 16, stiffness: 190, mass: 0.72 },
          });
          const maskY = interpolate(wordSpring, [0, 1], [108, 0]);
          const isAccentWord = idx === words.length - 1 && words.length > 2;

          return (
            <span
              key={`${word}-${idx}`}
              style={{
                display: "inline-block",
                overflow: "hidden",
                paddingBottom: 6,
                verticalAlign: "bottom",
              }}
            >
              <span
                style={{
                  display: "inline-block",
                  transform: `translateY(${maskY}%)`,
                  ...(isAccentWord
                    ? {
                        backgroundColor: canvasTheme.captionPillBg,
                        color: canvasTheme.captionPillText,
                        padding: "2px 16px 6px",
                        borderRadius: 14,
                      }
                    : {}),
                }}
              >
                {word}
              </span>
            </span>
          );
        })}
      </h1>

      {/* Hand-drawn animated Vox-style SVG brush underline */}
      <svg
        width={layout.isPortrait ? 340 : 300}
        height={20}
        viewBox="0 0 340 20"
        style={{ overflow: "visible", marginTop: -12 }}
      >
        <path
          d="M 4 13 Q 110 4 210 11 T 334 8"
          fill="none"
          stroke={canvasTheme.accent}
          strokeWidth={8}
          strokeLinecap="round"
          strokeDasharray={brushLen}
          strokeDashoffset={interpolate(brushDraw, [0, 1], [brushLen, 0])}
        />
      </svg>

      {/* Crisp Editorial Subtitle Card */}
      {subtitle && (
        <div
          style={{
            opacity: subtitleSpring,
            transform: `translateY(${interpolate(subtitleSpring, [0, 1], [20, 0])}px)`,
            fontFamily: FONTS.body,
            fontSize: layout.subheadSize,
            fontWeight: 600,
            lineHeight: 1.38,
            color: canvasTheme.inkPrimary,
            maxWidth: layout.isPortrait ? "95%" : "72%",
            backgroundColor: canvasTheme.cardBg,
            border: `2px solid ${canvasTheme.cardBorder}`,
            borderLeft: `8px solid ${canvasTheme.accent}`,
            borderRadius: 18,
            padding: layout.isPortrait ? "20px 26px" : "16px 24px",
            boxShadow: canvasTheme.cardShadow,
          }}
        >
          {subtitle}
        </div>
      )}
    </div>
  );
};
