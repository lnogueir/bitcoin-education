import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { Accent } from "../schema/episode";
import { resolveCanvasTheme, type CanvasTheme } from "../lib/theme";

interface EditorialBackdropProps {
  canvasTheme?: CanvasTheme;
  accent?: Accent;
  sceneIndex?: number;
}

export const EditorialBackdrop: React.FC<EditorialBackdropProps> = ({
  canvasTheme,
  accent = "orange",
  sceneIndex = 0,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const theme = canvasTheme ?? resolveCanvasTheme("auto", accent, sceneIndex);
  const isPortrait = height > width;

  // Gentle living parallax drift for editorial dot-matrix grid
  const dotDriftX = (frame * 0.45) % 44;
  const dotDriftY = (frame * 0.28) % 44;

  // Sweeping diagonal press-pop color ribbon with subtle drift
  const ribbonShift = interpolate(
    Math.sin(frame * 0.025 + sceneIndex * 1.1),
    [-1, 1],
    [-28, 28]
  );
  const spotlightPulse = interpolate(
    Math.sin(frame * 0.04 + sceneIndex),
    [-1, 1],
    [0.82, 1.0]
  );

  const ribbonTop = isPortrait ? "64%" : "58%";
  const ribbonAngle = sceneIndex % 2 === 0 ? -9 : 8;

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(155deg, ${theme.bgFrom} 0%, ${theme.bgTo} 100%)`,
        overflow: "hidden",
      }}
    >
      {/* Ambient radial editorial spotlight */}
      <AbsoluteFill
        style={{
          opacity: spotlightPulse,
          background: `radial-gradient(ellipse ${isPortrait ? "78%" : "62%"} 50% at 50% ${isPortrait ? "36%" : "44%"}, ${theme.spotlightColor} 0%, transparent 72%)`,
        }}
      />

      {/* Crisp editorial dot-matrix / halftone pattern */}
      <AbsoluteFill
        style={{
          backgroundImage: `radial-gradient(circle, ${theme.gridDotColor} 1.8px, transparent 1.8px)`,
          backgroundSize: "44px 44px",
          backgroundPosition: `${dotDriftX}px ${dotDriftY}px`,
          maskImage:
            "radial-gradient(ellipse 92% 84% at 50% 48%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.28) 74%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 92% 84% at 50% 48%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.28) 74%, transparent 100%)",
        }}
      />

      {/* Bold sweeping diagonal Modern Press Pop color ribbon */}
      <div
        style={{
          position: "absolute",
          left: "-18%",
          right: "-18%",
          top: ribbonTop,
          height: isPortrait ? 190 : 140,
          transform: `translateY(${ribbonShift}px) rotate(${ribbonAngle}deg)`,
          backgroundColor: theme.ribbonAltColor,
          borderTop: `4px solid ${theme.ribbonColor}`,
          opacity: theme.mood === "pop" ? 0.55 : 0.72,
          pointerEvents: "none",
        }}
      />

      {/* Secondary thin top editorial accent stripe */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 8,
          backgroundColor: theme.ribbonColor,
          pointerEvents: "none",
        }}
      />

      {/* Crisp print-style corner registration marks */}
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{
          position: "absolute",
          inset: 0,
          opacity: theme.isDark ? 0.24 : 0.18,
          pointerEvents: "none",
        }}
      >
        <g stroke={theme.inkPrimary} strokeWidth={2} fill="none">
          <path d="M 28 56 L 28 28 L 56 28" />
          <path d={`M ${width - 56} 28 L ${width - 28} 28 L ${width - 28} 56`} />
          <path
            d={`M 28 ${height - 56} L 28 ${height - 28} L 56 ${height - 28}`}
          />
          <path
            d={`M ${width - 56} ${height - 28} L ${width - 28} ${height - 28} L ${width - 28} ${height - 56}`}
          />
        </g>
      </svg>
    </AbsoluteFill>
  );
};
