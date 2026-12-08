import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { CallToActionScene as CallToActionSceneType } from "../../schema/episode";
import {
  CHANNEL_BRAND,
  FONTS,
  getLayoutMetrics,
  type CanvasTheme,
} from "../../lib/theme";

interface Props {
  scene: CallToActionSceneType;
  durationFrames: number;
  canvasTheme: CanvasTheme;
  sceneIndex: number;
}

export const CallToActionScene: React.FC<Props> = ({
  scene,
  durationFrames,
  canvasTheme,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const layout = getLayoutMetrics(width, height);
  const { headline, subline, thesisTag } = scene.visual;

  const badgeSpring = spring({
    frame: Math.max(0, frame - Math.round(durationFrames * 0.05)),
    fps,
    config: { damping: 14, stiffness: 200 },
  });

  const headlineSpring = spring({
    frame: Math.max(0, frame - Math.round(durationFrames * 0.16)),
    fps,
    config: { damping: 14, stiffness: 175 },
  });

  const sublineSpring = spring({
    frame: Math.max(0, frame - Math.round(durationFrames * 0.36)),
    fps,
    config: { damping: 16, stiffness: 160 },
  });

  const arrowNudge = interpolate(Math.sin(frame * 0.22), [-1, 1], [-4, 12]);
  const emblemPulse = interpolate(Math.sin(frame * 0.14), [-1, 1], [0.97, 1.05]);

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
        gap: layout.isPortrait ? 30 : 22,
      }}
    >
      {/* PLAIN MONEY Bold Brand Emblem */}
      <div
        style={{
          opacity: badgeSpring,
          transform: `scale(${badgeSpring * emblemPulse})`,
          display: "inline-flex",
          alignItems: "center",
          gap: 14,
          padding: layout.isPortrait ? "14px 28px" : "12px 24px",
          borderRadius: 22,
          backgroundColor: canvasTheme.badgeBg,
          color: canvasTheme.badgeText,
          border: `3px solid ${canvasTheme.badgeBorder}`,
          boxShadow: canvasTheme.cardShadow,
        }}
      >
        <span
          style={{
            width: 16,
            height: 16,
            borderRadius: 999,
            backgroundColor:
              canvasTheme.mood === "pop" ? "#FF6B00" : canvasTheme.accent,
          }}
        />
        <span
          style={{
            fontFamily: FONTS.display,
            fontSize: layout.isPortrait ? 32 : 28,
            fontWeight: 800,
            letterSpacing: "0.08em",
          }}
        >
          {CHANNEL_BRAND.name}
        </span>
      </div>

      {thesisTag && (
        <div
          style={{
            opacity: headlineSpring,
            fontFamily: FONTS.mono,
            fontSize: layout.kickerSize,
            fontWeight: 700,
            letterSpacing: "0.18em",
            color: canvasTheme.inkPrimary,
            textTransform: "uppercase",
            padding: "8px 20px",
            borderRadius: 999,
            backgroundColor: canvasTheme.cardBg,
            border: `2px solid ${canvasTheme.cardBorder}`,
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
          fontFamily: FONTS.display,
          fontSize: layout.isPortrait ? 78 : 70,
          fontWeight: 800,
          lineHeight: 1.05,
          letterSpacing: "-0.03em",
          color: canvasTheme.inkPrimary,
          maxWidth: layout.isPortrait ? "96%" : "80%",
        }}
      >
        {headline}
      </h2>

      <p
        style={{
          margin: 0,
          opacity: sublineSpring,
          transform: `translateY(${interpolate(sublineSpring, [0, 1], [18, 0])}px)`,
          fontFamily: FONTS.body,
          fontSize: layout.isPortrait ? 33 : 28,
          fontWeight: 600,
          lineHeight: 1.38,
          color: canvasTheme.inkSecondary,
          maxWidth: layout.isPortrait ? "90%" : "66%",
        }}
      >
        {subline}
      </p>

      {/* Animated Curiosity-Loop Next Part Pill */}
      <div
        style={{
          marginTop: 8,
          opacity: sublineSpring,
          display: "inline-flex",
          alignItems: "center",
          gap: 16,
          padding: layout.isPortrait ? "16px 34px" : "14px 30px",
          borderRadius: 999,
          backgroundColor: canvasTheme.captionPillBg,
          color: canvasTheme.captionPillText,
          border: `3px solid ${canvasTheme.cardBorder}`,
          boxShadow: canvasTheme.cardShadow,
          fontFamily: FONTS.display,
          fontSize: layout.isPortrait ? 26 : 22,
          fontWeight: 800,
          letterSpacing: "0.08em",
        }}
      >
        <span>NEXT PART</span>
        <span
          style={{
            display: "inline-block",
            transform: `translateX(${arrowNudge}px)`,
            fontSize: layout.isPortrait ? 30 : 26,
          }}
        >
          →
        </span>
      </div>
    </div>
  );
};
