import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { CallToActionScene as CallToActionSceneType } from "../../schema/episode";
import {
  CHANNEL_BRAND,
  FONTS,
  getLayoutMetrics,
  type CanvasTheme,
} from "../../lib/theme";
import { BitcoinLogo } from "../BitcoinLogo";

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

  const logoSpring = spring({
    frame: Math.max(0, frame - Math.round(durationFrames * 0.05)),
    fps,
    config: { damping: 16, stiffness: 160 },
  });

  const headlineSpring = spring({
    frame: Math.max(0, frame - Math.round(durationFrames * 0.16)),
    fps,
    config: { damping: 16, stiffness: 150 },
  });

  const sublineSpring = spring({
    frame: Math.max(0, frame - Math.round(durationFrames * 0.36)),
    fps,
    config: { damping: 17, stiffness: 145 },
  });

  const arrowNudge = interpolate(Math.sin(frame * 0.18), [-1, 1], [-3, 10]);
  const logoFloat = Math.sin(frame * 0.1) * 5;
  const haloScale = interpolate(Math.sin(frame * 0.1), [-1, 1], [0.96, 1.07]);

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
        gap: layout.isPortrait ? 26 : 20,
      }}
    >
      {/* Prominent Animated Bitcoin Coin Emblem */}
      <div
        style={{
          position: "relative",
          opacity: logoSpring,
          transform: `translateY(${logoFloat}px) scale(${logoSpring})`,
          width: layout.isPortrait ? 136 : 114,
          height: layout.isPortrait ? 136 : 114,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={
            canvasTheme.mood === "pop"
              ? {
                  position: "absolute",
                  inset: 4,
                  borderRadius: 999,
                  backgroundColor: "#111318",
                  border: "4px solid #FAF6EE",
                  boxShadow: "0 14px 36px rgba(17, 19, 24, 0.35)",
                }
              : {
                  position: "absolute",
                  inset: 0,
                  borderRadius: 999,
                  backgroundColor: "rgba(247, 147, 26, 0.16)",
                  border: "2.5px solid rgba(247, 147, 26, 0.48)",
                  transform: `scale(${haloScale})`,
                }
          }
        />
        <BitcoinLogo
          size={layout.isPortrait ? 104 : 88}
          variant="coin"
          glow={canvasTheme.mood !== "pop"}
        />
      </div>

      {/* PLAIN MONEY Tag Pill */}
      <div
        style={{
          opacity: logoSpring,
          fontFamily: FONTS.mono,
          fontSize: layout.kickerSize,
          fontWeight: 700,
          letterSpacing: "0.18em",
          color: canvasTheme.badgeText,
          textTransform: "uppercase",
          padding: "7px 20px",
          borderRadius: 999,
          backgroundColor: canvasTheme.badgeBg,
          border: `2px solid ${canvasTheme.badgeBorder}`,
        }}
      >
        {thesisTag ?? CHANNEL_BRAND.name}
      </div>

      <h2
        style={{
          margin: 0,
          opacity: headlineSpring,
          transform: `translateY(${interpolate(headlineSpring, [0, 1], [22, 0])}px)`,
          fontFamily: FONTS.display,
          fontSize: layout.isPortrait ? 76 : 68,
          fontWeight: 800,
          lineHeight: 1.06,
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
          transform: `translateY(${interpolate(sublineSpring, [0, 1], [16, 0])}px)`,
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
          marginTop: 6,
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
