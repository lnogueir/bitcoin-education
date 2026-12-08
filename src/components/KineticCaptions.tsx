import React, { useMemo } from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { Accent, WordTiming } from "../schema/episode";
import { chunkWordTimings } from "../lib/timing";
import { COLORS, FONTS, getAccentPalette, getLayoutMetrics } from "../lib/theme";

interface KineticCaptionsProps {
  wordTimings: WordTiming[];
  accent?: Accent;
}

export const KineticCaptions: React.FC<KineticCaptionsProps> = ({
  wordTimings,
  accent = "gold",
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const layout = getLayoutMetrics(width, height);
  const palette = getAccentPalette(accent);

  const chunks = useMemo(
    () =>
      chunkWordTimings(
        wordTimings,
        layout.isPortrait ? 5 : 7,
        layout.isPortrait ? 32 : 52
      ),
    [wordTimings, layout.isPortrait]
  );

  const currentSec = frame / fps;

  // Find active chunk (keeping the last active chunk visible briefly until the next starts)
  let activeChunkIndex = -1;
  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const nextChunk = chunks[i + 1];
    if (!chunk) continue;
    const effectiveEnd = nextChunk ? nextChunk.startSec : chunk.endSec + 0.6;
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
    config: { damping: 18, stiffness: 220, mass: 0.7 },
  });

  const translateY = interpolate(chunkEntrance, [0, 1], [14, 0]);
  const opacity = interpolate(chunkEntrance, [0, 1], [0.25, 1]);

  return (
    <div
      style={{
        position: "absolute",
        left: layout.padX,
        right: layout.padX,
        bottom: layout.captionBottom,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
        zIndex: 25,
      }}
    >
      <div
        style={{
          transform: `translateY(${translateY}px)`,
          opacity,
          backgroundColor: COLORS.surfaceStrong,
          border: `1px solid ${COLORS.surfaceBorder}`,
          borderBottom: `2px solid ${palette.border}`,
          borderRadius: 18,
          padding: layout.isPortrait ? "18px 28px" : "14px 28px",
          maxWidth: layout.isPortrait ? "96%" : "78%",
          boxShadow: "0 18px 46px rgba(0, 0, 0, 0.58)",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "baseline",
          columnGap: layout.isPortrait ? 12 : 11,
          rowGap: 6,
          textAlign: "center",
        }}
      >
        {activeChunk.words.map((wt, idx) => {
          const isLastWordInScene =
            wt === wordTimings[wordTimings.length - 1];
          const isActive = isLastWordInScene
            ? currentSec >= wt.startSec && currentSec <= wt.endSec + 0.08
            : currentSec >= wt.startSec && currentSec < wt.endSec;
          const isSpoken = !isActive && currentSec >= wt.endSec;

          const wordStartFrame = Math.round(wt.startSec * fps);
          const pop = isActive
            ? spring({
                frame: Math.max(0, frame - wordStartFrame),
                fps,
                config: { damping: 14, stiffness: 280, mass: 0.5 },
              })
            : 0;
          const scale = isActive ? interpolate(pop, [0, 1], [1.0, 1.07]) : 1;

          return (
            <span
              key={`${wt.word}-${idx}`}
              style={{
                fontFamily: FONTS.sans,
                fontSize: layout.captionSize,
                fontWeight: isActive ? 800 : 600,
                lineHeight: 1.24,
                letterSpacing: "-0.01em",
                color: isActive
                  ? palette.bright
                  : isSpoken
                    ? COLORS.ivory
                    : COLORS.ivorySoft,
                transform: `scale(${scale})`,
                display: "inline-block",
                textShadow: isActive
                  ? `0 0 22px ${palette.glow}`
                  : "0 2px 8px rgba(0,0,0,0.6)",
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
