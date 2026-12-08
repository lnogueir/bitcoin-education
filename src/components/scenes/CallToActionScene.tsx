import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { CallToActionScene as CallToActionSceneType } from "../../schema/episode";
import {
  COLORS,
  FONTS,
  getAccentPalette,
  getLayoutMetrics,
} from "../../lib/theme";

interface Props {
  scene: CallToActionSceneType;
}

export const CallToActionScene: React.FC<Props> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const layout = getLayoutMetrics(width, height);
  const palette = getAccentPalette(scene.accent);
  const { headline, subline, thesisTag } = scene.visual;

  const ringSpring = spring({
    frame,
    fps,
    config: { damping: 22, stiffness: 80 },
  });

  const headlineSpring = spring({
    frame: Math.max(0, frame - 6),
    fps,
    config: { damping: 16, stiffness: 145 },
  });

  const sublineSpring = spring({
    frame: Math.max(0, frame - 14),
    fps,
    config: { damping: 18, stiffness: 140 },
  });

  const pulse = interpolate(Math.sin(frame * 0.1), [-1, 1], [0.96, 1.04]);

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
        alignItems: "center",
        textAlign: "center",
        gap: layout.isPortrait ? 34 : 26,
      }}
    >
      {/* Concentric glowing editorial emblem */}
      <div
        style={{
          position: "relative",
          width: layout.isPortrait ? 148 : 124,
          height: layout.isPortrait ? 148 : 124,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transform: `scale(${ringSpring * pulse})`,
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 999,
            border: `1.5px solid ${palette.border}`,
            backgroundColor: palette.soft,
            boxShadow: `0 0 48px ${palette.glow}`,
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 18,
            borderRadius: 999,
            border: `2px solid ${palette.main}`,
          }}
        />
        <span
          style={{
            fontFamily: FONTS.mono,
            fontSize: layout.isPortrait ? 52 : 44,
            fontWeight: 800,
            color: palette.bright,
          }}
        >
          ₿
        </span>
      </div>

      {thesisTag && (
        <div
          style={{
            opacity: headlineSpring,
            fontFamily: FONTS.mono,
            fontSize: layout.kickerSize,
            fontWeight: 700,
            letterSpacing: "0.22em",
            color: palette.bright,
            textTransform: "uppercase",
            padding: "8px 22px",
            borderRadius: 999,
            backgroundColor: palette.soft,
            border: `1px solid ${palette.border}`,
          }}
        >
          {thesisTag}
        </div>
      )}

      <h2
        style={{
          margin: 0,
          opacity: headlineSpring,
          transform: `translateY(${interpolate(headlineSpring, [0, 1], [24, 0])}px)`,
          fontFamily: FONTS.serif,
          fontSize: layout.isPortrait ? 72 : 66,
          fontWeight: 700,
          lineHeight: 1.1,
          letterSpacing: "-0.02em",
          color: COLORS.ivory,
          maxWidth: layout.isPortrait ? "96%" : "78%",
        }}
      >
        {headline}
      </h2>

      <p
        style={{
          margin: 0,
          opacity: sublineSpring,
          transform: `translateY(${interpolate(sublineSpring, [0, 1], [18, 0])}px)`,
          fontFamily: FONTS.sans,
          fontSize: layout.isPortrait ? 32 : 28,
          lineHeight: 1.4,
          color: COLORS.ivorySoft,
          maxWidth: layout.isPortrait ? "88%" : "64%",
        }}
      >
        {subline}
      </p>

      {/* Subtle forward cue pill */}
      <div
        style={{
          marginTop: 10,
          opacity: sublineSpring,
          display: "inline-flex",
          alignItems: "center",
          gap: 14,
          padding: "14px 30px",
          borderRadius: 999,
          backgroundColor: COLORS.surface,
          border: `1px solid ${palette.border}`,
          fontFamily: FONTS.mono,
          fontSize: layout.isPortrait ? 21 : 18,
          fontWeight: 700,
          letterSpacing: "0.16em",
          color: palette.bright,
        }}
      >
        <span>NEXT EPISODE</span>
        <span>→</span>
      </div>
    </div>
  );
};
