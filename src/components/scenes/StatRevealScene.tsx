import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { StatRevealScene as StatRevealSceneType } from "../../schema/episode";
import {
  COLORS,
  FONTS,
  getAccentPalette,
  getLayoutMetrics,
} from "../../lib/theme";

interface Props {
  scene: StatRevealSceneType;
}

/**
 * Formats an animated count-up string only when the stat value represents a
 * single numeric figure (e.g. "21,000,000", "$36T", "96%", "10.4x").
 * Multi-number ranges or comparisons like "95% → <5%" or "Interest > Education"
 * are returned intact so they are never mangled.
 */
function formatAnimatedValue(rawValue: string, progress: number): string {
  if (/[→←↔<>]/.test(rawValue)) return rawValue;

  const match = rawValue.match(/^([^0-9-]*)(-?[0-9][0-9,]*(?:\.[0-9]+)?)([^0-9]*)$/);
  if (!match) return rawValue;

  const prefix = match[1] ?? "";
  const numStr = match[2] ?? "";
  const suffix = match[3] ?? "";

  // Only animate compact numeric tokens (skip prose phrases with embedded numbers)
  if (prefix.trim().length > 4 || suffix.trim().length > 6) {
    return rawValue;
  }

  const target = Number(numStr.replace(/,/g, ""));
  if (!Number.isFinite(target)) return rawValue;

  const hasCommas = numStr.includes(",");
  const decimalPart = numStr.split(".")[1];
  const decimals = decimalPart ? decimalPart.length : 0;

  const current = target * Math.max(0, Math.min(1, progress));
  const formatted = hasCommas
    ? current.toLocaleString("en-US", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })
    : current.toFixed(decimals);

  return `${prefix}${formatted}${suffix}`;
}

