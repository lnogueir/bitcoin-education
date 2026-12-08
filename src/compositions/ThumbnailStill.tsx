import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import type { ShortScript } from "../schema/episode";
import { EditorialBackdrop } from "../components/EditorialBackdrop";
import {
  BRIDGE_LABELS,
  COLORS,
  FONTS,
  getAccentPalette,
  getLayoutMetrics,
} from "../lib/theme";

export interface ThumbnailStillProps {
  short: ShortScript;
}

export const ThumbnailStill: React.FC<ThumbnailStillProps> = ({ short }) => {
  const { width, height } = useVideoConfig();
  const layout = getLayoutMetrics(width, height);
  const firstSceneAccent = short.scenes[0]?.accent ?? "gold";
  const palette = getAccentPalette(firstSceneAccent);

  return (
    <AbsoluteFill>
      <EditorialBackdrop accent={firstSceneAccent} />

      <div
        style={{
          position: "absolute",
          inset: 0,
          padding: layout.isPortrait ? "130px 84px" : "96px 130px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        {/* Top series bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <span
              style={{
                width: 14,
                height: 14,
                transform: "rotate(45deg)",
                backgroundColor: COLORS.gold,
                boxShadow: `0 0 18px ${COLORS.gold}`,
              }}
            />
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: layout.isPortrait ? 24 : 22,
                fontWeight: 700,
                letterSpacing: "0.2em",
                color: COLORS.ivory,
                textTransform: "uppercase",
              }}
            >
              {short.series}
            </span>
          </div>

          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: layout.isPortrait ? 18 : 17,
              fontWeight: 700,
              letterSpacing: "0.14em",
              color: palette.bright,
              backgroundColor: palette.soft,
              border: `1px solid ${palette.border}`,
              borderRadius: 999,
              padding: "8px 18px",
            }}
          >
            {BRIDGE_LABELS[short.bridge]}
          </span>
        </div>

        {/* Centerpiece editorial cover headline */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: layout.isPortrait ? 38 : 28,
            maxWidth: layout.isPortrait ? "100%" : "82%",
          }}
        >
          <div
            style={{
              width: 160,
              height: 5,
              borderRadius: 99,
              background: `linear-gradient(90deg, ${palette.main}, ${palette.bright})`,
            }}
          />

          <h1
            style={{
              margin: 0,
              fontFamily: FONTS.serif,
              fontSize: layout.isPortrait ? 96 : 86,
              fontWeight: 700,
              lineHeight: 1.06,
              letterSpacing: "-0.025em",
              color: COLORS.ivory,
              textShadow: "0 12px 42px rgba(0,0,0,0.65)",
            }}
          >
            {short.title}
          </h1>

          <p
            style={{
              margin: 0,
              fontFamily: FONTS.sans,
              fontSize: layout.isPortrait ? 38 : 32,
              lineHeight: 1.38,
              color: COLORS.ivorySoft,
              borderLeft: `4px solid ${palette.main}`,
              paddingLeft: 28,
            }}
          >
            {short.hook}
          </p>
        </div>

        {/* Footer badge */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: `1px solid ${COLORS.surfaceBorder}`,
            paddingTop: 28,
          }}
        >
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: layout.isPortrait ? 22 : 20,
              letterSpacing: "0.16em",
              color: COLORS.goldLight,
              textTransform: "uppercase",
            }}
          >
            {short.episode.toUpperCase()}
          </span>
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: layout.isPortrait ? 22 : 20,
              color: COLORS.ivoryMuted,
            }}
          >
            ₿ FIRST PRINCIPLES
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
