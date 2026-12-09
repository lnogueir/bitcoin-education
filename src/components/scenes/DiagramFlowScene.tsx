import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { DiagramFlowScene as DiagramFlowSceneType } from "../../schema/episode";
import {
  COLORS,
  FONTS,
  getLayoutMetrics,
  type CanvasTheme,
} from "../../lib/theme";

interface Props {
  scene: DiagramFlowSceneType;
  durationFrames: number;
  canvasTheme: CanvasTheme;
  sceneIndex: number;
}

const BITCOIN_GLYPH_PATH =
  "M 19.2 17.0 L 26.0 17.0 L 26.0 11.2 L 29.5 11.2 L 29.5 17.0 L 32.5 17.0 L 32.5 11.2 L 36.0 11.2 L 36.0 17.0 C 42.2 17.1 45.0 20.4 45.0 24.3 C 45.0 27.6 43.0 29.8 39.8 30.8 C 44.0 31.8 46.4 34.8 46.4 39.0 C 46.4 44.1 42.6 46.9 36.0 47.0 L 36.0 52.8 L 32.5 52.8 L 32.5 47.0 L 29.5 47.0 L 29.5 52.8 L 26.0 52.8 L 26.0 47.0 L 19.2 47.0 L 19.2 43.4 L 22.4 43.4 L 22.4 20.6 L 19.2 20.6 Z M 27.6 21.2 L 34.5 21.2 C 37.9 21.2 39.5 22.7 39.5 25.0 C 39.5 27.4 37.9 28.8 34.5 28.8 L 27.6 28.8 Z M 27.6 33.4 L 35.6 33.4 C 39.4 33.4 41.1 35.1 41.1 38.0 C 41.1 40.9 39.4 42.6 35.6 42.6 L 27.6 42.6 Z";

function fitLabel(text: string, maxChars: number): string {
  const trimmed = text.trim();
  if (trimmed.length <= maxChars) return trimmed;
  return `${trimmed.slice(0, maxChars - 1).trimEnd()}…`;
}

/**
 * Crisp illustrated vector water bottle helper (used in ScarcityBottles).
 */
const IllustratedBottle: React.FC<{
  x: number;
  y: number;
  scale?: number;
  rotate?: number;
  bodyFill: string;
  liquidFill: string;
  capFill: string;
  stroke: string;
  opacity?: number;
}> = ({
  x,
  y,
  scale = 1,
  rotate = 0,
  bodyFill,
  liquidFill,
  capFill,
  stroke,
  opacity = 1,
}) => (
  <g
    transform={`translate(${x}, ${y}) rotate(${rotate}) scale(${scale})`}
    opacity={opacity}
  >
    {/* Cap */}
    <rect
      x={-9}
      y={-42}
      width={18}
      height={9}
      rx={3}
      fill={capFill}
      stroke={stroke}
      strokeWidth={2}
    />
    {/* Neck & Bottle Silhouette */}
    <path
      d="M -7 -33 L 7 -33 L 7 -24 L 18 -13 L 18 36 C 18 40 15 43 11 43 L -11 43 C -15 43 -18 40 -18 36 L -18 -13 L -7 -24 Z"
      fill={bodyFill}
      stroke={stroke}
      strokeWidth={2.4}
      strokeLinejoin="round"
    />
    {/* Liquid level */}
    <path
      d="M -15 2 L 15 2 L 15 35 C 15 38 13 40 10 40 L -10 40 C -13 40 -15 38 -15 35 Z"
      fill={liquidFill}
    />
    {/* Specular highlight streak */}
    <path
      d="M -11 -9 L -11 26"
      stroke="#FFFFFF"
      strokeOpacity={0.62}
      strokeWidth={3}
      strokeLinecap="round"
    />
  </g>
);

const SparkleStar: React.FC<{
  cx: number;
  cy: number;
  size: number;
  fill: string;
  opacity: number;
}> = ({ cx, cy, size, fill, opacity }) => (
  <path
    d={`M ${cx} ${cy - size} Q ${cx} ${cy} ${cx + size} ${cy} Q ${cx} ${cy} ${cx} ${cy + size} Q ${cx} ${cy} ${cx - size} ${cy} Q ${cx} ${cy} ${cx} ${cy - size} Z`}
    fill={fill}
    opacity={opacity}
  />
);

