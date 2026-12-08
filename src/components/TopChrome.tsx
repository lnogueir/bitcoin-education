import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import type { Bridge } from "../schema/episode";
import { BRIDGE_LABELS, COLORS, FONTS, getLayoutMetrics } from "../lib/theme";

interface SceneSpan {
  id: string;
  startFrame: number;
  durationFrames: number;
}

interface TopChromeProps {
  series: string;
  bridge: Bridge;
  scenes: SceneSpan[];
}

export const TopChrome: React.FC<TopChromeProps> = ({
  series,
  bridge,
  scenes,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const layout = getLayoutMetrics(width, height);

  const rawIndex = scenes.findIndex(
    (s) => frame >= s.startFrame && frame < s.startFrame + s.durationFrames
  );
  const currentSceneNumber =
    rawIndex === -1 ? scenes.length : rawIndex + 1;

  return (
    <div
      style={{
        position: "absolute",
        top: layout.topBarTop,
        left: layout.padX,
        right: layout.padX,
        display: "flex",
        flexDirection: "column",
        gap: layout.isPortrait ? 18 : 14,
        pointerEvents: "none",
        zIndex: 30,
      }}
    >
      {/* Segmented progress bar across all scenes */}
      <div
        style={{
          display: "flex",
          gap: 8,
          width: "100%",
        }}
      >
        {scenes.map((span) => {
          const rawProgress =
            (frame - span.startFrame) / Math.max(1, span.durationFrames);
          const clamped = Math.max(0, Math.min(1, rawProgress));
          return (
            <div
              key={span.id}
              style={{
                flex: span.durationFrames,
                height: layout.isPortrait ? 5 : 4,
                borderRadius: 99,
                backgroundColor: "rgba(245, 242, 234, 0.16)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${clamped * 100}%`,
                  height: "100%",
                  borderRadius: 99,
                  background: `linear-gradient(90deg, ${COLORS.gold} 0%, ${COLORS.goldLight} 100%)`,
                  boxShadow:
                    clamped > 0 && clamped < 1
                      ? `0 0 10px ${COLORS.gold}`
                      : "none",
                }}
              />
            </div>
          );
        })}
      </div>

      {/* Series title & metadata row */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
          }}
        >
          <span
            style={{
              width: 10,
              height: 10,
              transform: "rotate(45deg)",
              backgroundColor: COLORS.gold,
              boxShadow: `0 0 12px ${COLORS.gold}`,
              display: "inline-block",
              flexShrink: 0,
            }}
          />
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: layout.isPortrait ? 20 : 17,
              fontWeight: 600,
              letterSpacing: "0.18em",
              color: COLORS.ivory,
              textTransform: "uppercase",
            }}
          >
            {series}
          </span>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
          }}
        >
          {!layout.isPortrait && (
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 14,
                letterSpacing: "0.14em",
                color: COLORS.ivoryMuted,
                border: `1px solid ${COLORS.surfaceBorder}`,
                borderRadius: 999,
                padding: "5px 14px",
                backgroundColor: "rgba(12, 16, 24, 0.65)",
              }}
            >
              {BRIDGE_LABELS[bridge]}
            </span>
          )}
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: layout.isPortrait ? 19 : 16,
              letterSpacing: "0.12em",
              color: COLORS.goldLight,
              fontWeight: 600,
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
