import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { StatRevealScene as StatRevealSceneType } from "../../schema/episode";
import { FONTS, getLayoutMetrics, type CanvasTheme } from "../../lib/theme";

interface Props {
  scene: StatRevealSceneType;
  durationFrames: number;
  canvasTheme: CanvasTheme;
  sceneIndex: number;
}

/**
 * Formats an animated count-up string only when the stat value represents a
 * single numeric figure (e.g. "21,000,000", "$36T", "96%", "10.4x").
 */
function formatAnimatedValue(rawValue: string, progress: number): string {
  if (/[→←↔<>=]/.test(rawValue)) return rawValue;

  const match = rawValue.match(
    /^([^0-9-]*)(-?[0-9][0-9,]*(?:\.[0-9]+)?)([^0-9]*)$/
  );
  if (!match) return rawValue;

  const prefix = match[1] ?? "";
  const numStr = match[2] ?? "";
  const suffix = match[3] ?? "";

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

export const StatRevealScene: React.FC<Props> = ({
  scene,
  durationFrames,
  canvasTheme,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const layout = getLayoutMetrics(width, height);
  const { kicker, value, unit, label, sublabel, comparison } = scene.visual;

  // Pace across 8% -> 72% of durationFrames
  const kickerStart = Math.round(durationFrames * 0.06);
  const valueStart = Math.round(durationFrames * 0.12);
  const underlineStart = Math.round(durationFrames * 0.28);
  const labelStart = Math.round(durationFrames * 0.34);
  const barStart = Math.round(durationFrames * 0.5);

  const kickerSpring = spring({
    frame: Math.max(0, frame - kickerStart),
    fps,
    config: { damping: 16, stiffness: 180 },
  });

  const numberSpring = spring({
    frame: Math.max(0, frame - valueStart),
    fps,
    config: { damping: 14, stiffness: 130, mass: 0.9 },
  });

  const underlineSpring = spring({
    frame: Math.max(0, frame - underlineStart),
    fps,
    config: { damping: 18, stiffness: 130 },
  });

  const labelSpring = spring({
    frame: Math.max(0, frame - labelStart),
    fps,
    config: { damping: 16, stiffness: 150 },
  });

  const barSpring = spring({
    frame: Math.max(0, frame - barStart),
    fps,
    config: { damping: 16, stiffness: 110 },
  });

  const operatorMatch = value.match(/^(.+?)\s*([><→=])\s*(.+)$/);
  const displayValue = formatAnimatedValue(value, numberSpring);

  const valueFontSize =
    value.length > 18
      ? layout.isPortrait
        ? 58
        : 66
      : value.length > 14
        ? layout.isPortrait
          ? 68
          : 76
        : value.length > 10
          ? layout.isPortrait
            ? 88
            : 96
          : value.length > 6
            ? layout.isPortrait
              ? 122
              : 126
            : layout.isPortrait
              ? 156
              : 152;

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
        gap: layout.isPortrait ? 30 : 22,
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
            letterSpacing: "0.18em",
            color: canvasTheme.badgeText,
            textTransform: "uppercase",
            padding: "8px 20px",
            borderRadius: 999,
            backgroundColor: canvasTheme.badgeBg,
            border: `2px solid ${canvasTheme.badgeBorder}`,
          }}
        >
          {kicker}
        </div>
      )}

      {/* Giant animated metric or text comparison readout */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 14,
          transform: `scale(${interpolate(numberSpring, [0, 1], [0.86, 1])})`,
          opacity: interpolate(numberSpring, [0, 0.25, 1], [0, 1, 1]),
          maxWidth: "100%",
        }}
      >
        {operatorMatch ? (
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "center",
              gap: layout.isPortrait ? 18 : 22,
              fontFamily: FONTS.display,
              fontSize: valueFontSize,
              fontWeight: 800,
              lineHeight: 1.06,
              letterSpacing: "-0.03em",
              color: canvasTheme.inkPrimary,
            }}
          >
            <span>{operatorMatch[1]}</span>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "4px 22px 8px",
                borderRadius: 18,
                backgroundColor: canvasTheme.captionPillBg,
                color: canvasTheme.captionPillText,
                transform: `scale(${interpolate(underlineSpring, [0, 1], [0.75, 1.08])})`,
                boxShadow: "0 10px 26px rgba(0,0,0,0.22)",
              }}
            >
              {operatorMatch[2]}
            </span>
            <span>{operatorMatch[3]}</span>
          </div>
        ) : (
          <div
            style={{
              fontFamily: FONTS.display,
              fontSize: valueFontSize,
              fontWeight: 800,
              lineHeight: 0.98,
              letterSpacing: "-0.04em",
              color:
                canvasTheme.mood === "pop"
                  ? canvasTheme.inkPrimary
                  : canvasTheme.accent,
              textShadow: canvasTheme.isDark
                ? `0 10px 34px ${canvasTheme.accentGlow}`
                : "0 6px 0 rgba(17,19,24,0.10)",
            }}
          >
            {displayValue}
          </div>
        )}

        {/* Bold animated accent underline wipe */}
        <div
          style={{
            width: `${interpolate(underlineSpring, [0, 1], [0, layout.isPortrait ? 340 : 380])}px`,
            height: 8,
            borderRadius: 99,
            backgroundColor: canvasTheme.accent,
          }}
        />

        {unit && (
          <div
            style={{
              fontFamily: FONTS.mono,
              fontSize: layout.isPortrait ? 25 : 22,
              fontWeight: 700,
              letterSpacing: "0.2em",
              color: canvasTheme.inkSecondary,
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
          gap: 10,
          maxWidth: layout.isPortrait ? "94%" : "74%",
        }}
      >
        <div
          style={{
            fontFamily: FONTS.display,
            fontSize: layout.isPortrait ? 44 : 40,
            fontWeight: 700,
            lineHeight: 1.15,
            color: canvasTheme.inkPrimary,
          }}
        >
          {label}
        </div>
        {sublabel && (
          <div
            style={{
              fontFamily: FONTS.body,
              fontSize: layout.isPortrait ? 27 : 23,
              fontWeight: 500,
              lineHeight: 1.38,
              color: canvasTheme.inkSecondary,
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
            marginTop: 4,
            backgroundColor: canvasTheme.cardBg,
            border: `2.5px solid ${canvasTheme.cardBorder}`,
            borderRadius: 22,
            padding: layout.isPortrait ? "24px 30px" : "20px 32px",
            display: "flex",
            flexDirection: "column",
            gap: 18,
            textAlign: "left",
            boxShadow: canvasTheme.cardShadow,
            opacity: interpolate(barSpring, [0, 0.2, 1], [0, 1, 1]),
          }}
        >
          {[
            {
              lbl: comparison.fromLabel,
              val: comparison.fromValue,
              color: canvasTheme.neutralColor,
            },
            {
              lbl: comparison.toLabel,
              val: comparison.toValue,
              color: canvasTheme.accent,
            },
          ].map((row, idx) => {
            const pct = Math.max(
              8,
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
                      fontFamily: FONTS.body,
                      fontSize: layout.isPortrait ? 23 : 20,
                      color:
                        idx === 1
                          ? canvasTheme.inkPrimary
                          : canvasTheme.inkSecondary,
                      fontWeight: idx === 1 ? 700 : 500,
                    }}
                  >
                    {row.lbl}
                  </span>
                  <span
                    style={{
                      fontFamily: FONTS.mono,
                      fontSize: layout.isPortrait ? 25 : 22,
                      fontWeight: 700,
                      color:
                        idx === 1
                          ? canvasTheme.accent
                          : canvasTheme.inkPrimary,
                    }}
                  >
                    {row.val.toLocaleString("en-US")}
                    {unitSuffix}
                  </span>
                </div>
                <div
                  style={{
                    width: "100%",
                    height: layout.isPortrait ? 16 : 14,
                    borderRadius: 999,
                    backgroundColor: canvasTheme.progressTrack,
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${animatedWidth}%`,
                      height: "100%",
                      borderRadius: 999,
                      backgroundColor: row.color,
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