const CentralizedVsP2P: React.FC<{
  frame: number;
  fps: number;
  durationFrames: number;
  isPortrait: boolean;
  theme: CanvasTheme;
  nodes?: string[];
}> = ({ frame, fps, durationFrames, isPortrait, theme, nodes }) => {
  const leftStart = Math.round(durationFrames * 0.06);
  const rightStart = Math.round(durationFrames * 0.34);

  const leftAppear = spring({
    frame: Math.max(0, frame - leftStart),
    fps,
    config: { damping: 16, stiffness: 150 },
  });
  const rightAppear = spring({
    frame: Math.max(0, frame - rightStart),
    fps,
    config: { damping: 16, stiffness: 150 },
  });

  const pulse = interpolate(Math.sin(frame * 0.14), [-1, 1], [0.6, 1.0]);
  const packetT = (frame % 36) / 36;
  // Blocked packets travel halfway toward the choke point then bounce back!
  const bouncePhase = (frame % 44) / 44;
  const bounceT =
    bouncePhase < 0.55
      ? interpolate(bouncePhase, [0, 0.55], [0.92, 0.38])
      : interpolate(bouncePhase, [0.55, 1], [0.38, 0.92]);

  const leftTitle = fitLabel(
    nodes?.[0] ?? "Central Bottleneck",
    isPortrait ? 28 : 24
  ).toUpperCase();
  const rightTitle = fitLabel(
    nodes?.[1] ?? "Open Peer Mesh",
    isPortrait ? 28 : 24
  ).toUpperCase();
  const leftSub = nodes?.[2] ? fitLabel(nodes[2], 32) : "Single point can freeze or block";
  const rightSub = nodes?.[3] ? fitLabel(nodes[3], 32) : "Direct verification, no gatekeeper";

  const titleFontSize =
    Math.max(leftTitle.length, rightTitle.length) > 20 ? 18 : 22;

  const vbW = isPortrait ? 860 : 1200;
  const vbH = isPortrait ? 760 : 470;

  const hubCx = isPortrait ? 430 : 300;
  const hubCy = isPortrait ? 196 : 246;
  const p2pCx = isPortrait ? 430 : 900;
  const p2pCy = isPortrait ? 566 : 246;
  const radius = isPortrait ? 116 : 128;

  const hubSpokes = Array.from({ length: 6 }, (_, i) => {
    const angle = (i * Math.PI * 2) / 6 - Math.PI / 2;
    return {
      x: hubCx + Math.cos(angle) * radius,
      y: hubCy + Math.sin(angle) * radius,
    };
  });

  const p2pNodes = Array.from({ length: 6 }, (_, i) => {
    const angle = (i * Math.PI * 2) / 6 - Math.PI / 6;
    return {
      x: p2pCx + Math.cos(angle) * radius,
      y: p2pCy + Math.sin(angle) * radius,
    };
  });

  const meshEdges: Array<[number, number]> = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 5],
    [5, 0],
    [0, 3],
    [1, 4],
    [2, 5],
    [0, 2],
    [3, 5],
  ];

  const spokeDashOffset = interpolate(leftAppear, [0, 1], [radius, 0]);
  const meshDashOffset = interpolate(rightAppear, [0, 1], [radius * 2, 0]);

  return (
    <svg
      viewBox={`0 0 ${vbW} ${vbH}`}
      style={{ width: "100%", height: "100%", overflow: "hidden" }}
    >
      {/* Left/Top Panel: Centralized Bottleneck with Lock Shield & Bouncing Blocked Packets */}
      <g opacity={leftAppear}>
        <text
          x={hubCx}
          y={hubCy - radius - 34}
          textAnchor="middle"
          fill={theme.negativeColor}
          fontFamily={FONTS.mono}
          fontSize={titleFontSize}
          fontWeight={700}
          letterSpacing="0.1em"
        >
          {leftTitle}
        </text>

        {hubSpokes.map((pt, i) => {
          const bx = hubCx + (pt.x - hubCx) * bounceT;
          const by = hubCy + (pt.y - hubCy) * bounceT;
          return (
            <g key={`spoke-${i}`}>
              <line
                x1={hubCx}
                y1={hubCy}
                x2={pt.x}
                y2={pt.y}
                stroke={theme.negativeColor}
                strokeOpacity={0.55}
                strokeWidth={3}
                strokeDasharray="8 6"
                strokeDashoffset={spokeDashOffset}
              />
              {i % 2 === 0 && (
                <circle
                  cx={bx}
                  cy={by}
                  r={5.5}
                  fill={theme.negativeColor}
                  opacity={bouncePhase > 0.45 && bouncePhase < 0.65 ? 1 : 0.72}
                />
              )}
            </g>
          );
        })}

        {/* Pulsing choke-point crimson halo + lock shield */}
        <circle
          cx={hubCx}
          cy={hubCy}
          r={46 + pulse * 12}
          fill={theme.negativeColor}
          fillOpacity={0.18 * pulse}
        />
        <path
          d={`M ${hubCx} ${hubCy - 34} L ${hubCx + 28} ${hubCy - 22} L ${hubCx + 28} ${hubCy + 2} C ${hubCx + 28} ${hubCy + 20} ${hubCx + 15} ${hubCy + 31} ${hubCx} ${hubCy + 36} C ${hubCx - 15} ${hubCy + 31} ${hubCx - 28} ${hubCy + 20} ${hubCx - 28} ${hubCy + 2} L ${hubCx - 28} ${hubCy - 22} Z`}
          fill={theme.negativeColor}
          stroke={theme.inkPrimary}
          strokeWidth={2.5}
        />
        {/* Crisp padlock inside shield */}
        <path
          d={`M ${hubCx - 8} ${hubCy - 2} V ${hubCy - 9} C ${hubCx - 8} ${hubCy - 14} ${hubCx + 8} ${hubCy - 14} ${hubCx + 8} ${hubCy - 9} V ${hubCy - 2}`}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth={3}
          strokeLinecap="round"
        />
        <rect
          x={hubCx - 11}
          y={hubCy - 2}
          width={22}
          height={17}
          rx={4}
          fill="#FFFFFF"
        />
        <circle cx={hubCx} cy={hubCy + 6} r={2.5} fill={theme.negativeColor} />

        {hubSpokes.map((pt, i) => (
          <circle
            key={`hub-node-${i}`}
            cx={pt.x}
            cy={pt.y}
            r={13}
            fill={theme.cardBg}
            stroke={theme.inkSecondary}
            strokeWidth={3}
          />
        ))}

        <text
          x={hubCx}
          y={hubCy + radius + 34}
          textAnchor="middle"
          fill={theme.inkSecondary}
          fontFamily={FONTS.body}
          fontSize={19}
          fontWeight={600}
        >
          {leftSub}
        </text>
      </g>

      {/* Divider */}
      {isPortrait ? (
        <line
          x1={90}
          y1={382}
          x2={770}
          y2={382}
          stroke={theme.progressTrack}
          strokeWidth={2}
          strokeDasharray="6 8"
        />
      ) : (
        <line
          x1={600}
          y1={56}
          x2={600}
          y2={422}
          stroke={theme.progressTrack}
          strokeWidth={2}
          strokeDasharray="6 8"
        />
      )}

      {/* Right/Bottom Panel: Open P2P Mesh with Continuous Glowing Packets + Central Bitcoin Coin */}
      <g opacity={rightAppear}>
        <text
          x={p2pCx}
          y={p2pCy - radius - 34}
          textAnchor="middle"
          fill={theme.accent}
          fontFamily={FONTS.mono}
          fontSize={titleFontSize}
          fontWeight={700}
          letterSpacing="0.1em"
        >
          {rightTitle}
        </text>

        {meshEdges.map(([a, b], idx) => {
          const pa = p2pNodes[a];
          const pb = p2pNodes[b];
          if (!pa || !pb) return null;
          const localT = (packetT + idx * 0.17) % 1;
          const px = pa.x + (pb.x - pa.x) * localT;
          const py = pa.y + (pb.y - pa.y) * localT;

          return (
            <g key={`edge-${idx}`}>
              <line
                x1={pa.x}
                y1={pa.y}
                x2={pb.x}
                y2={pb.y}
                stroke={theme.accent}
                strokeOpacity={0.5}
                strokeWidth={2.5}
                strokeDasharray={radius * 2}
                strokeDashoffset={meshDashOffset}
              />
              {idx < 8 && rightAppear > 0.65 && (
                <g>
                  <circle
                    cx={px}
                    cy={py}
                    r={9}
                    fill={COLORS.goldLight}
                    fillOpacity={0.28}
                  />
                  <circle cx={px} cy={py} r={5} fill={COLORS.goldLight} />
                </g>
              )}
            </g>
          );
        })}

        {p2pNodes.map((pt, i) => {
          const nodeSpring = spring({
            frame: Math.max(0, frame - rightStart - i * 3),
            fps,
            config: { damping: 13, stiffness: 190 },
          });
          return (
            <g key={`p2p-node-${i}`} opacity={nodeSpring}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r={21}
                fill={theme.accent}
                fillOpacity={0.18}
              />
              <circle
                cx={pt.x}
                cy={pt.y}
                r={15}
                fill={theme.cardBg}
                stroke={theme.accent}
                strokeWidth={3.5}
              />
              <circle cx={pt.x} cy={pt.y} r={5} fill={theme.accent} />
            </g>
          );
        })}

        {/* Central tilted Bitcoin Coin emblem */}
        <g
          transform={`translate(${p2pCx - 30}, ${p2pCy - 30}) scale(${0.94 * rightAppear})`}
        >
          <circle
            cx="32"
            cy="32"
            r="31"
            fill="#F7931A"
            stroke="#FFFFFF"
            strokeWidth="2.5"
          />
          <g transform="rotate(14 32 32)">
            <path d={BITCOIN_GLYPH_PATH} fill="#FFFFFF" fillRule="evenodd" />
          </g>
        </g>

        <text
          x={p2pCx}
          y={p2pCy + radius + 34}
          textAnchor="middle"
          fill={theme.inkSecondary}
          fontFamily={FONTS.body}
          fontSize={19}
          fontWeight={600}
        >
          {rightSub}
        </text>
      </g>
    </svg>
  );
};

