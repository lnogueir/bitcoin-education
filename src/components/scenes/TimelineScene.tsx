import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { TimelineScene as TimelineSceneType } from "../../schema/episode";
import { FONTS, getLayoutMetrics, type CanvasTheme } from "../../lib/theme";

interface Props {
  scene: TimelineSceneType;
  durationFrames: number;
  canvasTheme: CanvasTheme;
  sceneIndex: number;
}

export const TimelineScene: React.FC<Props> = ({
  scene,
  durationFrames,
  canvasTheme,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const layout = getLayoutMetrics(width, height);
  const { heading, items } = scene.visual;

  // Speech-paced spine & items spanning 8% -> 72% of durationFrames
  const headingStart = Math.round(durationFrames * 0.04);
  const spineStart = Math.round(durationFrames * 0.08);
  const spineEnd = Math.round(durationFrames * 0.72);
  const itemStep = Math.max(
    4,
    Math.round((spineEnd - spineStart) / Math.max(1, items.length))
  );

  const headingSpring = spring({
    frame: Math.max(0, frame - headingStart),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const spineProgress = interpolate(frame, [spineStart, spineEnd], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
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
        gap: isDenseLandscape ? 16 : isDense ? 22 : layout.isPortrait ? 30 : 32,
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
            letterSpacing: "0.18em",
            color: canvasTheme.inkPrimary,
            textTransform: "uppercase",
          }}
        >
          {heading}
        </div>
      )}

      {isHorizontal ? (
        <div style={{ position: "relative", paddingTop: 28 }}>
          <div
            style={{
              position: "absolute",
              top: 40,
              left: 24,
              right: 24,
              height: 5,
              borderRadius: 99,
              backgroundColor: canvasTheme.progressTrack,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${spineProgress * 100}%`,
                height: "100%",
                backgroundColor: canvasTheme.accent,
              }}
            />
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`,
              gap: 22,
            }}
          >
            {items.map((item, idx) => {
              const itemSpring = spring({
                frame: Math.max(0, frame - (spineStart + idx * itemStep)),
                fps,
                config: { damping: 14, stiffness: 170 },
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
                  <div
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 999,
                      backgroundColor: highlight
                        ? canvasTheme.accent
                        : canvasTheme.cardBg,
                      border: `4px solid ${highlight ? canvasTheme.inkPrimary : canvasTheme.accent}`,
                      marginLeft: 12,
                    }}
                  />

                  <div
                    style={{
                      backgroundColor: highlight
                        ? canvasTheme.captionPillBg
                        : canvasTheme.cardBg,
                      border: `2.5px solid ${canvasTheme.cardBorder}`,
                      borderRadius: 20,
                      padding: "20px 22px",
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                      boxShadow: canvasTheme.cardShadow,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: FONTS.mono,
                        fontSize: 23,
                        fontWeight: 700,
                        color: highlight
                          ? canvasTheme.captionPillText
                          : canvasTheme.accent,
                      }}
                    >
                      {item.year}
                    </span>
                    <span
                      style={{
                        fontFamily: FONTS.display,
                        fontSize: 27,
                        fontWeight: 800,
                        color: highlight
                          ? canvasTheme.captionPillText
                          : canvasTheme.inkPrimary,
                        lineHeight: 1.18,
                      }}
                    >
                      {item.title}
                    </span>
                    {item.detail && (
                      <span
                        style={{
                          fontFamily: FONTS.body,
                          fontSize: 19,
                          fontWeight: 500,
                          lineHeight: 1.35,
                          color: highlight
                            ? canvasTheme.captionPillText
                            : canvasTheme.inkSecondary,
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
        <div
          style={{
            position: "relative",
            display: "flex",
            flexDirection: "column",
            gap: isDenseLandscape ? 11 : isDense ? 15 : 22,
            paddingLeft: isDenseLandscape ? 40 : 46,
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 14,
              top: 14,
              bottom: 14,
              width: 5,
              borderRadius: 99,
              backgroundColor: canvasTheme.progressTrack,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: "100%",
                height: `${spineProgress * 100}%`,
                backgroundColor: canvasTheme.accent,
              }}
            />
          </div>

          {items.map((item, idx) => {
            const itemSpring = spring({
              frame: Math.max(0, frame - (spineStart + idx * itemStep)),
              fps,
              config: { damping: 14, stiffness: 170 },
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
                <div
                  style={{
                    position: "absolute",
                    left: isDenseLandscape ? -35 : -41,
                    top: isDenseLandscape ? 15 : isDense ? 19 : 24,
                    width: highlight ? 22 : 18,
                    height: highlight ? 22 : 18,
                    borderRadius: 999,
                    backgroundColor: highlight
                      ? canvasTheme.accent
                      : canvasTheme.cardBg,
                    border: `4px solid ${highlight ? canvasTheme.inkPrimary : canvasTheme.accent}`,
                  }}
                />

                <div
                  style={{
                    backgroundColor: highlight
                      ? canvasTheme.captionPillBg
                      : canvasTheme.cardBg,
                    border: `2.5px solid ${canvasTheme.cardBorder}`,
                    borderRadius: isDenseLandscape ? 14 : 20,
                    padding: isDenseLandscape
                      ? "11px 20px"
                      : isDense
                        ? "15px 24px"
                        : "22px 28px",
                    display: "flex",
                    flexDirection: "column",
                    gap: isDenseLandscape ? 4 : isDense ? 6 : 8,
                    boxShadow: canvasTheme.cardShadow,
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
                        fontWeight: 700,
                        color: highlight
                          ? canvasTheme.captionPillText
                          : canvasTheme.accent,
                      }}
                    >
                      {item.year}
                    </span>
                    <span
                      style={{
                        fontFamily: FONTS.display,
                        fontSize: isDenseLandscape
                          ? 22
                          : isDense
                            ? 28
                            : layout.isPortrait
                              ? 33
                              : 28,
                        fontWeight: 800,
                        color: highlight
                          ? canvasTheme.captionPillText
                          : canvasTheme.inkPrimary,
                        lineHeight: 1.16,
                      }}
                    >
                      {item.title}
                    </span>
                  </div>
                  {item.detail && (
                    <span
                      style={{
                        fontFamily: FONTS.body,
                        fontSize: isDenseLandscape
                          ? 17
                          : isDense
                            ? 21
                            : layout.isPortrait
                              ? 24
                              : 21,
                        fontWeight: 500,
                        lineHeight: 1.32,
                        color: highlight
                          ? canvasTheme.captionPillText
                          : canvasTheme.inkSecondary,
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
