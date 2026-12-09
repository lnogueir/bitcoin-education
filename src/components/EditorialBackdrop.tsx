import React from "react";
import {
  AbsoluteFill,
  interpolate,
  interpolateColors,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { Accent } from "../schema/episode";
import { resolveCanvasTheme, type CanvasTheme } from "../lib/theme";

export interface BackdropBeatKeyframe {
  startFrame: number;
  endFrame: number;
  theme: CanvasTheme;
}

interface EditorialBackdropProps {
  canvasTheme?: CanvasTheme;
  accent?: Accent;
  sceneIndex?: number;
  /** Optional full-video timeline keyframes for continuous 18-frame color morphing */
  beats?: BackdropBeatKeyframe[];
}

const COLOR_MORPH_HALF_FRAMES = 9; // 18 frames (~0.60s) silky color morph across boundaries

interface MorphedBackdropColors {
  bgFrom: string;
  bgTo: string;
  ribbonColor: string;
  ribbonAltColor: string;
  gridDotColor: string;
  spotlightColor: string;
  inkPrimary: string;
  isDark: boolean;
  ribbonOpacity: number;
}

function resolveMorphedColors(
  frame: number,
  fallbackTheme: CanvasTheme,
  beats?: BackdropBeatKeyframe[]
): MorphedBackdropColors {
  if (!beats || beats.length === 0) {
    return {
      bgFrom: fallbackTheme.bgFrom,
      bgTo: fallbackTheme.bgTo,
      ribbonColor: fallbackTheme.ribbonColor,
      ribbonAltColor: fallbackTheme.ribbonAltColor,
      gridDotColor: fallbackTheme.gridDotColor,
      spotlightColor: fallbackTheme.spotlightColor,
      inkPrimary: fallbackTheme.inkPrimary,
      isDark: fallbackTheme.isDark,
      ribbonOpacity: fallbackTheme.mood === "pop" ? 0.55 : 0.72,
    };
  }

  // Check if frame is within ±9 frames of any beat boundary for smooth 18f morph
  for (let i = 0; i < beats.length - 1; i++) {
    const curr = beats[i];
    const next = beats[i + 1];
    if (!curr || !next) continue;
    const boundary = next.startFrame;
    const morphStart = boundary - COLOR_MORPH_HALF_FRAMES;
    const morphEnd = boundary + COLOR_MORPH_HALF_FRAMES;

    if (frame >= morphStart && frame <= morphEnd) {
      const t = interpolate(frame, [morphStart, morphEnd], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      const a = curr.theme;
      const b = next.theme;
      return {
        bgFrom: interpolateColors(t, [0, 1], [a.bgFrom, b.bgFrom]),
        bgTo: interpolateColors(t, [0, 1], [a.bgTo, b.bgTo]),
        ribbonColor: interpolateColors(t, [0, 1], [a.ribbonColor, b.ribbonColor]),
        ribbonAltColor: interpolateColors(
          t,
          [0, 1],
          [a.ribbonAltColor, b.ribbonAltColor]
        ),
        gridDotColor: interpolateColors(
          t,
          [0, 1],
          [a.gridDotColor, b.gridDotColor]
        ),
        spotlightColor: interpolateColors(
          t,
          [0, 1],
          [a.spotlightColor, b.spotlightColor]
        ),
        inkPrimary: interpolateColors(t, [0, 1], [a.inkPrimary, b.inkPrimary]),
        isDark: t < 0.5 ? a.isDark : b.isDark,
        ribbonOpacity: interpolate(
          t,
          [0, 1],
          [a.mood === "pop" ? 0.55 : 0.72, b.mood === "pop" ? 0.55 : 0.72]
        ),
      };
    }
  }

  // Otherwise locate active beat directly
  let active = beats[beats.length - 1]?.theme ?? fallbackTheme;
  for (let i = 0; i < beats.length; i++) {
    const b = beats[i];
    if (b && frame >= b.startFrame && frame < b.endFrame) {
      active = b.theme;
      break;
    }
  }

  return {
    bgFrom: active.bgFrom,
    bgTo: active.bgTo,
    ribbonColor: active.ribbonColor,
    ribbonAltColor: active.ribbonAltColor,
    gridDotColor: active.gridDotColor,
    spotlightColor: active.spotlightColor,
    inkPrimary: active.inkPrimary,
    isDark: active.isDark,
    ribbonOpacity: active.mood === "pop" ? 0.55 : 0.72,
  };
}

export const EditorialBackdrop: React.FC<EditorialBackdropProps> = ({
  canvasTheme,
  accent = "orange",
  sceneIndex = 0,
  beats,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const fallbackTheme =
    canvasTheme ?? resolveCanvasTheme("auto", accent, sceneIndex);
  const colors = resolveMorphedColors(frame, fallbackTheme, beats);
  const isPortrait = height > width;

  // Uninterrupted living motion from frame 0 to the final frame (never resets on beats!)
  const dotDriftX = (frame * 0.42) % 44;
  const dotDriftY = (frame * 0.26) % 44;

  const ribbonShift = interpolate(Math.sin(frame * 0.022), [-1, 1], [-24, 24]);
  const ribbonAngle = interpolate(
    Math.sin(frame * 0.011),
    [-1, 1],
    [-8.5, -4.5]
  );
  const spotlightPulse = interpolate(
    Math.sin(frame * 0.032),
    [-1, 1],
    [0.85, 1.0]
  );

  // Continuous slow rotating architectural compass arcs + drifting editorial ticks
  const ringAngle = (frame * 0.14) % 360;
  const counterRingAngle = (-frame * 0.09) % 360;
  const tickDrift = (frame * 0.48) % 64;

  const ribbonTop = isPortrait ? "64%" : "58%";
  const ringCx = isPortrait ? width * 0.84 : width * 0.88;
  const ringCy = isPortrait ? height * 0.22 : height * 0.26;
  const ringR = isPortrait ? 250 : 220;

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(155deg, ${colors.bgFrom} 0%, ${colors.bgTo} 100%)`,
        overflow: "hidden",
      }}
    >
      {/* Ambient radial editorial spotlight */}
      <AbsoluteFill
        style={{
          opacity: spotlightPulse,
          background: `radial-gradient(ellipse ${isPortrait ? "78%" : "62%"} 50% at 50% ${isPortrait ? "36%" : "44%"}, ${colors.spotlightColor} 0%, transparent 72%)`,
        }}
      />

      {/* Crisp editorial dot-matrix / halftone pattern */}
      <AbsoluteFill
        style={{
          backgroundImage: `radial-gradient(circle, ${colors.gridDotColor} 1.8px, transparent 1.8px)`,
          backgroundSize: "44px 44px",
          backgroundPosition: `${dotDriftX}px ${dotDriftY}px`,
          maskImage:
            "radial-gradient(ellipse 92% 84% at 50% 48%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.28) 74%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 92% 84% at 50% 48%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.28) 74%, transparent 100%)",
        }}
      />

      {/* Living Studio Geometry: continuously rotating compass arcs & coordinate ticks */}
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          opacity: colors.isDark ? 0.22 : 0.14,
        }}
      >
        <g transform={`rotate(${ringAngle} ${ringCx} ${ringCy})`}>
          <circle
            cx={ringCx}
            cy={ringCy}
            r={ringR}
            fill="none"
            stroke={colors.inkPrimary}
            strokeWidth={1.6}
            strokeDasharray="18 14 4 14"
          />
        </g>
        <g transform={`rotate(${counterRingAngle} ${ringCx} ${ringCy})`}>
          <circle
            cx={ringCx}
            cy={ringCy}
            r={ringR * 0.68}
            fill="none"
            stroke={colors.ribbonColor}
            strokeWidth={2}
            strokeDasharray="48 28"
          />
        </g>

        {Array.from({ length: 12 }, (_, idx) => {
          const ty = ((idx * 160 + tickDrift) % (height - 160)) + 80;
          const isMajor = idx % 3 === 0;
          return (
            <line
              key={`tick-${idx}`}
              x1={22}
              y1={ty}
              x2={isMajor ? 42 : 32}
              y2={ty}
              stroke={colors.inkPrimary}
              strokeWidth={isMajor ? 2 : 1.2}
            />
          );
        })}
      </svg>

      {/* Bold sweeping diagonal studio color ribbon */}
      <div
        style={{
          position: "absolute",
          left: "-18%",
          right: "-18%",
          top: ribbonTop,
          height: isPortrait ? 190 : 140,
          transform: `translateY(${ribbonShift}px) rotate(${ribbonAngle}deg)`,
          backgroundColor: colors.ribbonAltColor,
          borderTop: `4px solid ${colors.ribbonColor}`,
          opacity: colors.ribbonOpacity,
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
          opacity: colors.isDark ? 0.22 : 0.16,
          pointerEvents: "none",
        }}
      >
        <g stroke={colors.inkPrimary} strokeWidth={2} fill="none">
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
