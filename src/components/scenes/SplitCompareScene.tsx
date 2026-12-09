import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type {
  SplitCompareScene as SplitCompareSceneType,
  Tone,
} from "../../schema/episode";
import {
  COLORS,
  FONTS,
  getLayoutMetrics,
  getTonePalette,
  type CanvasTheme,
} from "../../lib/theme";

interface Props {
  scene: SplitCompareSceneType;
  durationFrames: number;
  canvasTheme: CanvasTheme;
  sceneIndex: number;
}

function getToneMarker(tone: Tone = "muted"): string {
  switch (tone) {
    case "crimson":
      return "×";
    case "emerald":
      return "✓";
    case "gold":
      return "◆";
    default:
      return "•";
  }
}

export const SplitCompareScene: React.FC<Props> = ({
  scene,
  durationFrames,
  canvasTheme,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const layout = getLayoutMetrics(width, height);
  const { heading, left, right } = scene.visual;

  // Speech-paced reveal: Left enters early (~8%), Right enters around ~35% of durationFrames
  const headingStart = Math.round(durationFrames * 0.04);
  const leftStart = Math.round(durationFrames * 0.08);
  const rightStart = Math.round(durationFrames * 0.35);

  const headingSpring = spring({
    frame: Math.max(0, frame - headingStart),
    fps,
    config: { damping: 16, stiffness: 180 },
  });

  const leftSpring = spring({
    frame: Math.max(0, frame - leftStart),
    fps,
    config: { damping: 15, stiffness: 170 },
  });

  const rightSpring = spring({
    frame: Math.max(0, frame - rightStart),
    fps,
    config: { damping: 15, stiffness: 170 },
  });

  const leftTone = left.tone ?? "crimson";
  const rightTone = right.tone ?? "gold";
  const maxPoints = Math.max(left.points.length, right.points.length);
  const isCompactPortrait = layout.isPortrait && maxPoints >= 4;
  const isCompactLandscape = !layout.isPortrait && maxPoints >= 5;

  const renderCard = (
    column: SplitCompareSceneType["visual"]["left"],
    tone: Tone,
    cardSpring: number,
    baseDelay: number,
    endTarget: number
  ) => {
    const palette = getTonePalette(tone, canvasTheme.isDark);
    const marker = getToneMarker(tone);
    const isCrimsonOnAlert =
      tone === "crimson" && canvasTheme.mood === "alert";

    const topStripColor = isCrimsonOnAlert
      ? COLORS.highlighterYellow
      : palette.main;

    const badgeBg = isCrimsonOnAlert
      ? COLORS.highlighterYellow
      : canvasTheme.isDark
        ? palette.soft
        : palette.main;
    const badgeBorder = isCrimsonOnAlert
      ? COLORS.cream
      : palette.main;
    const badgeText = isCrimsonOnAlert
      ? COLORS.ink
      : canvasTheme.isDark
        ? palette.bright
        : tone === "gold"
          ? COLORS.ink
          : "#FFFFFF";

    const cardBorderColor = isCrimsonOnAlert
      ? COLORS.cream
      : canvasTheme.cardBorder;

    const markerBg = isCrimsonOnAlert
      ? COLORS.highlighterYellow
      : palette.main;
    const markerText =
      isCrimsonOnAlert ||
      tone === "gold" ||
      (tone === "muted" && canvasTheme.isDark)
        ? COLORS.ink
        : "#FFFFFF";

    const bulletStep = Math.max(
      3,
      Math.round((endTarget - baseDelay) / Math.max(1, column.points.length))
    );

    return (
      <div
        style={{
          flex: 1,
          opacity: cardSpring,
          transform: `translateY(${interpolate(cardSpring, [0, 1], [30, 0])}px)`,
          backgroundColor: canvasTheme.cardBg,
          border: `2.5px solid ${cardBorderColor}`,
          borderTop: `8px solid ${topStripColor}`,
          borderRadius: isCompactPortrait ? 20 : 24,
          padding: isCompactPortrait
            ? "20px 26px"
            : isCompactLandscape
              ? "24px 30px"
              : layout.isPortrait
                ? "28px 32px"
                : "32px 36px",
          display: "flex",
          flexDirection: "column",
          gap: isCompactPortrait
            ? 12
            : isCompactLandscape
              ? 14
              : layout.isPortrait
                ? 18
                : 20,
          boxShadow: canvasTheme.cardShadow,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            borderBottom: `2px solid ${canvasTheme.progressTrack}`,
            paddingBottom: isCompactPortrait ? 10 : 14,
          }}
        >
          <span
            style={{
              fontFamily: FONTS.display,
              fontSize: isCompactPortrait ? 32 : layout.isPortrait ? 38 : 34,
              fontWeight: 800,
              color: canvasTheme.inkPrimary,
              lineHeight: 1.12,
            }}
          >
            {column.label}
          </span>
          {column.badge && (
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: isCompactPortrait ? 15 : layout.isPortrait ? 18 : 16,
                fontWeight: 700,
                letterSpacing: "0.12em",
                color: badgeText,
                backgroundColor: badgeBg,
                border: `2px solid ${badgeBorder}`,
                borderRadius: 999,
                padding: isCompactPortrait ? "4px 12px" : "6px 14px",
                textTransform: "uppercase",
                flexShrink: 0,
              }}
            >
              {column.badge}
            </span>
          )}
        </div>

        <ul
          style={{
            margin: 0,
            padding: 0,
            listStyle: "none",
            display: "flex",
            flexDirection: "column",
            gap: isCompactPortrait
              ? 10
              : isCompactLandscape
                ? 12
                : layout.isPortrait
                  ? 15
                  : 16,
          }}
        >
          {column.points.map((point, idx) => {
            const pointSpring = spring({
              frame: Math.max(0, frame - baseDelay - idx * bulletStep),
              fps,
              config: { damping: 15, stiffness: 185 },
            });
            return (
              <li
                key={`${point}-${idx}`}
                style={{
                  opacity: pointSpring,
                  transform: `translateX(${interpolate(pointSpring, [0, 1], [-18, 0])}px)`,
                  display: "flex",
                  alignItems: "flex-start",
                  gap: isCompactPortrait ? 12 : 14,
                  fontFamily: FONTS.body,
                  fontSize: isCompactPortrait
                    ? 23
                    : isCompactLandscape
                      ? 22
                      : layout.isPortrait
                        ? 28
                        : 25,
                  fontWeight: 600,
                  lineHeight: 1.28,
                  color: canvasTheme.inkPrimary,
                }}
              >
                <span
                  style={{
                    width: isCompactPortrait ? 26 : 30,
                    height: isCompactPortrait ? 26 : 30,
                    borderRadius: 8,
                    backgroundColor: markerBg,
                    color: markerText,
                    fontFamily: FONTS.mono,
                    fontWeight: 700,
                    fontSize: isCompactPortrait ? 16 : 19,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    marginTop: 2,
                  }}
                >
                  {marker}
                </span>
                <span>{point}</span>
              </li>
            );
          })}
        </ul>
      </div>
    );
  };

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
        gap: isCompactPortrait ? 14 : layout.isPortrait ? 22 : 26,
      }}
    >
      {heading && (
        <div
          style={{
            opacity: headingSpring,
            transform: `translateY(${interpolate(headingSpring, [0, 1], [16, 0])}px)`,
            fontFamily: FONTS.mono,
            fontSize: isCompactPortrait ? 21 : layout.isPortrait ? 24 : 22,
            fontWeight: 700,
            letterSpacing: "0.18em",
            color: canvasTheme.inkPrimary,
            textTransform: "uppercase",
            textAlign: "center",
          }}
        >
          {heading}
        </div>
      )}

      <div
        style={{
          display: "flex",
          flexDirection: layout.isPortrait ? "column" : "row",
          alignItems: "stretch",
          gap: isCompactPortrait ? 12 : layout.isPortrait ? 18 : 24,
        }}
      >
        {renderCard(
          left,
          leftTone,
          leftSpring,
          leftStart + 4,
          Math.round(durationFrames * 0.34)
        )}

        {/* VS divider badge */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            transform: `scale(${rightSpring})`,
          }}
        >
          <span
            style={{
              fontFamily: FONTS.display,
              fontSize: 20,
              fontWeight: 800,
              letterSpacing: "0.1em",
              color: canvasTheme.badgeText,
              backgroundColor: canvasTheme.badgeBg,
              border: `2px solid ${canvasTheme.badgeBorder}`,
              borderRadius: 999,
              padding: "8px 18px",
            }}
          >
            VS
          </span>
        </div>

        {renderCard(
          right,
          rightTone,
          rightSpring,
          rightStart + 4,
          Math.round(durationFrames * 0.72)
        )}
      </div>
    </div>
  );
};
