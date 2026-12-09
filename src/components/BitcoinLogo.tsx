import React from "react";

export type BitcoinLogoVariant = "coin" | "ink" | "light";

export interface BitcoinLogoProps {
  size?: number;
  variant?: BitcoinLogoVariant;
  glow?: boolean;
  style?: React.CSSProperties;
}

/**
 * Self-contained geometric SVG for the iconic 14°-tilted Bitcoin (₿) coin mark.
 * Uses pure vector paths (no OS Unicode glyph dependency) so it renders razor-sharp
 * on macOS and headless Linux CI from 18px badges up to 160px hero emblems.
 */
export const BitcoinLogo: React.FC<BitcoinLogoProps> = ({
  size = 32,
  variant = "coin",
  glow = false,
  style,
}) => {
  const circleFill =
    variant === "coin"
      ? "#F7931A"
      : variant === "ink"
        ? "#111318"
        : "#FAF6EE";

  const glyphFill =
    variant === "coin"
      ? "#FFFFFF"
      : variant === "ink"
        ? "#FAF6EE"
        : "#F7931A";

  const ringStroke =
    variant === "coin"
      ? "rgba(255, 255, 255, 0.22)"
      : variant === "ink"
        ? "rgba(250, 246, 238, 0.16)"
        : "rgba(17, 19, 24, 0.14)";

  const filterStyle = glow
    ? variant === "coin"
      ? "drop-shadow(0 0 18px rgba(247, 147, 26, 0.55)) drop-shadow(0 8px 20px rgba(0, 0, 0, 0.24))"
      : "drop-shadow(0 8px 18px rgba(0, 0, 0, 0.24))"
    : undefined;

  // Classic double-barred Bitcoin B silhouette + upper/lower counters (evenodd)
  const glyphPath = [
    // Outer silhouette with top & bottom twin bars and subtle left serifs
    "M 19.2 17.0 L 26.0 17.0 L 26.0 11.2 L 29.5 11.2 L 29.5 17.0",
    "L 32.5 17.0 L 32.5 11.2 L 36.0 11.2 L 36.0 17.0",
    "C 42.2 17.1 45.0 20.4 45.0 24.3",
    "C 45.0 27.6 43.0 29.8 39.8 30.8",
    "C 44.0 31.8 46.4 34.8 46.4 39.0",
    "C 46.4 44.1 42.6 46.9 36.0 47.0",
    "L 36.0 52.8 L 32.5 52.8 L 32.5 47.0",
    "L 29.5 47.0 L 29.5 52.8 L 26.0 52.8 L 26.0 47.0",
    "L 19.2 47.0 L 19.2 43.4 L 22.4 43.4 L 22.4 20.6 L 19.2 20.6 Z",
    // Upper bowl counter cutout
    "M 27.6 21.2 L 34.5 21.2 C 37.9 21.2 39.5 22.7 39.5 25.0 C 39.5 27.4 37.9 28.8 34.5 28.8 L 27.6 28.8 Z",
    // Lower bowl counter cutout
    "M 27.6 33.4 L 35.6 33.4 C 39.4 33.4 41.1 35.1 41.1 38.0 C 41.1 40.9 39.4 42.6 35.6 42.6 L 27.6 42.6 Z",
  ].join(" ");

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-label="Bitcoin"
      style={{
        display: "inline-block",
        flexShrink: 0,
        filter: filterStyle,
        ...style,
      }}
    >
      <circle
        cx="32"
        cy="32"
        r="30.5"
        fill={circleFill}
        stroke={ringStroke}
        strokeWidth="1.5"
      />
      <g transform="rotate(14 32 32)">
        <path d={glyphPath} fill={glyphFill} fillRule="evenodd" />
      </g>
    </svg>
  );
};
