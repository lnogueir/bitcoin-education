import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type {
  PunchBeatIcon,
  PunchBeatScene as PunchBeatSceneType,
} from "../../schema/episode";
import { FONTS, getLayoutMetrics, type CanvasTheme } from "../../lib/theme";
import { BitcoinLogo } from "../BitcoinLogo";

interface Props {
  scene: PunchBeatSceneType;
  durationFrames: number;
  canvasTheme: CanvasTheme;
  sceneIndex: number;
}

const PunchIconSvg: React.FC<{
  icon: PunchBeatIcon;
  stroke: string;
  fill: string;
  accent: string;
  size: number;
}> = ({ icon, stroke, fill, accent, size }) => {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 64 64",
    fill: "none",
    stroke,
    strokeWidth: 4,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  switch (icon) {
    case "flame":
      return (
        <svg {...common}>
          <path
            d="M34 8C34 19 46 23 46 37C46 47 39 54 31 54C22 54 16 47 16 38C16 29 22 22 25 18C26 24 29 26 31 24C30 18 31 12 34 8Z"
            fill={accent}
          />
          <path
            d="M32 34C36 38 38 42 36 47C34 50 29 50 27 46C25 42 28 38 32 34Z"
            fill={fill}
            stroke="none"
          />
        </svg>
      );
    case "money":
      return (
        <svg {...common}>
          <rect x="8" y="16" width="48" height="32" rx="7" fill={accent} />
          <circle cx="32" cy="32" r="9" fill={fill} />
          <path d="M16 24H18M46 40H48" />
        </svg>
      );
    case "snowball":
      return (
        <svg {...common}>
          <path d="M10 50L54 50" />
          <circle cx="17" cy="41" r="6" fill={fill} />
          <circle cx="30" cy="37" r="10" fill={fill} />
          <circle cx="44" cy="31" r="15" fill={accent} />
          <path d="M39 26C42 23 46 23 49 26" />
        </svg>
      );
    case "lock":
      return (
        <svg {...common}>
          <path d="M21 28V20C21 14 26 9 32 9C38 9 43 14 43 20V28" />
          <rect x="14" y="28" width="36" height="26" rx="7" fill={accent} />
          <circle cx="32" cy="40" r="4" fill={fill} stroke="none" />
          <path d="M32 43V48" stroke={fill} />
        </svg>
      );
    case "bottle":
      return (
        <svg {...common}>
          <path
            d="M25 10H39M27 10V19L19 29V52C19 54 21 56 23 56H41C43 56 45 54 45 52V29L37 19V10"
            fill={fill}
          />
          <path d="M22 38H42V52H22V38Z" fill={accent} stroke="none" />
          <path d="M25 10H39M27 10V19L19 29V52C19 54 21 56 23 56H41C43 56 45 54 45 52V29L37 19V10" />
        </svg>
      );
    case "scale":
      return (
        <svg {...common}>
          <path d="M32 10V54M18 54H46M12 22L52 16" />
          <path d="M12 22L6 38H18L12 22Z" fill={fill} />
          <path d="M52 16L46 32H58L52 16Z" fill={accent} />
        </svg>
      );
    case "bolt":
      return (
        <svg {...common}>
          <path d="M36 8L14 35H31L27 56L50 28H33L36 8Z" fill={accent} />
        </svg>
      );
    case "shield":
      return (
        <svg {...common}>
          <path
            d="M32 8L52 16V31C52 44 43 52 32 56C21 52 12 44 12 31V16L32 8Z"
            fill={accent}
          />
          <path d="M23 32L29 38L42 25" stroke={fill} strokeWidth={5} />
        </svg>
      );
    case "clock":
      return (
        <svg {...common}>
          <circle cx="32" cy="32" r="22" fill={fill} />
          <path d="M32 18V32L43 38" stroke={accent} strokeWidth={5} />
          <circle cx="32" cy="32" r="3" fill={stroke} stroke="none" />
        </svg>
      );
    case "globe":
      return (
        <svg {...common}>
          <circle cx="32" cy="32" r="22" fill={fill} />
          <ellipse
            cx="32"
            cy="32"
            rx="10"
            ry="22"
            fill={accent}
            fillOpacity={0.35}
          />
          <path d="M10 32H54M14 21H50M14 43H50" />
        </svg>
      );
    case "bitcoin":
      return <BitcoinLogo size={size} variant="coin" glow />;
  }
};

