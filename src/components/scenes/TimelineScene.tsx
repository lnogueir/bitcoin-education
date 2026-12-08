import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { TimelineScene as TimelineSceneType } from "../../schema/episode";
import {
  COLORS,
  FONTS,
  getAccentPalette,
  getLayoutMetrics,
} from "../../lib/theme";

interface Props {
  scene: TimelineSceneType;
}

export const TimelineScene: React.FC<Props> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const layout = getLayoutMetrics(width, height);
  const palette = getAccentPalette(scene.accent);
  const { heading, items } = scene.visual;

  const headingSpring = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const spineSpring = spring({
    frame: Math.max(0, frame - 4),
    fps,
    config: { damping: 24, stiffness: 80 },
  });

  const isHorizontal = !layout.isPortrait && items.length <= 4;
  const isDense = items.length >= 5;
  const isDenseLandscape = !layout.isPortrait && isDense;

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
        gap: isDenseLandscape ? 18 : isDense ? 24 : layout.isPortrait ? 34 : 36,
      }}
    >
      {heading && (
        <div
          style={{
            opacity: headingSpring,
            transform: `translateY(${interpolate(headingSpring, [0, 1], [16, 0])}px)`,
            fontFamily: FONTS.mono,
            fontSize: layout.isPortrait ? 24 : 22,
            fontWeight: 700,
            letterSpacing: "0.2em",
            color: palette.bright,
            textTransform: "uppercase",
          }}
        >
          {heading}
        </div>
      )}

      {isHorizontal ? (
        /* Horizontal timeline rail for landscape 16:9 */
        <div style={{ position: "relative", paddingTop: 28 }}>
          {/* Horizontal animated spine */}
          <div
            style={{
              position: "absolute",
              top: 40,
              left: 24,
              right: 24,
              height: 3,
              backgroundColor: "rgba(245, 242, 234, 0.14)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${spineSpring * 100}%`,
                height: "100%",
                background: `linear-gradient(90deg, ${palette.main}, ${palette.bright})`,
              }}
            />
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`,
              gap: 24,
            }}
          >
            {items.map((item, idx) => {
              const itemSpring = spring({
                frame: Math.max(0, frame - 8 - idx * 8),
                fps,
                config: { damping: 16, stiffness: 140 },
              });
              const highlight = Boolean(item.highlight);

              return (
                <div
                  key={`${item.year}-${idx}`}
                  style={{
                    opacity: itemSpring,
                    transform: `translateY(${interpolate(itemSpring, [0, 1], [24, 0])}px)`,
                    display: "flex",
                    flexDirection: "column",
                    gap: 18,
                  }}
                >
                  {/* Node dot */}
                  <div
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 999,
                      backgroundColor: highlight
                        ? palette.bright
                        : COLORS.obsidianMid,
                      border: `3px solid ${highlight ? palette.bright : palette.main}`,
                      boxShadow: highlight
                        ? `0 0 24px ${palette.main}`
                        : `0 0 10px ${palette.glow}`,
                      marginLeft: 12,
                    }}
                  />

                  <div
                    style={{
                      backgroundColor: highlight
                        ? palette.soft
                        : COLORS.surface,
                      border: `1px solid ${highlight ? palette.border : COLORS.surfaceBorder}`,
                      borderRadius: 20,
                      padding: "22px 24px",
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: FONTS.mono,
                        fontSize: 24,
                        fontWeight: 800,
                        color: highlight ? palette.bright : COLORS.goldLight,
                        letterSpacing: "0.06em",
                      }}
                    >
                      {item.year}
                    </span>
                    <span
                      style={{
                        fontFamily: FONTS.serif,
                        fontSize: 27,
                        fontWeight: 700,
                        color: COLORS.ivory,
                        lineHeight: 1.2,
                      }}
                    >
                      {item.title}
                    </span>
                    {item.detail && (
                      <span
                        style={{
                          fontFamily: FONTS.sans,
                          fontSize: 20,
                          lineHeight: 1.38,
                          color: COLORS.ivoryMuted,
                        }}
                      >
                        {item.detail}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Vertical editorial timeline spine for 9:16 (and 5+ item timelines) */
        <div
          style={{
            position: "relative",
            display: "flex",
            flexDirection: "column",
            gap: isDenseLandscape ? 11 : isDense ? 16 : 26,
            paddingLeft: isDenseLandscape ? 38 : 44,
          }}
        >
          {/* Vertical spine */}
          <div
            style={{
              position: "absolute",
              left: 14,
              top: 14,
              bottom: 14,
              width: 3,
              backgroundColor: "rgba(245, 242, 234, 0.14)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: "100%",
                height: `${spineSpring * 100}%`,
                background: `linear-gradient(180deg, ${palette.main}, ${palette.bright})`,
              }}
            />
          </div>

          {items.map((item, idx) => {
            const itemSpring = spring({
              frame: Math.max(0, frame - 8 - idx * 8),
              fps,
              config: { damping: 16, stiffness: 145 },
            });
            const highlight = Boolean(item.highlight);

            return (
              <div
                key={`${item.year}-${idx}`}
                style={{
                  position: "relative",
                  opacity: itemSpring,
                  transform: `translateX(${interpolate(itemSpring, [0, 1], [28, 0])}px)`,
                }}
              >
                {/* Timeline node */}
                <div
                  style={{
                    position: "absolute",
                    left: isDenseLandscape ? -33 : -40,
                    top: isDenseLandscape ? 16 : isDense ? 19 : 24,
                    width: highlight ? 20 : 16,
                    height: highlight ? 20 : 16,
                    borderRadius: 999,
                    backgroundColor: highlight
                      ? palette.bright
                      : COLORS.obsidianMid,
                    border: `3px solid ${highlight ? palette.bright : palette.main}`,
                    boxShadow: highlight
                      ? `0 0 24px ${palette.main}`
                      : `0 0 10px ${palette.glow}`,
                  }}
                />

                <div
                  style={{
                    backgroundColor: highlight ? palette.soft : COLORS.surface,
                    border: `1px solid ${highlight ? palette.border : COLORS.surfaceBorder}`,
                    borderRadius: isDenseLandscape ? 14 : 20,
                    padding: isDenseLandscape
                      ? "11px 20px"
                      : isDense
                        ? "15px 24px"
                        : "24px 30px",
                    display: "flex",
                    flexDirection: "column",
                    gap: isDenseLandscape ? 4 : isDense ? 6 : 8,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "baseline",
                      gap: 14,
                      flexWrap: "wrap",
                    }}
                  >
                    <span
                      style={{
                        fontFamily: FONTS.mono,
                        fontSize: isDenseLandscape
                          ? 19
                          : isDense
                            ? 22
                            : layout.isPortrait
                              ? 25
                              : 22,
                        fontWeight: 800,
                        color: highlight ? palette.bright : COLORS.goldLight,
                        letterSpacing: "0.06em",
                      }}
                    >
                      {item.year}
                    </span>
                    <span
                      style={{
                        fontFamily: FONTS.serif,
                        fontSize: isDenseLandscape
                          ? 22
                          : isDense
                            ? 28
                            : layout.isPortrait
                              ? 33
                              : 28,
                        fontWeight: 700,
                        color: COLORS.ivory,
                        lineHeight: 1.18,
                      }}
                    >
                      {item.title}
                    </span>
                  </div>
                  {item.detail && (
                    <span
                      style={{
                        fontFamily: FONTS.sans,
                        fontSize: isDenseLandscape
                          ? 17
                          : isDense
                            ? 21
                            : layout.isPortrait
                              ? 24
                              : 21,
                        lineHeight: 1.32,
                        color: COLORS.ivorySoft,
                      }}
                    >
                      {item.detail}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