const DebtSnowball: React.FC<{
  frame: number;
  fps: number;
  durationFrames: number;
  theme: CanvasTheme;
  nodes?: string[];
}> = ({ frame, fps, durationFrames, theme, nodes }) => {
  const startFrame = Math.round(durationFrames * 0.06);
  const rollEnd = Math.round(durationFrames * 0.78);

  const labels =
    nodes && nodes.length >= 2
      ? nodes.slice(0, 6)
      : ["Borrow", "Interest", "Borrow More", "Snowball"];

  const count = labels.length;
  const rollProgress = interpolate(frame, [startFrame, rollEnd], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Downhill slope geometry (left-top to right-bottom) while crimson debt curve surges underneath!
  const leftX = 94;
  const rightX = 838;
  const slopeStartY = 112;
  const slopeEndY = 342;
  const baseY = 408;

  const getSlopePoint = (t: number) => {
    const x = leftX + (rightX - leftX) * t;
    // Smooth downward accelerating hillside
    const y = slopeStartY + (slopeEndY - slopeStartY) * Math.pow(t, 1.25);
    return { x, y };
  };

  // Exponential crimson debt curve rising steeply from bottom-left to top-right
  const debtSamples = 24;
  const debtCurvePoints = Array.from({ length: debtSamples + 1 }, (_, i) => {
    const t = i / debtSamples;
    const x = leftX + (rightX - leftX) * t;
    const y = baseY - 26 - Math.pow(t, 2.2) * 268;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");

  const slopeCurvePoints = Array.from({ length: debtSamples + 1 }, (_, i) => {
    const t = i / debtSamples;
    const pt = getSlopePoint(t);
    return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
  }).join(" ");

  // Rolling snowball physics: grows smoothly from r=18 -> r=52 while rotating continuously!
  const ballRadius = interpolate(rollProgress, [0, 1], [18, 52]);
  const slopePt = getSlopePoint(rollProgress);
  const ballCx = slopePt.x;
  const ballCy = slopePt.y - ballRadius - 3;
  const ballRotation = rollProgress * 720;

  const approxCurveLen = 1050;
  const debtDashOffset = interpolate(rollProgress, [0, 1], [approxCurveLen, 0]);
  const labelFontSize =
    Math.max(...labels.map((l) => l.length)) > 11 ? 16 : 19;

  return (
    <svg
      viewBox="0 0 940 476"
      style={{ width: "100%", height: "100%", overflow: "hidden" }}
    >
      {/* Subtle horizontal editorial gridlines */}
      {[120, 210, 300, 390].map((gy) => (
        <line
          key={gy}
          x1={64}
          y1={gy}
          x2={884}
          y2={gy}
          stroke={theme.progressTrack}
          strokeWidth={1.5}
          strokeDasharray="5 8"
        />
      ))}

      {/* Exponential crimson debt curve surging underneath */}
      <polyline
        fill="none"
        stroke={theme.negativeColor}
        strokeWidth={6}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity={0.85}
        strokeDasharray={approxCurveLen}
        strokeDashoffset={debtDashOffset}
        points={debtCurvePoints}
      />

      {/* Downhill slope ramp */}
      <polyline
        fill="none"
        stroke={theme.inkPrimary}
        strokeWidth={5}
        strokeLinecap="round"
        points={slopeCurvePoints}
      />

      {/* Milestone markers along the slope */}
      {labels.map((raw, idx) => {
        const t = count <= 1 ? 1 : idx / (count - 1);
        const pt = getSlopePoint(t);
        const reached = rollProgress >= t - 0.04;
        const pop = spring({
          frame: reached ? Math.max(0, frame - Math.round(startFrame + t * (rollEnd - startFrame))) : 0,
          fps,
          config: { damping: 14, stiffness: 180 },
        });
        const label = fitLabel(raw, 15);
        const isLast = idx === count - 1;

        return (
          <g key={`${label}-${idx}`}>
            <line
              x1={pt.x}
              y1={pt.y}
              x2={pt.x}
              y2={baseY + 8}
              stroke={reached ? theme.negativeColor : theme.progressTrack}
              strokeWidth={2}
              strokeDasharray="4 5"
            />
            <circle
              cx={pt.x}
              cy={pt.y}
              r={reached ? 9 : 6}
              fill={isLast ? theme.negativeColor : theme.accent}
              stroke={theme.inkPrimary}
              strokeWidth={2.5}
            />
            <text
              x={pt.x}
              y={baseY + 38}
              textAnchor="middle"
              fill={isLast && reached ? theme.negativeColor : theme.inkPrimary}
              fontFamily={FONTS.mono}
              fontSize={labelFontSize}
              fontWeight={700}
              opacity={0.45 + 0.55 * pop}
            >
              {label}
            </text>
          </g>
        );
      })}

      {/* Trailing motion speed lines behind the rolling snowball */}
      {rollProgress > 0.06 && (
        <g opacity={0.68}>
          {[
            { dy: -ballRadius * 0.45, len: 52 },
            { dy: 0, len: 68 },
            { dy: ballRadius * 0.42, len: 42 },
          ].map((line, i) => (
            <line
              key={`speed-${i}`}
              x1={ballCx - ballRadius - 12}
              y1={ballCy + line.dy - 8}
              x2={ballCx - ballRadius - 12 - line.len}
              y2={ballCy + line.dy - 24}
              stroke={theme.accent}
              strokeWidth={3.5}
              strokeLinecap="round"
            />
          ))}
        </g>
      )}

      {/* Actual Rolling, Rotating, Rapidly Growing Snowball */}
      <g transform={`translate(${ballCx}, ${ballCy}) rotate(${ballRotation})`}>
        <circle
          cx={0}
          cy={0}
          r={ballRadius}
          fill={theme.isDark ? "#FAF6EE" : "#FFFFFF"}
          stroke={theme.inkPrimary}
          strokeWidth={4}
        />
        {/* Rotating internal snowball swirl/facet arcs so rolling motion is unmistakable */}
        <path
          d={`M ${-ballRadius * 0.55} ${-ballRadius * 0.15} A ${ballRadius * 0.55} ${ballRadius * 0.55} 0 0 1 ${ballRadius * 0.35} ${-ballRadius * 0.45}`}
          fill="none"
          stroke={theme.negativeColor}
          strokeWidth={3.5}
          strokeLinecap="round"
        />
        <path
          d={`M ${ballRadius * 0.48} ${ballRadius * 0.18} A ${ballRadius * 0.52} ${ballRadius * 0.52} 0 0 1 ${-ballRadius * 0.3} ${ballRadius * 0.46}`}
          fill="none"
          stroke={theme.accent}
          strokeWidth={3.5}
          strokeLinecap="round"
        />
        <circle
          cx={ballRadius * 0.22}
          cy={-ballRadius * 0.18}
          r={Math.max(3, ballRadius * 0.12)}
          fill={theme.negativeColor}
          fillOpacity={0.35}
        />
      </g>
    </svg>
  );
};

/**
 * Exact Narrative-Order Scarcity Bottles:
 * - Panel 1 (0%–45%): Rare / 100 Bottles (3 gleaming bottles + golden sparkles + "$$$ · HIGH VALUE")
 * - Midpoint (~42%): Animated bridge arrow ("FLOOD SUPPLY →")
 * - Panel 2 (46%–100%): Flood / 100 Billion Bottles (30 overlapping bottles pouring in + red slam stamp "¢ · WORTH PENNIES")
 */
const ScarcityBottles: React.FC<{
  frame: number;
  fps: number;
  durationFrames: number;
  isPortrait: boolean;
  theme: CanvasTheme;
  nodes?: string[];
}> = ({ frame, fps, durationFrames, isPortrait, theme, nodes }) => {
  const rareStart = Math.round(durationFrames * 0.04);
  const bridgeStart = Math.round(durationFrames * 0.4);
  const floodStart = Math.round(durationFrames * 0.46);
  const stampStart = Math.round(durationFrames * 0.64);

  const rareTitle = fitLabel(
    nodes?.[0] ?? "100 Rare Bottles",
    22
  ).toUpperCase();
  const floodTitle = fitLabel(
    nodes?.[1] ?? "100 Billion Bottles",
    22
  ).toUpperCase();
  const rareBadge = fitLabel(nodes?.[2] ?? "$$$ · HIGH VALUE", 20).toUpperCase();
  const floodBadge = fitLabel(nodes?.[3] ?? "¢ · WORTH PENNIES", 20).toUpperCase();

  const rareTagSpring = spring({
    frame: Math.max(0, frame - rareStart - 10),
    fps,
    config: { damping: 13, stiffness: 190 },
  });

  const bridgeDraw = interpolate(frame, [bridgeStart, bridgeStart + 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const floodPanelSpring = spring({
    frame: Math.max(0, frame - floodStart),
    fps,
    config: { damping: 14, stiffness: 180 },
  });

  const pennySlamSpring = spring({
    frame: Math.max(0, frame - stampStart),
    fps,
    config: { damping: 11, stiffness: 260, mass: 0.7 },
  });

  const sparklePulse = interpolate(Math.sin(frame * 0.18), [-1, 1], [0.45, 1.0]);

  const vbW = isPortrait ? 860 : 980;
  const vbH = isPortrait ? 780 : 500;

  // Panel centers
  const p1X = isPortrait ? 430 : 225;
  const p1Y = isPortrait ? 190 : 245;
  const p2X = isPortrait ? 430 : 735;
  const p2Y = isPortrait ? 575 : 245;

  // Deterministic 30-bottle cascade coordinates inside Panel 2
  const floodBottles = Array.from({ length: 30 }, (_, i) => {
    const col = i % 10;
    const row = Math.floor(i / 10);
    const jitterX = ((i * 37) % 13) - 6;
    const jitterY = ((i * 23) % 11) - 5;
    const rot = (((i * 29) % 24) - 12) * 1.4;
    const spreadW = isPortrait ? 480 : 340;
    const bx = p2X - spreadW / 2 + (col / 9) * spreadW + jitterX;
    const by = p2Y - 58 + row * 50 + jitterY;
    return { bx, by, rot, idx: i };
  });

  return (
    <svg
      viewBox={`0 0 ${vbW} ${vbH}`}
      style={{ width: "100%", height: "100%", overflow: "hidden" }}
    >
      {/* PANEL 1 (APPEARS FIRST 0%-45%): Rare 100 Bottles + Sparkles + $$$ HIGH VALUE */}
      <g>
        <text
          x={p1X}
          y={p1Y - 126}
          textAnchor="middle"
          fill={theme.accent}
          fontFamily={FONTS.mono}
          fontSize={21}
          fontWeight={700}
          letterSpacing="0.08em"
        >
          {rareTitle}
        </text>

        {/* Subtle glowing pedestal */}
        <ellipse
          cx={p1X}
          cy={p1Y + 62}
          rx={140}
          ry={20}
          fill={theme.accent}
          fillOpacity={0.18}
        />

        {/* 3 gleaming illustrated bottles rising with spring physics */}
        {[
          { dx: -74, dy: 8, scale: 1.05, delay: 0, rot: -5 },
          { dx: 0, dy: -6, scale: 1.24, delay: 4, rot: 0 },
          { dx: 74, dy: 8, scale: 1.05, delay: 8, rot: 5 },
        ].map((b, idx) => {
          const s = spring({
            frame: Math.max(0, frame - rareStart - b.delay),
            fps,
            config: { damping: 13, stiffness: 180 },
          });
          const lift = interpolate(s, [0, 1], [48, 0]);
          return (
            <IllustratedBottle
              key={`rare-${idx}`}
              x={p1X + b.dx}
              y={p1Y + b.dy + lift}
              scale={b.scale * s}
              rotate={b.rot}
              bodyFill={theme.isDark ? "#FAF6EE" : "#FFFFFF"}
              liquidFill={COLORS.goldLight}
              capFill={COLORS.orange}
              stroke={COLORS.ink}
              opacity={s}
            />
          );
        })}

        {/* Golden sparkle diamonds */}
        <SparkleStar
          cx={p1X - 118}
          cy={p1Y - 58}
          size={13}
          fill={COLORS.goldLight}
          opacity={sparklePulse * rareTagSpring}
        />
        <SparkleStar
          cx={p1X + 122}
          cy={p1Y - 46}
          size={16}
          fill={COLORS.goldLight}
          opacity={(1.35 - sparklePulse) * rareTagSpring}
        />
        <SparkleStar
          cx={p1X + 42}
          cy={p1Y - 82}
          size={10}
          fill={COLORS.orange}
          opacity={sparklePulse * rareTagSpring}
        />

        {/* Value tag popping to "$$$ · HIGH VALUE" */}
        <g
          transform={`translate(${p1X}, ${p1Y + 114}) scale(${interpolate(rareTagSpring, [0, 1], [0.7, 1])})`}
          opacity={rareTagSpring}
        >
          <rect
            x={-136}
            y={-24}
            width={272}
            height={48}
            rx={14}
            fill={COLORS.highlighterYellow}
            stroke={COLORS.ink}
            strokeWidth={3}
          />
          <text
            x={0}
            y={8}
            textAnchor="middle"
            fill={COLORS.ink}
            fontFamily={FONTS.mono}
            fontSize={20}
            fontWeight={700}
            letterSpacing="0.06em"
          >
            {rareBadge}
          </text>
        </g>
      </g>

      {/* MIDPOINT BRIDGE ARROW ("FLOOD SUPPLY →") */}
      {bridgeDraw > 0.02 && (
        <g opacity={bridgeDraw}>
          {isPortrait ? (
            <g transform="translate(430, 382)">
              <rect
                x={-148}
                y={-21}
                width={296}
                height={42}
                rx={999}
                fill={theme.badgeBg}
                stroke={theme.badgeBorder}
                strokeWidth={2}
              />
              <text
                x={0}
                y={7}
                textAnchor="middle"
                fill={theme.badgeText}
                fontFamily={FONTS.mono}
                fontSize={17}
                fontWeight={700}
                letterSpacing="0.1em"
              >
                FLOOD SUPPLY ↓
              </text>
            </g>
          ) : (
            <g transform="translate(476, 245)">
              <line
                x1={-56}
                y1={0}
                x2={-56 + 104 * bridgeDraw}
                y2={0}
                stroke={theme.negativeColor}
                strokeWidth={5}
                strokeLinecap="round"
              />
              <path
                d="M 38 -12 L 54 0 L 38 12"
                fill="none"
                stroke={theme.negativeColor}
                strokeWidth={5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <text
                x={0}
                y={-20}
                textAnchor="middle"
                fill={theme.inkPrimary}
                fontFamily={FONTS.mono}
                fontSize={15}
                fontWeight={700}
                letterSpacing="0.08em"
              >
                FLOOD SUPPLY
              </text>
            </g>
          )}
        </g>
      )}

      {/* PANEL 2 (EXPLODES IN SECOND 46%-100%): 30-Bottle Cascade + Red Slam Stamp */}
      <g opacity={floodPanelSpring}>
        <text
          x={p2X}
          y={p2Y - 126}
          textAnchor="middle"
          fill={theme.negativeColor}
          fontFamily={FONTS.mono}
          fontSize={21}
          fontWeight={700}
          letterSpacing="0.08em"
        >
          {floodTitle}
        </text>

        {/* Overflowing container box */}
        <rect
          x={p2X - (isPortrait ? 286 : 206)}
          y={p2Y - 102}
          width={isPortrait ? 572 : 412}
          height={188}
          rx={22}
          fill={theme.cardAltBg}
          stroke={theme.negativeColor}
          strokeWidth={3}
          strokeDasharray="10 6"
        />

        {/* Pouring cascade of 30 overlapping bottles */}
        {floodBottles.map((b) => {
          const delay = Math.floor(b.idx * 0.7);
          const bs = spring({
            frame: Math.max(0, frame - floodStart - delay),
            fps,
            config: { damping: 14, stiffness: 240, mass: 0.55 },
          });
          const dropY = interpolate(bs, [0, 1], [-85, 0]);
          return (
            <IllustratedBottle
              key={`flood-${b.idx}`}
              x={b.bx}
              y={b.by + dropY}
              scale={0.62 * bs}
              rotate={b.rot}
              bodyFill={theme.isDark ? "#E2E8F0" : "#F8FAFC"}
              liquidFill={theme.negativeColor}
              capFill={COLORS.ink}
              stroke={COLORS.ink}
              opacity={bs * 0.94}
            />
          );
        })}

        {/* Red value stamp slamming down & shrinking to "¢ · WORTH PENNIES" */}
        <g
          transform={`translate(${p2X}, ${p2Y + 114}) rotate(${interpolate(pennySlamSpring, [0, 1], [-9, -2])}) scale(${interpolate(pennySlamSpring, [0, 1], [1.45, 0.96])})`}
          opacity={pennySlamSpring}
        >
          <rect
            x={-144}
            y={-24}
            width={288}
            height={48}
            rx={14}
            fill={COLORS.crimson}
            stroke={COLORS.cream}
            strokeWidth={3}
          />
          <text
            x={0}
            y={8}
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily={FONTS.mono}
            fontSize={19}
            fontWeight={700}
            letterSpacing="0.06em"
          >
            {floodBadge}
          </text>
        </g>
      </g>
    </svg>
  );
};

const AssetMatrix: React.FC<{
  frame: number;
  fps: number;
  durationFrames: number;
  theme: CanvasTheme;
  nodes?: string[];
}> = ({ frame, fps, durationFrames, theme, nodes }) => {
  const startFrame = Math.round(durationFrames * 0.06);
  const endFrame = Math.round(durationFrames * 0.62);
  const shimmerStart = Math.round(durationFrames * 0.64);

  const rawColumns =
    nodes && nodes.length >= 4
      ? nodes.slice(0, 4)
      : ["24/7", "Split It", "Fixed Cap", "No Bank"];
  const columns = rawColumns.map((col) => fitLabel(col, 12).toUpperCase());

  const rowNames =
    nodes && nodes.length >= 8
      ? nodes.slice(4, 8)
      : ["Cash", "Gold", "Property", "Bitcoin"];

  const rows: Array<{
    name: string;
    scores: Array<"high" | "mid" | "low">;
    highlight?: boolean;
  }> = [
    { name: fitLabel(rowNames[0] ?? "Cash", 14), scores: ["mid", "high", "low", "low"] },
    { name: fitLabel(rowNames[1] ?? "Gold", 14), scores: ["low", "low", "high", "high"] },
    { name: fitLabel(rowNames[2] ?? "Property", 14), scores: ["low", "low", "mid", "low"] },
    {
      name: fitLabel(rowNames[3] ?? "Bitcoin", 14),
      scores: ["high", "high", "high", "high"],
      highlight: true,
    },
  ];

  const colXs = [368, 526, 684, 842];
  const startY = 132;
  const rowH = 88;
  const rowStep = Math.max(
    4,
    Math.round((endFrame - startFrame) / Math.max(1, rows.length))
  );
  const maxColLen = Math.max(...columns.map((c) => c.length));
  const colFontSize = maxColLen > 9 ? 16 : 19;

  // Sweeping climax shimmer across the Bitcoin row
  const shimmerX = interpolate(
    frame,
    [shimmerStart, Math.min(durationFrames, shimmerStart + 26)],
    [-160, 1060],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const shimmerActive = frame >= shimmerStart && frame <= shimmerStart + 28;

  return (
    <svg
      viewBox="0 0 940 480"
      style={{ width: "100%", height: "100%", overflow: "hidden" }}
    >
      <defs>
        <linearGradient id="btc-row-shimmer" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <clipPath id="btc-row-clip">
          <rect x={20} y={startY + 3 * rowH - 34} width={900} height={70} rx={16} />
        </clipPath>
      </defs>

      {columns.map((col, cIdx) => (
        <text
          key={`${col}-${cIdx}`}
          x={colXs[cIdx] ?? 368}
          y={66}
          textAnchor="middle"
          fill={theme.inkSecondary}
          fontFamily={FONTS.mono}
          fontSize={colFontSize}
          fontWeight={700}
          letterSpacing="0.06em"
        >
          {col}
        </text>
      ))}

      {rows.map((row, rIdx) => {
        const rowDelay = startFrame + rIdx * rowStep;
        const rowSpring = spring({
          frame: Math.max(0, frame - rowDelay),
          fps,
          config: { damping: 14, stiffness: 170 },
        });
        const y = startY + rIdx * rowH;
        const isBitcoinRow =
          Boolean(row.highlight) || row.name.toLowerCase().includes("bitcoin");

        return (
          <g
            key={`${row.name}-${rIdx}`}
            opacity={rowSpring}
            transform={`translate(${interpolate(rowSpring, [0, 1], [-24, 0])}, 0)`}
          >
            <rect
              x={20}
              y={y - 34}
              width={900}
              height={70}
              rx={16}
              fill={row.highlight ? theme.captionPillBg : theme.cardAltBg}
              stroke={row.highlight ? theme.inkPrimary : theme.cardBorder}
              strokeWidth={row.highlight ? 3 : 1.5}
            />
            {isBitcoinRow && (
              <g transform={`translate(44, ${y - 17}) scale(0.56)`}>
                <circle
                  cx="32"
                  cy="32"
                  r="30.5"
                  fill={
                    row.highlight && theme.mood === "pop"
                      ? "#F7931A"
                      : row.highlight
                        ? "#111318"
                        : "#F7931A"
                  }
                />
                <g transform="rotate(14 32 32)">
                  <path
                    d={BITCOIN_GLYPH_PATH}
                    fill={
                      row.highlight && theme.mood === "pop"
                        ? "#FFFFFF"
                        : row.highlight
                          ? "#FAF6EE"
                          : "#FFFFFF"
                    }
                    fillRule="evenodd"
                  />
                </g>
              </g>
            )}
            <text
              x={isBitcoinRow ? 92 : 48}
              y={y + 9}
              fill={row.highlight ? theme.captionPillText : theme.inkPrimary}
              fontFamily={FONTS.display}
              fontSize={28}
              fontWeight={800}
            >
              {row.name}
            </text>

            {row.scores.map((score, cIdx) => {
              const cx = colXs[cIdx] ?? 368;
              const stampSpring = spring({
                frame: Math.max(0, frame - rowDelay - 3 - cIdx * 2),
                fps,
                config: { damping: 11, stiffness: 260, mass: 0.55 },
              });
              const badgeColor =
                score === "high"
                  ? row.highlight
                    ? theme.captionPillText
                    : theme.positiveColor
                  : score === "mid"
                    ? theme.neutralColor
                    : theme.negativeColor;
              const symbol =
                score === "high" ? "✓" : score === "mid" ? "–" : "×";

              return (
                <g
                  key={`${row.name}-${cIdx}`}
                  transform={`translate(${cx}, ${y + 1}) scale(${stampSpring})`}
                  opacity={stampSpring}
                >
                  <circle
                    cx={0}
                    cy={0}
                    r={21}
                    fill={badgeColor}
                    fillOpacity={row.highlight ? 0.16 : 0.18}
                    stroke={badgeColor}
                    strokeWidth={2.5}
                  />
                  <text
                    x={0}
                    y={8}
                    textAnchor="middle"
                    fill={badgeColor}
                    fontFamily={FONTS.mono}
                    fontSize={24}
                    fontWeight={700}
                  >
                    {symbol}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}

      {/* Sweeping luminous climax shimmer over the Bitcoin row */}
      {shimmerActive && (
        <g clipPath="url(#btc-row-clip)">
          <rect
            x={shimmerX}
            y={startY + 3 * rowH - 44}
            width={180}
            height={90}
            transform={`skewX(-20)`}
            fill="url(#btc-row-shimmer)"
          />
        </g>
      )}
    </svg>
  );
};

export const DiagramFlowScene: React.FC<Props> = ({
  scene,
  durationFrames,
  canvasTheme,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const layout = getLayoutMetrics(width, height);
  const { heading, mode, caption, nodes } = scene.visual;

  const headerSpring = spring({
    frame: Math.max(0, frame - Math.round(durationFrames * 0.04)),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const captionSpring = spring({
    frame: Math.max(0, frame - Math.round(durationFrames * 0.56)),
    fps,
    config: { damping: 16, stiffness: 145 },
  });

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
        gap: layout.isPortrait ? 22 : 18,
      }}
    >
      {heading && (
        <div
          style={{
            opacity: headerSpring,
            transform: `translateY(${interpolate(headerSpring, [0, 1], [14, 0])}px)`,
            fontFamily: FONTS.mono,
            fontSize: layout.isPortrait ? 24 : 21,
            fontWeight: 700,
            letterSpacing: "0.18em",
            color: canvasTheme.inkPrimary,
            textTransform: "uppercase",
            textAlign: "center",
          }}
        >
          {heading}
        </div>
      )}

      <div
        style={{
          width: "100%",
          flex: 1,
          maxHeight: layout.isPortrait ? 850 : 540,
          backgroundColor: canvasTheme.cardBg,
          border: `3px solid ${canvasTheme.cardBorder}`,
          borderRadius: 28,
          padding: layout.isPortrait ? "30px 26px" : "24px 36px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: canvasTheme.cardShadow,
        }}
      >
        {mode === "centralized-vs-p2p" && (
          <CentralizedVsP2P
            frame={frame}
            fps={fps}
            durationFrames={durationFrames}
            isPortrait={layout.isPortrait}
            theme={canvasTheme}
            nodes={nodes}
          />
        )}
        {mode === "debt-snowball" && (
          <DebtSnowball
            frame={frame}
            fps={fps}
            durationFrames={durationFrames}
            theme={canvasTheme}
            nodes={nodes}
          />
        )}
        {mode === "scarcity-bottles" && (
          <ScarcityBottles
            frame={frame}
            fps={fps}
            durationFrames={durationFrames}
            isPortrait={layout.isPortrait}
            theme={canvasTheme}
            nodes={nodes}
          />
        )}
        {mode === "asset-matrix" && (
          <AssetMatrix
            frame={frame}
            fps={fps}
            durationFrames={durationFrames}
            theme={canvasTheme}
            nodes={nodes}
          />
        )}
      </div>

      {caption && (
        <div
          style={{
            opacity: captionSpring,
            transform: `translateY(${interpolate(captionSpring, [0, 1], [12, 0])}px)`,
            fontFamily: FONTS.body,
            fontSize: layout.isPortrait ? 27 : 22,
            fontWeight: 700,
            color: canvasTheme.inkPrimary,
            textAlign: "center",
            maxWidth: "90%",
          }}
        >
          {caption}
        </div>
      )}
    </div>
  );
};
