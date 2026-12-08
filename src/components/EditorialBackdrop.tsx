import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { Accent } from "../schema/episode";
import { COLORS, getAccentPalette } from "../lib/theme";

interface EditorialBackdropProps {
  accent?: Accent;
}

export const EditorialBackdrop: React.FC<EditorialBackdropProps> = ({
  accent = "gold",
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const palette = getAccentPalette(accent);

  const gridDriftX = (frame * 0.22) % 80;
  const gridDriftY = (frame * 0.14) % 80;
  const glowPulse = interpolate(
    Math.sin(frame * 0.03),
    [-1, 1],
    [0.72, 1.0]
  );

  const isPortrait = height > width;
  const glowCenterY = isPortrait ? "38%" : "44%";
  const glowRadius = isPortrait ? "68%" : "58%";

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.obsidian,
        overflow: "hidden",
      }}
    >
      {/* Base obsidian depth gradient */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 50% ${glowCenterY}, ${COLORS.obsidianMid} 0%, ${COLORS.obsidian} 74%)`,
        }}
      />

      {/* Ambient accent radial spotlight */}
      <AbsoluteFill
        style={{
          opacity: glowPulse,
          background: `radial-gradient(ellipse ${glowRadius} 46% at 50% ${glowCenterY}, ${palette.glow} 0%, transparent 70%)`,
        }}
      />

      {/* Secondary faint counter-glow near bottom */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 65% 32% at 50% 96%, rgba(247, 147, 26, 0.07) 0%, transparent 70%)`,
        }}
      />

      {/* Subtle architectural editorial grid */}
      <AbsoluteFill
        style={{
          opacity: 0.42,
          backgroundImage: `
            linear-gradient(to right, ${COLORS.hairline} 1px, transparent 1px),
            linear-gradient(to bottom, ${COLORS.hairline} 1px, transparent 1px)
          `,
          backgroundSize: "80px 80px",
          backgroundPosition: `${gridDriftX}px ${gridDriftY}px`,
          maskImage:
            "radial-gradient(ellipse 86% 78% at 50% 48%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.18) 72%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 86% 78% at 50% 48%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.18) 72%, transparent 100%)",
        }}
      />

      {/* Subtle architectural corner registration marks */}
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{
          position: "absolute",
          inset: 0,
          opacity: 0.22,
          pointerEvents: "none",
        }}
      >
        <g stroke={COLORS.ivory} strokeWidth={1.2} fill="none">
          {/* Top-left tick */}
          <path d={`M 34 62 L 34 34 L 62 34`} />
          {/* Top-right tick */}
          <path d={`M ${width - 62} 34 L ${width - 34} 34 L ${width - 34} 62`} />
          {/* Bottom-left tick */}
          <path d={`M 34 ${height - 62} L 34 ${height - 34} L 62 ${height - 34}`} />
          {/* Bottom-right tick */}
          <path
            d={`M ${width - 62} ${height - 34} L ${width - 34} ${height - 34} L ${width - 34} ${height - 62}`}
          />
        </g>
      </svg>

      {/* Deterministic subtle film-grain SVG overlay */}
      <svg
        width="100%"
        height="100%"
        style={{
          position: "absolute",
          inset: 0,
          opacity: 0.045,
          mixBlendMode: "overlay",
          pointerEvents: "none",
        }}
      >
        <filter id="editorial-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.82"
            numOctaves={2}
            seed={7}
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#editorial-grain)" />
      </svg>

      {/* Soft cinematic edge vignette */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 92% 88% at 50% 50%, transparent 56%, rgba(4, 5, 8, 0.72) 100%)",
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};
