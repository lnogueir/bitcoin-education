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

  const kickerStart = Math.round(durationFrames * 0.05);
  const ruleStart = Math.round(durationFrames * 0.08);
  const wordsStart = Math.round(durationFrames * 0.12);
  const wordsEnd = Math.round(durationFrames * 0.52);
  const subtitleStart = Math.round(durationFrames * 0.48);

  const kickerSpring = spring({
    frame: Math.max(0, frame - kickerStart),
    fps,
    config: { damping: 14, stiffness: 200 },
  });

  const ruleProgress = spring({
    frame: Math.max(0, frame - ruleStart),
    fps,
    config: { damping: 18, stiffness: 140 },
  });

  const words = headline.split(/\s+/).filter(Boolean);
  const wordSpan = Math.max(2, (wordsEnd - wordsStart) / Math.max(1, words.length));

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
        gap: layout.isPortrait ? 32 : 24,
      }}
    >
      {/* Editorial Kicker Stamp */}
      {kicker && (
        <div
          style={{
            opacity: kickerSpring,
            transform: `translateY(${interpolate(kickerSpring, [0, 1], [18, 0])}px)`,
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

      {/* Bold Press-Pop Accent Bar */}
      <div
        style={{
          width: `${interpolate(ruleProgress, [0, 1], [0, layout.isPortrait ? 240 : 210])}px`,
          height: 8,
          borderRadius: 99,
          backgroundColor: canvasTheme.accent,
        }}
      />

      {/* Staggered Word-by-Word Bricolage Grotesque Display Headline */}
      <h1
        style={{
          margin: 0,
          fontFamily: FONTS.display,
          fontSize: headlineFontSize,
          fontWeight: 800,
          lineHeight: 1.04,
          letterSpacing: "-0.03em",
          color: canvasTheme.inkPrimary,
          maxWidth: layout.isPortrait ? "100%" : "86%",
          display: "flex",
          flexWrap: "wrap",
          columnGap: headlineFontSize * 0.25,
          rowGap: headlineFontSize * 0.08,
        }}
      >
        {words.map((word, idx) => {
          const delay = Math.round(wordsStart + idx * Math.min(wordSpan, 5));
          const wordSpring = spring({
            frame: Math.max(0, frame - delay),
            fps,
            config: { damping: 14, stiffness: 200, mass: 0.7 },
          });
          const y = interpolate(wordSpring, [0, 1], [36, 0]);
          const isAccentWord = idx === words.length - 1 && words.length > 2;

          return (
            <span
              key={`${word}-${idx}`}
              style={{
                display: "inline-block",
                opacity: wordSpring,
                transform: `translateY(${y}px)`,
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
          );
        })}
      </h1>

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
