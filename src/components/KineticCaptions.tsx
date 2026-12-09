import React, { useMemo } from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { WordTiming } from "../schema/episode";
import { chunkWordTimings } from "../lib/timing";
import { FONTS, getLayoutMetrics, type CanvasTheme } from "../lib/theme";

interface KineticCaptionsProps {
  wordTimings: WordTiming[];
  canvasTheme: CanvasTheme;
  /** Optional scene duration in frames so final chunk fades gently without abrupt snap */
  durationFrames?: number;
}

export const KineticCaptions: React.FC<KineticCaptionsProps> = ({
  wordTimings,
  canvasTheme,
  durationFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const layout = getLayoutMetrics(width, height);

  const chunks = useMemo(
    () =>
      chunkWordTimings(
        wordTimings,
        layout.isPortrait ? 3 : 5,
        layout.isPortrait ? 20 : 36
      ),
    [wordTimings, layout.isPortrait]
  );

  const currentSec = frame / fps;

  let activeChunkIndex = -1;
  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const nextChunk = chunks[i + 1];
    if (!chunk) continue;
    const effectiveEnd = nextChunk ? nextChunk.startSec : chunk.endSec + 0.5;
    if (currentSec >= chunk.startSec - 0.04 && currentSec < effectiveEnd) {
      activeChunkIndex = i;
      break;
    }
  }

  if (activeChunkIndex === -1 && chunks.length > 0) {
    const first = chunks[0];
    if (first && currentSec < first.startSec) {
      activeChunkIndex = 0;
    }
  }

  const activeChunk = activeChunkIndex >= 0 ? chunks[activeChunkIndex] : null;
  if (!activeChunk) return null;

  const chunkStartFrame = Math.max(0, Math.round(activeChunk.startSec * fps));
  const chunkEntrance = spring({
    frame: Math.max(0, frame - chunkStartFrame),
    fps,
    config: { damping: 16, stiffness: 240, mass: 0.55 },
  });

  const translateY = interpolate(chunkEntrance, [0, 1], [10, 0]);
  const enterOpacity = interpolate(chunkEntrance, [0, 1], [0.35, 1]);
  const tailFade =
    durationFrames !== undefined && durationFrames > 12
      ? interpolate(
          frame,
          [durationFrames - 6, durationFrames],
          [1, 0],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        )
      : 1;
  const opacity = enterOpacity * tailFade;

  // Crisp 8-direction outline + soft shadow for frameless readability on any morphed canvas
  const s = canvasTheme.captionStroke;
  const strokeShadow = [
    `-3px -3px 0 ${s}`,
    `3px -3px 0 ${s}`,
    `-3px 3px 0 ${s}`,
    `3px 3px 0 ${s}`,
    `0 -3px 0 ${s}`,
    `0 3px 0 ${s}`,
    `-3px 0 0 ${s}`,
    `3px 0 0 ${s}`,
    `0 8px 20px rgba(0, 0, 0, 0.28)`,
  ].join(", ");

  return (
    <div
      style={{
        position: "absolute",
        left: layout.padX * 0.7,
        right: layout.padX * 0.7,
        bottom: layout.captionBottom,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
        zIndex: 35,
      }}
    >
      <div
        style={{
          transform: `translateY(${translateY}px)`,
          opacity,
          maxWidth: layout.isPortrait ? "96%" : "82%",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "center",
          columnGap: layout.isPortrait ? 16 : 14,
          rowGap: 10,
          textAlign: "center",
        }}
      >
        {activeChunk.words.map((wt, idx) => {
          const isLastWordInScene = wt === wordTimings[wordTimings.length - 1];
          const isActive = isLastWordInScene
            ? currentSec >= wt.startSec && currentSec <= wt.endSec + 0.08
            : currentSec >= wt.startSec && currentSec < wt.endSec;

          const wordStartFrame = Math.round(wt.startSec * fps);
          const pop = isActive
            ? spring({
                frame: Math.max(0, frame - wordStartFrame),
                fps,
                config: { damping: 12, stiffness: 300, mass: 0.45 },
              })
            : 0;

          const scale = isActive ? interpolate(pop, [0, 1], [1.0, 1.12]) : 1.0;
          const liftY = isActive ? interpolate(pop, [0, 1], [0, -3]) : 0;

          return (
            <span
              key={`${wt.word}-${idx}`}
              style={{
                fontFamily: FONTS.body,
                fontSize: layout.captionSize,
                fontWeight: 800,
                lineHeight: 1.15,
                letterSpacing: "-0.02em",
                display: "inline-block",
                padding: isActive ? "4px 16px 6px" : "4px 4px 6px",
                borderRadius: 14,
                backgroundColor: isActive
                  ? canvasTheme.captionPillBg
                  : "transparent",
                color: isActive
                  ? canvasTheme.captionPillText
                  : canvasTheme.captionText,
                transform: `translateY(${liftY}px) scale(${scale})`,
                boxShadow: isActive
                  ? "0 8px 22px rgba(0, 0, 0, 0.24)"
                  : "none",
                textShadow: isActive ? "none" : strokeShadow,
              }}
            >
              {wt.word}
            </span>
          );
        })}
      </div>
    </div>
  );
};
