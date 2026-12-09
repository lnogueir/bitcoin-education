import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import type { Bridge } from "../schema/episode";
import {
  BRIDGE_LABELS,
  FONTS,
  getLayoutMetrics,
  type CanvasTheme,
} from "../lib/theme";
import { UnprintableLogo } from "./UnprintableLogo";

interface TopChromeProps {
  bridge: Bridge;
  totalFrames: number;
  canvasTheme: CanvasTheme;
}

export const TopChrome: React.FC<TopChromeProps> = ({
  bridge,
  totalFrames,
  canvasTheme,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const layout = getLayoutMetrics(width, height);

  const progressPct = Math.max(
    0,
    Math.min(100, (frame / Math.max(1, totalFrames - 1)) * 100)
  );

  return (
    <>
      {/* ONE continuous sleek 4px progress hairline across the very top edge */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 4,
          backgroundColor: canvasTheme.progressTrack,
          pointerEvents: "none",
          zIndex: 50,
        }}
      >
        <div
          style={{
            width: `${progressPct}%`,
            height: "100%",
            backgroundColor: canvasTheme.progressFill,
            boxShadow: `0 0 12px ${canvasTheme.progressFill}`,
          }}
        />
      </div>

      {/* Clean floating UNPRINTA₿LE pill top-left + subtle topic pill top-right (zero slide counter!) */}
      <div
        style={{
          position: "absolute",
          top: layout.topBarTop,
          left: layout.padX,
          right: layout.padX,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 14,
          pointerEvents: "none",
          zIndex: 40,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            backgroundColor: canvasTheme.badgeBg,
            color: canvasTheme.badgeText,
            border: `2px solid ${canvasTheme.badgeBorder}`,
            borderRadius: 999,
            padding: layout.isPortrait ? "7px 20px" : "6px 16px",
            boxShadow: canvasTheme.isDark
              ? "0 6px 18px rgba(0,0,0,0.28)"
              : "0 4px 0 rgba(17,19,24,0.16)",
          }}
        >
          <UnprintableLogo
            fontSize={layout.isPortrait ? 21 : 18}
            letterSpacing="0.06em"
            textColor={canvasTheme.badgeText}
            btcColor="#F7931A"
            btcBgColor={canvasTheme.mood !== "light" ? "#111318" : undefined}
          />
        </div>

        <span
          style={{
            fontFamily: FONTS.mono,
            fontSize: layout.isPortrait ? 16 : 15,
            fontWeight: 700,
            letterSpacing: "0.14em",
            color: canvasTheme.inkPrimary,
            border: `2px solid ${canvasTheme.cardBorder}`,
            borderRadius: 999,
            padding: layout.isPortrait ? "7px 16px" : "6px 14px",
            backgroundColor: canvasTheme.cardBg,
            textTransform: "uppercase",
          }}
        >
          {BRIDGE_LABELS[bridge]}
        </span>
      </div>
    </>
  );
};
