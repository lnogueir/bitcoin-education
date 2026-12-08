import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { SplitCompareScene as SplitCompareSceneType, Tone } from "../../schema/episode";
import {
  COLORS,
  FONTS,
  getLayoutMetrics,
  getTonePalette,
} from "../../lib/theme";

interface Props {
  scene: SplitCompareSceneType;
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

export const SplitCompareScene: React.FC<Props> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const layout = getLayoutMetrics(width, height);
  const { heading, left, right } = scene.visual;

  const headingSpring = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const leftSpring = spring({
    frame: Math.max(0, frame - 6),
    fps,
    config: { damping: 17, stiffness: 140 },
  });

  const rightSpring = spring({
    frame: Math.max(0, frame - 14),
    fps,
    config: { damping: 17, stiffness: 140 },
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
    baseDelay: number
  ) => {
    const palette = getTonePalette(tone);
    const marker = getToneMarker(tone);

    return (
      <div
        style={{
          flex: 1,
          opacity: cardSpring,
          transform: `translateY(${interpolate(cardSpring, [0, 1], [28, 0])}px)`,
          backgroundColor: COLORS.surface,
          border: `1px solid ${palette.border}`,
          borderTop: `4px solid ${palette.main}`,
          borderRadius: isCompactPortrait ? 20 : 24,
          padding: isCompactPortrait
            ? "20px 26px"
            : isCompactLandscape
              ? "24px 30px"
              : layout.isPortrait
                ? "30px 34px"
                : "34px 38px",
          display: "flex",
          flexDirection: "column",
          gap: isCompactPortrait ? 13 : isCompactLandscape ? 16 : layout.isPortrait ? 20 : 22,
          boxShadow: `0 20px 50px rgba(0,0,0,0.42), inset 0 1px 0 rgba(255,255,255,0.05)`,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            borderBottom: `1px solid ${COLORS.surfaceBorder}`,
            paddingBottom: isCompactPortrait ? 11 : 16,
          }}
        >
          <span
            style={{
              fontFamily: FONTS.serif,
              fontSize: isCompactPortrait
                ? 31
                : layout.isPortrait
                  ? 38
                  : 34,
              fontWeight: 700,
              color: COLORS.ivory,
              lineHeight: 1.15,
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
                letterSpacing: "0.14em",
                color: palette.bright,
                backgroundColor: palette.soft,
                border: `1px solid ${palette.border}`,
                borderRadius: 999,
                padding: isCompactPortrait ? "5px 12px" : "6px 14px",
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
            gap: isCompactPortrait ? 11 : isCompactLandscape ? 12 : layout.isPortrait ? 16 : 18,
          }}
        >
          {column.points.map((point, idx) => {
            const pointSpring = spring({
              frame: Math.max(0, frame - baseDelay - idx * 5),
              fps,
              config: { damping: 17, stiffness: 160 },
            });
            return (
              <li
                key={`${point}-${idx}`}
                style={{
                  opacity: pointSpring,
                  transform: `translateX(${interpolate(pointSpring, [0, 1], [-18, 0])}px)`,
                  display: "flex",
                  alignItems: "flex-start",
                  gap: isCompactPortrait ? 12 : 16,
                  fontFamily: FONTS.sans,
                  fontSize: isCompactPortrait
                    ? 23
                    : isCompactLandscape
                      ? 22
                      : layout.isPortrait
                        ? 28
                        : 25,
                  lineHeight: 1.3,
                  color: COLORS.ivorySoft,
                }}
              >
                <span
                  style={{
                    width: isCompactPortrait ? 26 : 30,
                    height: isCompactPortrait ? 26 : 30,
                    borderRadius: 8,
                    backgroundColor: palette.soft,
                    border: `1px solid ${palette.border}`,
                    color: palette.bright,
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
        gap: isCompactPortrait ? 16 : layout.isPortrait ? 26 : 30,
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
            letterSpacing: "0.2em",
            color: COLORS.goldLight,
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
          gap: isCompactPortrait ? 14 : layout.isPortrait ? 22 : 28,
        }}
      >
        {renderCard(left, leftTone, leftSpring, 12)}

        {/* VS divider badge */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: 18,
              fontWeight: 700,
              letterSpacing: "0.14em",
              color: COLORS.ivory,
              backgroundColor: COLORS.obsidianElevated,
              border: `1px solid ${COLORS.surfaceBorder}`,
              borderRadius: 999,
              padding: "8px 16px",
            }}
          >
            VS
          </span>
        </div>

        {renderCard(right, rightTone, rightSpring, 20)}
      </div>
    </div>
  );
};
