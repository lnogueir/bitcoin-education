import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { DiagramFlowScene as DiagramFlowSceneType } from "../../schema/episode";
import { FONTS, getLayoutMetrics, type CanvasTheme } from "../../lib/theme";

interface Props {
  scene: DiagramFlowSceneType;
  durationFrames: number;
  canvasTheme: CanvasTheme;
  sceneIndex: number;
}

function fitLabel(text: string, maxChars: number): string {
  const trimmed = text.trim();
  if (trimmed.length <= maxChars) return trimmed;
  return `${trimmed.slice(0, maxChars - 1).trimEnd()}…`;
}

const CentralizedVsP2P: React.FC<{
  frame: number;
  fps: number;
  durationFrames: number;
  isPortrait: boolean;
  theme: CanvasTheme;
  nodes?: string[];
}> = ({ frame, fps, durationFrames, isPortrait, theme, nodes }) => {
  const leftStart = Math.round(durationFrames * 0.08);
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
  const packetT = (frame % 38) / 38;

  const leftTitle = fitLabel(
    nodes?.[0] ?? "Central Hub",
    isPortrait ? 28 : 24
  ).toUpperCase();
  const rightTitle = fitLabel(
    nodes?.[1] ?? "Open Network",
    isPortrait ? 28 : 24
  ).toUpperCase();
  const leftSub = nodes?.[2] ? fitLabel(nodes[2], 32) : undefined;
  const rightSub = nodes?.[3] ? fitLabel(nodes[3], 32) : undefined;

  const titleFontSize =
    Math.max(leftTitle.length, rightTitle.length) > 20 ? 18 : 22;

  const vbW = isPortrait ? 860 : 1200;
  const vbH = isPortrait ? 760 : 470;

  const hubCx = isPortrait ? 430 : 300;
  const hubCy = isPortrait ? 196 : 248;
  const p2pCx = isPortrait ? 430 : 900;
  const p2pCy = isPortrait ? 566 : 248;
  const radius = isPortrait ? 118 : 130;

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
      {/* Left/Top Panel: Centralized Hub */}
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

        {hubSpokes.map((pt, i) => (
          <line
            key={`spoke-${i}`}
            x1={hubCx}
            y1={hubCy}
            x2={pt.x}
            y2={pt.y}
            stroke={theme.negativeColor}
            strokeOpacity={0.72}
            strokeWidth={3}
            strokeDasharray={radius}
            strokeDashoffset={spokeDashOffset}
          />
        ))}

        <circle
          cx={hubCx}
          cy={hubCy}
          r={42 + pulse * 12}
          fill={theme.negativeColor}
          fillOpacity={0.16 * pulse}
        />
        <circle
          cx={hubCx}
          cy={hubCy}
          r={31}
          fill={theme.cardBg}
          stroke={theme.negativeColor}
          strokeWidth={4}
        />
        <text
          x={hubCx}
          y={hubCy + 9}
          textAnchor="middle"
          fill={theme.negativeColor}
          fontFamily={FONTS.mono}
          fontSize={26}
          fontWeight={700}
        >
          ×
        </text>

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

        {leftSub && (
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
        )}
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
          y1={58}
          x2={600}
          y2={420}
          stroke={theme.progressTrack}
          strokeWidth={2}
          strokeDasharray="6 8"
        />
      )}

      {/* Right/Bottom Panel: Distributed Peer Mesh */}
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
          const localT = (packetT + idx * 0.19) % 1;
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
                strokeOpacity={0.55}
                strokeWidth={2.5}
                strokeDasharray={radius * 2}
                strokeDashoffset={meshDashOffset}
              />
              {idx < 5 && rightAppear > 0.7 && (
                <circle cx={px} cy={py} r={5.5} fill={theme.accent} />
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

        {rightSub && (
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
        )}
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
  const startFrame = Math.round(durationFrames * 0.08);
  const endFrame = Math.round(durationFrames * 0.7);

  const labels =
    nodes && nodes.length >= 2
      ? nodes.slice(0, 6)
      : ["Stage 1", "Stage 2", "Stage 3", "Stage 4"];

  const count = labels.length;
  const stages = labels.map((label, idx) => {
    const t = count <= 1 ? 1 : idx / (count - 1);
    const value = Number((0.18 + 0.82 * Math.pow(t, 1.85)).toFixed(3));
    return { label: fitLabel(label, 14), value };
  });

  const vbW = 940;
  const leftAxisX = 76;
  const rightAxisX = 884;
  const usableW = rightAxisX - leftAxisX;
  const baseY = 394;
  const maxBarH = 276;
  const slotW = usableW / count;
  const barW = Math.min(104, Math.max(60, slotW * 0.56));
  const stepFrames = Math.max(
    4,
    Math.round((endFrame - startFrame) / Math.max(1, count))
  );

  const getCenterX = (idx: number) => leftAxisX + slotW * (idx + 0.5);

  const curveDraw = interpolate(frame, [startFrame + 4, endFrame], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const curvePoints = stages
    .map((s, idx) => {
      const x = getCenterX(idx);
      const y = baseY - s.value * maxBarH;
      return `${x},${y}`;
    })
    .join(" ");

  const approxPathLen = 1100;
  const dashOffset = interpolate(curveDraw, [0, 1], [approxPathLen, 0]);
  const lastCenterX = getCenterX(count - 1);
  const labelFontSize =
    Math.max(...stages.map((s) => s.label.length)) > 10 ? 17 : 20;

  return (
    <svg
      viewBox={`0 0 ${vbW} 472`}
      style={{ width: "100%", height: "100%", overflow: "hidden" }}
    >
      {[0.25, 0.5, 0.75, 1].map((lvl) => (
        <line
          key={lvl}
          x1={leftAxisX}
          y1={baseY - lvl * maxBarH}
          x2={rightAxisX}
          y2={baseY - lvl * maxBarH}
          stroke={theme.progressTrack}
          strokeWidth={1.5}
          strokeDasharray="5 8"
        />
      ))}

      <line
        x1={leftAxisX}
        y1={baseY}
        x2={rightAxisX}
        y2={baseY}
        stroke={theme.inkPrimary}
        strokeWidth={3}
      />

      {stages.map((stage, idx) => {
        const barSpring = spring({
          frame: Math.max(0, frame - (startFrame + idx * stepFrames)),
          fps,
          config: { damping: 14, stiffness: 140 },
        });
        const h = stage.value * maxBarH * barSpring;
        const cx = getCenterX(idx);
        const x = cx - barW / 2;
        const isLast = idx === count - 1;

        return (
          <g key={`${stage.label}-${idx}`}>
            <rect
              x={x}
              y={baseY - h}
              width={barW}
              height={Math.max(6, h)}
              rx={12}
              fill={isLast ? theme.negativeColor : theme.accent}
              fillOpacity={isLast ? 0.96 : 0.32 + idx * 0.14}
              stroke={theme.cardBorder}
              strokeWidth={2.5}
            />
            <text
              x={cx}
              y={baseY + 38}
              textAnchor="middle"
              fill={isLast ? theme.inkPrimary : theme.inkSecondary}
              fontFamily={FONTS.mono}
              fontSize={labelFontSize}
              fontWeight={700}
            >
              {stage.label}
            </text>
          </g>
        );
      })}

      {/* Animated SVG stroke-draw curve */}
      <polyline
        fill="none"
        stroke={theme.inkPrimary}
        strokeWidth={5}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={approxPathLen}
        strokeDashoffset={dashOffset}
        points={curvePoints}
      />

      <circle
        cx={lastCenterX}
        cy={baseY - maxBarH}
        r={12 * curveDraw}
        fill={theme.captionPillBg}
        stroke={theme.inkPrimary}
        strokeWidth={3}
      />
    </svg>
  );
};

const ScarcityBottles: React.FC<{
  frame: number;
  fps: number;
  durationFrames: number;
  theme: CanvasTheme;
  nodes?: string[];
}> = ({ frame, fps, durationFrames, theme, nodes }) => {
  const leftStart = Math.round(durationFrames * 0.08);
  const rightStart = Math.round(durationFrames * 0.36);

  const leftFill = spring({
    frame: Math.max(0, frame - leftStart),
    fps,
    config: { damping: 16, stiffness: 90 },
  });
  const rightFill = spring({
    frame: Math.max(0, frame - rightStart),
    fps,
    config: { damping: 16, stiffness: 90 },
  });

  const overflowWave = Math.sin(frame * 0.16) * 6;
  const leftLabel = fitLabel(nodes?.[0] ?? "Expanding Supply", 22).toUpperCase();
  const rightLabel = fitLabel(nodes?.[1] ?? "Fixed Supply", 22).toUpperCase();
  const leftSub = fitLabel(nodes?.[2] ?? "Supply keeps growing", 30);
  const rightSub = fitLabel(nodes?.[3] ?? "Supply stays capped", 30);
  const capStamp = fitLabel(nodes?.[4] ?? "FIXED", 10).toUpperCase();

  const headerSize =
    Math.max(leftLabel.length, rightLabel.length) > 18 ? 18 : 21;

  return (
    <svg
      viewBox="0 0 920 500"
      style={{ width: "100%", height: "100%", overflow: "hidden" }}
    >
      {/* Left: Expanding / diluting vessels */}
      <g>
        <text
          x={235}
          y={42}
          textAnchor="middle"
          fill={theme.negativeColor}
          fontFamily={FONTS.mono}
          fontSize={headerSize}
          fontWeight={700}
          letterSpacing="0.08em"
        >
          {leftLabel}
        </text>

        <rect
          x={225}
          y={66}
          width={20}
          height={118 * leftFill}
          rx={10}
          fill={theme.negativeColor}
          fillOpacity={0.8}
        />

        {[125, 235, 345].map((cx, i) => {
          const vesselFill = interpolate(leftFill, [0, 1], [16, 136 + i * 22]);
          return (
            <g key={cx}>
              <rect
                x={cx - 38}
                y={216}
                width={76}
                height={190}
                rx={14}
                fill={theme.cardBg}
                stroke={theme.negativeColor}
                strokeWidth={3}
              />
              <rect
                x={cx - 31}
                y={399 - Math.min(176, vesselFill)}
                width={62}
                height={Math.min(176, vesselFill)}
                rx={8}
                fill={theme.negativeColor}
                fillOpacity={0.38 + i * 0.2}
              />
            </g>
          );
        })}

        <path
          d={`M 82 ${430 + overflowWave * 0.4} Q 235 ${416 - overflowWave} 388 ${430 + overflowWave * 0.4}`}
          fill="none"
          stroke={theme.negativeColor}
          strokeWidth={3.5}
        />
        <text
          x={235}
          y={468}
          textAnchor="middle"
          fill={theme.inkSecondary}
          fontFamily={FONTS.body}
          fontSize={20}
          fontWeight={600}
        >
          {leftSub}
        </text>
      </g>

      <line
        x1={460}
        y1={40}
        x2={460}
        y2={464}
        stroke={theme.progressTrack}
        strokeWidth={2}
        strokeDasharray="6 8"
      />

      {/* Right: Sealed capped vessel */}
      <g opacity={interpolate(rightFill, [0, 0.15, 1], [0.2, 1, 1])}>
        <text
          x={690}
          y={42}
          textAnchor="middle"
          fill={theme.accent}
          fontFamily={FONTS.mono}
          fontSize={headerSize}
          fontWeight={700}
          letterSpacing="0.08em"
        >
          {rightLabel}
        </text>

        {/* Sealed lid driven dynamically */}
        <rect
          x={620}
          y={110}
          width={140}
          height={30}
          rx={10}
          fill={theme.badgeBg}
          stroke={theme.badgeBorder}
          strokeWidth={2}
        />
        <text
          x={690}
          y={131}
          textAnchor="middle"
          fill={theme.badgeText}
          fontFamily={FONTS.mono}
          fontSize={16}
          fontWeight={700}
          letterSpacing="0.1em"
        >
          {capStamp}
        </text>

        <rect
          x={590}
          y={148}
          width={200}
          height={258}
          rx={24}
          fill={theme.cardBg}
          stroke={theme.cardBorder}
          strokeWidth={4}
        />

        <rect
          x={602}
          y={394 - 220 * rightFill}
          width={176}
          height={220 * rightFill}
          rx={16}
          fill={theme.accent}
          fillOpacity={0.9}
        />

        <text
          x={690}
          y={468}
          textAnchor="middle"
          fill={theme.inkPrimary}
          fontFamily={FONTS.body}
          fontSize={20}
          fontWeight={700}
        >
          {rightSub}
        </text>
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
  const startFrame = Math.round(durationFrames * 0.08);
  const endFrame = Math.round(durationFrames * 0.68);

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

  return (
    <svg
      viewBox="0 0 940 480"
      style={{ width: "100%", height: "100%", overflow: "hidden" }}
    >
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
        const rowSpring = spring({
          frame: Math.max(0, frame - (startFrame + rIdx * rowStep)),
          fps,
          config: { damping: 14, stiffness: 165 },
        });
        const y = startY + rIdx * rowH;
        const isBitcoinRow =
          Boolean(row.highlight) || row.name.toLowerCase().includes("bitcoin");

        return (
          <g key={`${row.name}-${rIdx}`} opacity={rowSpring}>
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
                    d="M 19.2 17.0 L 26.0 17.0 L 26.0 11.2 L 29.5 11.2 L 29.5 17.0 L 32.5 17.0 L 32.5 11.2 L 36.0 11.2 L 36.0 17.0 C 42.2 17.1 45.0 20.4 45.0 24.3 C 45.0 27.6 43.0 29.8 39.8 30.8 C 44.0 31.8 46.4 34.8 46.4 39.0 C 46.4 44.1 42.6 46.9 36.0 47.0 L 36.0 52.8 L 32.5 52.8 L 32.5 47.0 L 29.5 47.0 L 29.5 52.8 L 26.0 52.8 L 26.0 47.0 L 19.2 47.0 L 19.2 43.4 L 22.4 43.4 L 22.4 20.6 L 19.2 20.6 Z M 27.6 21.2 L 34.5 21.2 C 37.9 21.2 39.5 22.7 39.5 25.0 C 39.5 27.4 37.9 28.8 34.5 28.8 L 27.6 28.8 Z M 27.6 33.4 L 35.6 33.4 C 39.4 33.4 41.1 35.1 41.1 38.0 C 41.1 40.9 39.4 42.6 35.6 42.6 L 27.6 42.6 Z"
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
                <g key={`${row.name}-${cIdx}`}>
                  <circle
                    cx={cx}
                    cy={y + 1}
                    r={21}
                    fill={badgeColor}
                    fillOpacity={row.highlight ? 0.16 : 0.18}
                    stroke={badgeColor}
                    strokeWidth={2.5}
                  />
                  <text
                    x={cx}
                    y={y + 9}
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