function splitHighlight(
  headline: string,
  highlightWord?: string
): Array<{ text: string; highlight: boolean }> {
  if (!highlightWord) {
    return [{ text: headline, highlight: false }];
  }
  const escaped = highlightWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const startsWord = /^\w/.test(highlightWord);
  const endsWord = /\w$/.test(highlightWord);

  if (startsWord || endsWord) {
    const boundaryPattern = `${startsWord ? "\\b" : ""}${escaped}${endsWord ? "\\b" : ""}`;
    const boundaryParts = headline
      .split(new RegExp(`(${boundaryPattern})`, "i"))
      .filter((p) => p.length > 0);
    if (boundaryParts.length > 1) {
      return boundaryParts.map((part) => ({
        text: part,
        highlight: part.toLowerCase() === highlightWord.toLowerCase(),
      }));
    }
  }

  const fallbackParts = headline
    .split(new RegExp(`(${escaped})`, "i"))
    .filter((p) => p.length > 0);
  if (fallbackParts.length <= 1) {
    return [{ text: headline, highlight: false }];
  }
  return fallbackParts.map((part) => ({
    text: part,
    highlight: part.toLowerCase() === highlightWord.toLowerCase(),
  }));
}

export const PunchBeatScene: React.FC<Props> = ({
  scene,
  durationFrames,
  canvasTheme,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const layout = getLayoutMetrics(width, height);
  const { icon, kicker, headline, highlightWord, subtext } = scene.visual;

  const iconStart = Math.round(durationFrames * 0.05);
  const headlineStart = Math.round(durationFrames * 0.12);
  const markerStart = Math.round(durationFrames * 0.26);
  const arcStart = Math.round(durationFrames * 0.34);
  const subtextStart = Math.round(durationFrames * 0.44);

  const iconSpring = spring({
    frame: Math.max(0, frame - iconStart),
    fps,
    config: { damping: 13, stiffness: 195, mass: 0.7 },
  });
  const floatY = Math.sin(frame * 0.1) * 6;
  const iconPulse = interpolate(Math.sin(frame * 0.12), [-1, 1], [0.97, 1.04]);

  const markerSpring = spring({
    frame: Math.max(0, frame - markerStart),
    fps,
    config: { damping: 13, stiffness: 220, mass: 0.6 },
  });

  const arcDraw = interpolate(frame, [arcStart, arcStart + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const subtextSpring = spring({
    frame: Math.max(0, frame - subtextStart),
    fps,
    config: { damping: 16, stiffness: 150 },
  });

  const headlineSize =
    headline.length > 56
      ? layout.isPortrait
        ? 68
        : 66
      : headline.length > 34
        ? layout.isPortrait
          ? 78
          : 74
        : layout.isPortrait
          ? 92
          : 86;

  const segments = splitHighlight(headline, highlightWord);
  const iconCutoutFill = canvasTheme.isDark
    ? canvasTheme.bgFrom
    : canvasTheme.cardBg;
  const arcLen = 320;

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
        textAlign: "center",
        gap: layout.isPortrait ? 30 : 22,
      }}
    >
      {/* Editorial Vector Emblem (or prominent Bitcoin medallion for icon === "bitcoin") */}
      {icon === "bitcoin" ? (
        <div
          style={{
            position: "relative",
            opacity: iconSpring,
            transform: `translateY(${floatY}px) scale(${iconSpring * iconPulse})`,
            width: layout.isPortrait ? 168 : 144,
            height: layout.isPortrait ? 168 : 144,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={
              canvasTheme.mood === "pop"
                ? {
                    position: "absolute",
                    inset: 4,
                    borderRadius: 999,
                    backgroundColor: "#111318",
                    border: "4px solid #FAF6EE",
                    boxShadow: "0 14px 36px rgba(17, 19, 24, 0.35)",
                  }
                : {
                    position: "absolute",
                    inset: 0,
                    borderRadius: 999,
                    backgroundColor: "rgba(247, 147, 26, 0.16)",
                    border: "3px solid rgba(247, 147, 26, 0.45)",
                    transform: `scale(${interpolate(Math.sin(frame * 0.1), [-1, 1], [0.96, 1.08])})`,
                  }
            }
          />
          <BitcoinLogo
            size={layout.isPortrait ? 132 : 112}
            variant="coin"
            glow={canvasTheme.mood !== "pop"}
          />
        </div>
      ) : (
        icon && (
          <div
            style={{
              opacity: iconSpring,
              transform: `translateY(${floatY}px) scale(${iconSpring * iconPulse})`,
              width: layout.isPortrait ? 132 : 112,
              height: layout.isPortrait ? 132 : 112,
              borderRadius: 30,
              backgroundColor: canvasTheme.cardBg,
              border: `3px solid ${canvasTheme.cardBorder}`,
              boxShadow: canvasTheme.cardShadow,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <PunchIconSvg
              icon={icon}
              stroke={canvasTheme.inkPrimary}
              fill={iconCutoutFill}
              accent={canvasTheme.accent}
              size={layout.isPortrait ? 80 : 68}
            />
          </div>
        )
      )}

      {/* Kicker Stamp */}
      {kicker && (
        <div
          style={{
            opacity: iconSpring,
            transform: `translateY(${interpolate(iconSpring, [0, 1], [16, 0])}px)`,
            fontFamily: FONTS.mono,
            fontSize: layout.kickerSize,
            fontWeight: 700,
            letterSpacing: "0.18em",
            textTransform: "uppercase",
            color: canvasTheme.badgeText,
            backgroundColor: canvasTheme.badgeBg,
            border: `2px solid ${canvasTheme.badgeBorder}`,
            borderRadius: 999,
            padding: layout.isPortrait ? "8px 22px" : "6px 18px",
          }}
        >
          {kicker}
        </div>
      )}

      {/* Masked Kinetic Typography Headline with Kinetic Marker */}
      <h1
        style={{
          margin: 0,
          fontFamily: FONTS.display,
          fontSize: headlineSize,
          fontWeight: 800,
          lineHeight: 1.08,
          letterSpacing: "-0.03em",
          color: canvasTheme.inkPrimary,
          maxWidth: layout.isPortrait ? "98%" : "86%",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "baseline",
          columnGap: headlineSize * 0.2,
          rowGap: headlineSize * 0.08,
        }}
      >
        {segments.flatMap((seg, segIdx) => {
          if (seg.highlight) {
            const hlSpring = spring({
              frame: Math.max(0, frame - headlineStart - Math.min(segIdx, 4) * 5),
              fps,
              config: { damping: 14, stiffness: 195 },
            });
            return [
              <span
                key={`hl-${segIdx}`}
                style={{
                  display: "inline-block",
                  overflow: "hidden",
                  padding: "6px 6px 10px",
                }}
              >
                <span
                  style={{
                    display: "inline-block",
                    padding: "4px 18px 8px",
                    borderRadius: 16,
                    backgroundColor: canvasTheme.captionPillBg,
                    color: canvasTheme.captionPillText,
                    transform: `translateY(${interpolate(hlSpring, [0, 1], [108, 0])}%) rotate(${interpolate(markerSpring, [0, 1], [-4, -1.5])}deg) scale(${interpolate(markerSpring, [0, 1], [0.88, 1.04])})`,
                    boxShadow: "0 10px 26px rgba(0, 0, 0, 0.2)",
                  }}
                >
                  {seg.text}
                </span>
              </span>,
            ];
          }

          return seg.text
            .split(/\s+/)
            .filter(Boolean)
            .map((word, wIdx) => {
              const delay = headlineStart + Math.min(segIdx * 2 + wIdx, 7) * 4;
              const wordSpring = spring({
                frame: Math.max(0, frame - delay),
                fps,
                config: { damping: 16, stiffness: 195, mass: 0.7 },
              });
              return (
                <span
                  key={`w-${segIdx}-${wIdx}`}
                  style={{
                    display: "inline-block",
                    overflow: "hidden",
                    paddingBottom: 6,
                  }}
                >
                  <span
                    style={{
                      display: "inline-block",
                      transform: `translateY(${interpolate(wordSpring, [0, 1], [108, 0])}%)`,
                    }}
                  >
                    {word}
                  </span>
                </span>
              );
            });
        })}
      </h1>

      {/* Hand-drawn Vox-style SVG accent brush arc */}
      <svg
        width={layout.isPortrait ? 280 : 250}
        height={18}
        viewBox="0 0 280 18"
        style={{ overflow: "visible", marginTop: -12 }}
      >
        <path
          d="M 8 12 Q 140 2 272 11"
          fill="none"
          stroke={canvasTheme.accent}
          strokeWidth={7}
          strokeLinecap="round"
          strokeDasharray={arcLen}
          strokeDashoffset={interpolate(arcDraw, [0, 1], [arcLen, 0])}
        />
      </svg>

      {/* Crisp Editorial Subtext */}
      {subtext && (
        <p
          style={{
            margin: 0,
            opacity: subtextSpring,
            transform: `translateY(${interpolate(subtextSpring, [0, 1], [18, 0])}px)`,
            fontFamily: FONTS.body,
            fontSize: layout.isPortrait ? 34 : 28,
            fontWeight: 600,
            lineHeight: 1.38,
            color: canvasTheme.inkSecondary,
            maxWidth: layout.isPortrait ? "90%" : "70%",
            backgroundColor: canvasTheme.cardBg,
            border: `2px solid ${canvasTheme.cardBorder}`,
            borderRadius: 20,
            padding: layout.isPortrait ? "18px 28px" : "14px 26px",
            boxShadow: canvasTheme.cardShadow,
          }}
        >
          {subtext}
        </p>
      )}
    </div>
  );
};
