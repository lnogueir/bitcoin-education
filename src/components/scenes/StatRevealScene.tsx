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

/**
 * Parses compact monetary/numeric tokens (e.g. "$1.05T", "$965B", "40%") to a comparable
 * magnitude so hero comparisons like "$1.05T > $965B" auto-render proportional bars!
 */
function parseMagnitude(token: string): number | null {
  const m = token
    .trim()
    .match(
      /(-?[0-9][0-9,]*(?:\.[0-9]+)?)\s*(trillion|billion|million|thousand|[KMBT%](?![a-zA-Z]))?/i
    );
  if (!m?.[1]) return null;
  const base = Number(m[1].replace(/,/g, ""));
  if (!Number.isFinite(base)) return null;
  const unit = (m[2] ?? "").toUpperCase();
  const mult =
    unit === "T" || unit === "TRILLION"
      ? 1e12
      : unit === "B" || unit === "BILLION"
        ? 1e9
        : unit === "M" || unit === "MILLION"
          ? 1e6
          : unit === "K" || unit === "THOUSAND"
            ? 1e3
            : 1;
  return Math.abs(base * mult);
}

interface DerivedBar {
  label: string;
  displayValue: string;
  pct: number;
  highlight: boolean;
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

  // Pace across 6% -> 72% of durationFrames
  const kickerStart = Math.round(durationFrames * 0.05);
  const valueStart = Math.round(durationFrames * 0.11);
  const brushStart = Math.round(durationFrames * 0.26);
  const labelStart = Math.round(durationFrames * 0.34);
  const barStart = Math.round(durationFrames * 0.48);

  const kickerSpring = spring({
    frame: Math.max(0, frame - kickerStart),
    fps,
    config: { damping: 16, stiffness: 180 },
  });

  const numberSpring = spring({
    frame: Math.max(0, frame - valueStart),
    fps,
    config: { damping: 14, stiffness: 140, mass: 0.85 },
  });

  const brushDraw = interpolate(frame, [brushStart, brushStart + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const labelSpring = spring({
    frame: Math.max(0, frame - labelStart),
    fps,
    config: { damping: 16, stiffness: 160 },
  });

  const barSpring = spring({
    frame: Math.max(0, frame - barStart),
    fps,
    config: { damping: 15, stiffness: 115 },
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

  // Build comparison bars from explicit `comparison` OR auto-derived from hero `A > B` / `A < B` value!
  let bars: DerivedBar[] = [];
  if (comparison) {
    const maxVal = Math.max(
      Math.abs(comparison.fromValue),
      Math.abs(comparison.toValue),
      1
    );
    const unitSuffix = comparison.unit ? comparison.unit : "";
    bars = [
      {
        label: comparison.fromLabel,
        displayValue: `${comparison.fromValue.toLocaleString("en-US")}${unitSuffix}`,
        pct: Math.max(8, (Math.abs(comparison.fromValue) / maxVal) * 100),
        highlight: false,
      },
      {
        label: comparison.toLabel,
        displayValue: `${comparison.toValue.toLocaleString("en-US")}${unitSuffix}`,
        pct: Math.max(8, (Math.abs(comparison.toValue) / maxVal) * 100),
        highlight: true,
      },
    ];
  } else if (
    operatorMatch?.[1] &&
    operatorMatch[2] &&
    operatorMatch[3] &&
    (operatorMatch[2] === ">" || operatorMatch[2] === "<")
  ) {
    const leftTxt = operatorMatch[1].trim();
    const op = operatorMatch[2];
    const rightTxt = operatorMatch[3].trim();
    const leftMag = parseMagnitude(leftTxt);
    const rightMag = parseMagnitude(rightTxt);

    let leftPct = op === ">" ? 100 : 72;
    let rightPct = op === ">" ? 74 : 100;

    if (leftMag !== null && rightMag !== null && Math.max(leftMag, rightMag) > 0) {
      const m = Math.max(leftMag, rightMag);
      leftPct = Math.max(18, (leftMag / m) * 100);
      rightPct = Math.max(18, (rightMag / m) * 100);
    }

    bars = [
      {
        label: leftTxt,
        displayValue: op === ">" ? "LARGER" : "",
        pct: leftPct,
        highlight: op === ">",
      },
      {
        label: rightTxt,
        displayValue: op === "<" ? "LARGER" : "",
        pct: rightPct,
        highlight: op === "<",
      },
    ];
  }

  const brushLen = 380;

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
        gap: layout.isPortrait ? 28 : 20,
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
          gap: 12,
          transform: `scale(${interpolate(numberSpring, [0, 1], [0.88, 1])})`,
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
                transform: `scale(${interpolate(brushDraw, [0, 1], [0.78, 1.06])})`,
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

        {/* Hand-drawn animated SVG brush underline */}
        <svg
          width={layout.isPortrait ? 340 : 380}
          height={20}
          viewBox="0 0 360 20"
          style={{ overflow: "visible" }}
        >
          <path
            d="M 6 13 Q 120 3 230 12 T 354 8"
            fill="none"
            stroke={canvasTheme.accent}
            strokeWidth={8}
            strokeLinecap="round"
            strokeDasharray={brushLen}
            strokeDashoffset={interpolate(brushDraw, [0, 1], [brushLen, 0])}
          />
        </svg>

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

      {/* Masked Kinetic Label & Sublabel */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 10,
          maxWidth: layout.isPortrait ? "94%" : "74%",
        }}
      >
        <div style={{ overflow: "hidden", paddingBottom: 4 }}>
          <div
            style={{
              transform: `translateY(${interpolate(labelSpring, [0, 1], [105, 0])}%)`,
              fontFamily: FONTS.display,
              fontSize: layout.isPortrait ? 44 : 40,
              fontWeight: 700,
              lineHeight: 1.15,
              color: canvasTheme.inkPrimary,
            }}
          >
            {label}
          </div>
        </div>
        {sublabel && (
          <div
            style={{
              opacity: labelSpring,
              transform: `translateY(${interpolate(labelSpring, [0, 1], [14, 0])}px)`,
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

      {/* Dynamic Racing Comparison Bar Chart (explicit `comparison` OR auto-derived from `A > B`) */}
      {bars.length > 0 && (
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
          {bars.map((row, idx) => {
            const barDelaySpring = spring({
              frame: Math.max(0, frame - barStart - idx * 5),
              fps,
              config: { damping: 15, stiffness: 120 },
            });
            const animatedWidth = row.pct * barDelaySpring;

            return (
              <div
                key={`${row.label}-${idx}`}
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
                      color: row.highlight
                        ? canvasTheme.inkPrimary
                        : canvasTheme.inkSecondary,
                      fontWeight: row.highlight ? 700 : 500,
                    }}
                  >
                    {row.label}
                  </span>
                  {row.displayValue && (
                    <span
                      style={{
                        fontFamily: FONTS.mono,
                        fontSize: layout.isPortrait ? 23 : 20,
                        fontWeight: 700,
                        color: row.highlight
                          ? canvasTheme.accent
                          : canvasTheme.inkPrimary,
                      }}
                    >
                      {row.displayValue}
                    </span>
                  )}
                </div>
                <div
                  style={{
                    width: "100%",
                    height: layout.isPortrait ? 18 : 15,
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
                      backgroundColor: row.highlight
                        ? canvasTheme.accent
                        : canvasTheme.neutralColor,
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
