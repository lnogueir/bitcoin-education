import React from "react";
import { FONTS } from "../lib/theme";

export interface UnprintableLogoProps {
  fontSize?: number;
  letterSpacing?: string;
  textColor: string;
  btcColor: string;
  btcBgColor?: string;
  fontFamily?: string;
  style?: React.CSSProperties;
}

/**
 * Custom geometric inline Bitcoin (₿) path tuned to ExtraBold cap-height
 * so `UNPRINTA₿LE` reads seamlessly as one unified wordmark across macOS & Linux.
 */
const INLINE_BTC_GLYPH_PATH = [
  // Outer silhouette with twin vertical bars & subtle left serifs
  "M 5.5 11.0 L 13.5 11.0 L 13.5 3.6 L 18.0 3.6 L 18.0 11.0",
  "L 22.0 11.0 L 22.0 3.6 L 26.5 3.6 L 26.5 11.0",
  "C 34.4 11.2 38.0 15.2 38.0 20.6",
  "C 38.0 25.0 35.4 28.0 31.4 29.5",
  "C 36.8 31.0 39.8 35.0 39.8 40.8",
  "C 39.8 47.8 35.0 52.8 26.5 53.0",
  "L 26.5 60.4 L 22.0 60.4 L 22.0 53.0",
  "L 18.0 53.0 L 18.0 60.4 L 13.5 60.4 L 13.5 53.0",
  "L 5.5 53.0 L 5.5 47.6 L 9.0 47.6 L 9.0 16.4 L 5.5 16.4 Z",
  // Upper bowl counter cutout
  "M 15.5 16.6 L 24.4 16.6 C 28.8 16.6 30.8 18.4 30.8 21.8 C 30.8 25.1 28.8 27.0 24.4 27.0 L 15.5 27.0 Z",
  // Lower bowl counter cutout
  "M 15.5 33.4 L 25.8 33.4 C 30.6 33.4 32.8 35.6 32.8 39.8 C 32.8 44.0 30.6 46.8 25.8 46.8 L 15.5 46.8 Z",
].join(" ");

export const UnprintableLogo: React.FC<UnprintableLogoProps> = ({
  fontSize = 24,
  letterSpacing = "0.06em",
  textColor,
  btcColor,
  btcBgColor,
  fontFamily = FONTS.display,
  style,
}) => {
  const glyphHeight = Math.round(fontSize * 1.12);
  const glyphWidth = Math.round(glyphHeight * (44 / 64));

  const svgGlyph = (
    <svg
      width={glyphWidth}
      height={glyphHeight}
      viewBox="0 0 44 64"
      fill="none"
      aria-hidden="true"
      style={{
        display: "block",
        flexShrink: 0,
      }}
    >
      <g transform="rotate(7 22 32)">
        <path d={INLINE_BTC_GLYPH_PATH} fill={btcColor} fillRule="evenodd" />
      </g>
    </svg>
  );

  return (
    <span
      aria-label="UNPRINTABLE"
      style={{
        display: "inline-flex",
        alignItems: "center",
        fontFamily,
        fontSize,
        fontWeight: 800,
        lineHeight: 1,
        letterSpacing,
        color: textColor,
        textTransform: "uppercase",
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      <span>UNPRINTA</span>
      {btcBgColor ? (
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: btcBgColor,
            borderRadius: Math.max(6, Math.round(fontSize * 0.24)),
            padding: `${Math.max(1, Math.round(fontSize * 0.06))}px ${Math.max(3, Math.round(fontSize * 0.14))}px`,
            marginLeft: Math.max(1, Math.round(fontSize * 0.03)),
            marginRight: Math.max(2, Math.round(fontSize * 0.08)),
          }}
        >
          {svgGlyph}
        </span>
      ) : (
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            marginLeft: Math.round(fontSize * 0.01),
            marginRight: Math.max(1, Math.round(fontSize * 0.04)),
          }}
        >
          {svgGlyph}
        </span>
      )}
      <span>LE</span>
    </span>
  );
};
