import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import type { Bridge } from "../schema/episode";
import {
  BRIDGE_LABELS,
  CHANNEL_BRAND,
  FONTS,
  getLayoutMetrics,
  type CanvasTheme,
} from "../lib/theme";

interface SceneSpan {
  id: string;
  startFrame: number;
  durationFrames: number;
}

interface TopChromeProps {
  series: string;
  bridge: Bridge;
  scenes: SceneSpan[];
  canvasTheme: CanvasTheme;
}

export const TopChrome: React.FC<TopChromeProps> = ({
  bridge,
  scenes,
  canvasTheme,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const layout = getLayoutMetrics(width, height);

  // Pick the latest scene that has started (handles transition overlap cleanly)
  let rawIndex = -1;
  for (let i = 0; i < scenes.length; i++) {
    const s = scenes[i];
    if (s && frame >= s.startFrame && frame < s.startFrame + s.durationFrames) {
      rawIndex = i;
    }
  }
  const currentSceneNumber = rawIndex === -1 ? scenes.length : rawIndex + 1;

  return (
    <div
      style={{
        position: "absolute",
        top: layout.topBarTop,
        left: layout.padX,
        right: layout.padX,
        display: "flex",
        flexDirection: "column",
        gap: layout.isPortrait ? 16 : 12,
        pointerEvents: "none",
        zIndex: 40,
      }}
    >
      {/* Instagram / Shorts segmented progress bar across all scenes */}
      <div
        style={{
          display: "flex",
          gap: scenes.length > 10 ? 5 : 7,
          width: "100%",
        }}
      >
        {scenes.map((span, idx) => {
          const isCompleted = idx < currentSceneNumber - 1;
          const rawProgress = isCompleted
            ? 1
            : (frame - span.startFrame) / Math.max(1, span.durationFrames);
          const clamped = Math.max(0, Math.min(1, rawProgress));
          return (
            <div
              key={span.id}
              style={{
                flex: span.durationFrames,
                height: layout.isPortrait ? 6 : 5,
                borderRadius: 99,
                backgroundColor: canvasTheme.progressTrack,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${clamped * 100}%`,
                  height: "100%",
                  borderRadius: 99,
                  backgroundColor: canvasTheme.progressFill,
                }}
              />
            </div>
          );
        })}
      </div>

      {/* PLAIN MONEY editorial badge + beat indicator */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 14,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            backgroundColor: canvasTheme.badgeBg,
            color: canvasTheme.badgeText,
            border: `2px solid ${canvasTheme.badgeBorder}`,
            borderRadius: 999,
            padding: layout.isPortrait ? "8px 18px" : "6px 16px",
            boxShadow: canvasTheme.isDark
              ? "0 6px 18px rgba(0,0,0,0.28)"
              : "0 4px 0 rgba(17,19,24,0.16)",
          }}
        >
          <span
            style={{
              width: 9,
              height: 9,
              borderRadius: 999,
              backgroundColor:
                canvasTheme.mood === "pop"
                  ? "#FF6B00"
                  : canvasTheme.mood === "alert"
                    ? "#B81D38"
                    : canvasTheme.accent,
              display: "inline-block",
              flexShrink: 0,
            }}
          />
          <span
            style={{
              fontFamily: FONTS.display,
              fontSize: layout.isPortrait ? 20 : 17,
              fontWeight: 800,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}
          >
            {CHANNEL_BRAND.name}
          </span>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
          }}
        >
          {!layout.isPortrait && (
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 14,
                fontWeight: 700,
                letterSpacing: "0.12em",
                color: canvasTheme.inkPrimary,
                border: `2px solid ${canvasTheme.cardBorder}`,
                borderRadius: 999,
                padding: "5px 14px",
                backgroundColor: canvasTheme.cardBg,
              }}
            >
              {BRIDGE_LABELS[bridge]}
            </span>
          )}
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: layout.isPortrait ? 19 : 16,
              fontWeight: 700,
              letterSpacing: "0.08em",
              color: canvasTheme.inkPrimary,
              backgroundColor: canvasTheme.cardBg,
              border: `2px solid ${canvasTheme.cardBorder}`,
              borderRadius: 999,
              padding: layout.isPortrait ? "6px 14px" : "5px 12px",
            }}
          >
            {String(currentSceneNumber).padStart(2, "0")} /{" "}
            {String(scenes.length).padStart(2, "0")}
          </span>
        </div>
      </div>
    </div>
  );
};
