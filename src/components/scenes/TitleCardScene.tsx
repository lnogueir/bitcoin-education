import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { TitleCardScene as TitleCardSceneType } from "../../schema/episode";
import {
  COLORS,
  FONTS,
  getAccentPalette,
  getLayoutMetrics,
} from "../../lib/theme";

interface Props {
  scene: TitleCardSceneType;
}

export const TitleCardScene: React.FC<Props> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const layout = getLayoutMetrics(width, height);
  const palette = getAccentPalette(scene.accent);
  const { kicker, headline, subtitle } = scene.visual;

  const kickerSpring = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 160 },
  });

  const ruleProgress = spring({
    frame: Math.max(0, frame - 4),
    fps,
    config: { damping: 20, stiffness: 120 },
  });

  const words = headline.split(/\s+/).filter(Boolean);

  const subtitleSpring = spring({
    frame: Math.max(0, frame - 14 - Math.min(words.length, 6) * 2),
    fps,
    config: { damping: 18, stiffness: 140 },
  });

  const headlineFontSize =
    headline.length > 42
      ? layout.headlineSize * 0.82
      : headline.length > 28
        ? layout.headlineSize * 0.92
        : layout.headlineSize * 1.06;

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
        gap: layout.isPortrait ? 34 : 26,
      }}
    >
      {/* Editorial Kicker Pill */}
      {kicker && (
        <div
          style={{
            opacity: kickerSpring,
            transform: `translateY(${interpolate(kickerSpring, [0, 1], [18, 0])}px)`,
            display: "inline-flex",
            alignItems: "center",
            gap: 12,
            padding: layout.isPortrait ? "10px 22px" : "8px 18px",
            borderRadius: 999,
            backgroundColor: palette.soft,
            border: `1px solid ${palette.border}`,
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: 999,
              backgroundColor: palette.bright,
              boxShadow: `0 0 12px ${palette.main}`,
            }}
          />
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: layout.kickerSize,
              fontWeight: 700,
              letterSpacing: "0.2em",
              color: palette.bright,
              textTransform: "uppercase",
            }}
          >
            {kicker}
          </span>
        </div>
      )}

      {/* Animated Gold Editorial Rule */}
      <div
        style={{
          width: `${interpolate(ruleProgress, [0, 1], [0, layout.isPortrait ? 200 : 180])}px`,
          height: 4,
          borderRadius: 99,
          background: `linear-gradient(90deg, ${palette.main} 0%, ${palette.bright} 70%, transparent 100%)`,
          boxShadow: `0 0 18px ${palette.glow}`,
        }}
      />

      {/* Staggered Word-by-Word Editorial Serif Headline */}
      <h1
        style={{
          margin: 0,
          fontFamily: FONTS.serif,
          fontSize: headlineFontSize,
          fontWeight: 700,
          lineHeight: 1.08,
          letterSpacing: "-0.025em",
          color: COLORS.ivory,
          maxWidth: layout.isPortrait ? "100%" : "86%",
          display: "flex",
          flexWrap: "wrap",
          columnGap: headlineFontSize * 0.28,
          rowGap: headlineFontSize * 0.08,
        }}
      >
        {words.map((word, idx) => {
          const wordSpring = spring({
            frame: Math.max(0, frame - 6 - idx * 3),
            fps,
            config: { damping: 16, stiffness: 170, mass: 0.75 },
          });
          const y = interpolate(wordSpring, [0, 1], [34, 0]);
          const isLastWord = idx === words.length - 1 && words.length > 2;

          return (
            <span
              key={`${word}-${idx}`}
              style={{
                display: "inline-block",
                opacity: wordSpring,
                transform: `translateY(${y}px)`,
                color: isLastWord ? palette.bright : COLORS.ivory,
              }}
            >
              {word}
            </span>
          );
        })}
      </h1>

      {/* Crisp Subtitle */}
      {subtitle && (
        <p
          style={{
            margin: 0,
            opacity: subtitleSpring,
            transform: `translateY(${interpolate(subtitleSpring, [0, 1], [20, 0])}px)`,
            fontFamily: FONTS.sans,
            fontSize: layout.subheadSize,
            fontWeight: 400,
            lineHeight: 1.42,
            color: COLORS.ivorySoft,
            maxWidth: layout.isPortrait ? "94%" : "72%",
            borderLeft: `2px solid ${COLORS.surfaceBorder}`,
            paddingLeft: 24,
          }}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
};