export const StatRevealScene: React.FC<Props> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const layout = getLayoutMetrics(width, height);
  const palette = getAccentPalette(scene.accent);
  const { kicker, value, unit, label, sublabel, comparison } = scene.visual;

  const kickerSpring = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 160 },
  });

  const numberSpring = spring({
    frame: Math.max(0, frame - 4),
    fps,
    config: { damping: 20, stiffness: 90, mass: 1.0 },
  });

  const labelSpring = spring({
    frame: Math.max(0, frame - 14),
    fps,
    config: { damping: 18, stiffness: 140 },
  });

  const barSpring = spring({
    frame: Math.max(0, frame - 24),
    fps,
    config: { damping: 18, stiffness: 100 },
  });

  const displayValue = formatAnimatedValue(value, numberSpring);
  const valueFontSize =
    value.length > 18
      ? layout.isPortrait
        ? 56
        : 64
      : value.length > 14
        ? layout.isPortrait
          ? 64
          : 72
        : value.length > 10
          ? layout.isPortrait
            ? 88
            : 96
          : value.length > 6
            ? layout.isPortrait
              ? 118
              : 122
            : layout.isPortrait
              ? 148
              : 144;

  const maxComparisonVal = comparison
    ? Math.max(Math.abs(comparison.fromValue), Math.abs(comparison.toValue), 1)
    : 1;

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
        alignItems: "center",
        gap: layout.isPortrait ? 34 : 26,
        textAlign: "center",
      }}
    >
      {kicker && (
        <div
          style={{
            opacity: kickerSpring,
            transform: `translateY(${interpolate(kickerSpring, [0, 1], [16, 0])}px)`,
            fontFamily: FONTS.mono,
            fontSize: layout.kickerSize,
            fontWeight: 700,
            letterSpacing: "0.22em",
            color: palette.bright,
            textTransform: "uppercase",
            padding: "8px 20px",
            borderRadius: 999,
            backgroundColor: palette.soft,
            border: `1px solid ${palette.border}`,
          }}
        >
          {kicker}
        </div>
      )}

      {/* Giant animated metric readout */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 10,
          transform: `scale(${interpolate(numberSpring, [0, 1], [0.9, 1])})`,
          opacity: interpolate(numberSpring, [0, 0.25, 1], [0, 1, 1]),
        }}
      >
        <div
          style={{
            fontFamily: FONTS.mono,
            fontSize: valueFontSize,
            fontWeight: 800,
            lineHeight: 1.0,
            letterSpacing: "-0.04em",
            color: palette.bright,
            textShadow: `0 0 42px ${palette.glow}`,
          }}
        >
          {displayValue}
        </div>

        {unit && (
          <div
            style={{
              fontFamily: FONTS.mono,
              fontSize: layout.isPortrait ? 26 : 22,
              fontWeight: 600,
              letterSpacing: "0.24em",
              color: COLORS.ivoryMuted,
              textTransform: "uppercase",
            }}
          >
            {unit}
          </div>
        )}
      </div>

      {/* Label & Sublabel */}
      <div
        style={{
          opacity: labelSpring,
          transform: `translateY(${interpolate(labelSpring, [0, 1], [20, 0])}px)`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 12,
          maxWidth: layout.isPortrait ? "92%" : "72%",
        }}
      >
        <div
          style={{
            fontFamily: FONTS.serif,
            fontSize: layout.isPortrait ? 44 : 40,
            fontWeight: 700,
            lineHeight: 1.18,
            color: COLORS.ivory,
          }}
        >
          {label}
        </div>
        {sublabel && (
          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: layout.isPortrait ? 27 : 23,
              lineHeight: 1.4,
              color: COLORS.ivoryMuted,
            }}
          >
            {sublabel}
          </div>
        )}
      </div>

      {/* Optional Horizontal Comparison Bar Chart */}
      {comparison && (
        <div
          style={{
            width: layout.isPortrait ? "100%" : "74%",
            marginTop: 8,
            backgroundColor: COLORS.surface,
            border: `1px solid ${COLORS.surfaceBorder}`,
            borderRadius: 22,
            padding: layout.isPortrait ? "28px 32px" : "24px 36px",
            display: "flex",
            flexDirection: "column",
            gap: 20,
            textAlign: "left",
            opacity: interpolate(barSpring, [0, 0.2, 1], [0, 1, 1]),
          }}
        >
          {[
            {
              lbl: comparison.fromLabel,
              val: comparison.fromValue,
              color: COLORS.muted,
              glow: "none",
            },
            {
              lbl: comparison.toLabel,
              val: comparison.toValue,
              color: palette.main,
              glow: `0 0 16px ${palette.glow}`,
            },
          ].map((row, idx) => {
            const pct = Math.max(
              6,
              (Math.abs(row.val) / maxComparisonVal) * 100
            );
            const animatedWidth = pct * barSpring;
            const unitSuffix = comparison.unit ? comparison.unit : "";

            return (
              <div
                key={`${row.lbl}-${idx}`}
                style={{ display: "flex", flexDirection: "column", gap: 8 }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "baseline",
                    gap: 12,
                  }}
                >
                  <span
                    style={{
                      fontFamily: FONTS.sans,
                      fontSize: layout.isPortrait ? 23 : 20,
                      color: idx === 1 ? COLORS.ivory : COLORS.ivoryMuted,
                      fontWeight: idx === 1 ? 600 : 400,
                    }}
                  >
                    {row.lbl}
                  </span>
                  <span
                    style={{
                      fontFamily: FONTS.mono,
                      fontSize: layout.isPortrait ? 24 : 21,
                      fontWeight: 700,
                      color: idx === 1 ? palette.bright : COLORS.ivorySoft,
                    }}
                  >
                    {row.val.toLocaleString("en-US")}
                    {unitSuffix}
                  </span>
                </div>
                <div
                  style={{
                    width: "100%",
                    height: layout.isPortrait ? 14 : 12,
                    borderRadius: 999,
                    backgroundColor: "rgba(245, 242, 234, 0.08)",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${animatedWidth}%`,
                      height: "100%",
                      borderRadius: 999,
                      backgroundColor: row.color,
                      boxShadow: row.glow,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
