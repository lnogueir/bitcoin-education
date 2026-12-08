import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { DiagramFlowScene as DiagramFlowSceneType } from "../../schema/episode";
import {
  COLORS,
  FONTS,
  getAccentPalette,
  getLayoutMetrics,
} from "../../lib/theme";

interface Props {
  scene: DiagramFlowSceneType;
}

function fitLabel(text: string, maxChars: number): string {
  const trimmed = text.trim();
  if (trimmed.length <= maxChars) return trimmed;
  return `${trimmed.slice(0, maxChars - 1).trimEnd()}…`;
}

const CentralizedVsP2P: React.FC<{
  frame: number;
  fps: number;
  isPortrait: boolean;
  nodes?: string[];
}> = ({ frame, fps, isPortrait, nodes }) => {
  const appear = spring({
    frame: Math.max(0, frame - 4),
    fps,
    config: { damping: 18, stiffness: 120 },
  });
  const pulse = interpolate(Math.sin(frame * 0.12), [-1, 1], [0.55, 1.0]);
  const packetT = (frame % 45) / 45;

  const leftTitle = fitLabel(
    nodes?.[0] ?? "Centralized Control",
    isPortrait ? 30 : 26
  ).toUpperCase();
  const rightTitle = fitLabel(
    nodes?.[1] ?? "Peer-to-Peer Network",
    isPortrait ? 30 : 26
  ).toUpperCase();

  const titleFontSize =
    Math.max(leftTitle.length, rightTitle.length) > 22 ? 18 : 21;

  const vbW = isPortrait ? 860 : 1200;
  const vbH = isPortrait ? 760 : 470;

  const hubCx = isPortrait ? 430 : 300;
  const hubCy = isPortrait ? 200 : 255;
  const p2pCx = isPortrait ? 430 : 900;
  const p2pCy = isPortrait ? 575 : 255;
  const radius = isPortrait ? 124 : 134;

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

  return (
    <svg
      viewBox={`0 0 ${vbW} ${vbH}`}
      style={{ width: "100%", height: "100%", overflow: "hidden" }}
    >
      {/* Left/Top Panel: Centralized Hub */}
      <g opacity={appear}>
        <text
          x={hubCx}
          y={hubCy - radius - 34}
          textAnchor="middle"
          fill={COLORS.crimson}
          fontFamily={FONTS.mono}
          fontSize={titleFontSize}
          fontWeight={700}
          letterSpacing="0.12em"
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
            stroke={COLORS.crimson}
            strokeOpacity={0.45}
            strokeWidth={2.5}
            strokeDasharray="6 6"
          />
        ))}

        {/* Pulsing choke-point halo */}
        <circle
          cx={hubCx}
          cy={hubCy}
          r={44 + pulse * 14}
          fill={COLORS.crimson}
          fillOpacity={0.14 * pulse}
        />
        <circle
          cx={hubCx}
          cy={hubCy}
          r={32}
          fill={COLORS.obsidianElevated}
          stroke={COLORS.crimson}
          strokeWidth={3.5}
        />
        <text
          x={hubCx}
          y={hubCy + 8}
          textAnchor="middle"
          fill={COLORS.crimson}
          fontFamily={FONTS.mono}
          fontSize={24}
          fontWeight={800}
        >
          ×
        </text>

        {hubSpokes.map((pt, i) => (
          <circle
            key={`hub-node-${i}`}
            cx={pt.x}
            cy={pt.y}
            r={13}
            fill={COLORS.obsidianElevated}
            stroke={COLORS.muted}
            strokeWidth={2.5}
          />
        ))}
      </g>

      {/* Divider */}
      {isPortrait ? (
        <line
          x1={110}
          y1={386}
          x2={750}
          y2={386}
          stroke={COLORS.surfaceBorder}
          strokeWidth={1.5}
          strokeDasharray="5 8"
        />
      ) : (
        <line
          x1={600}
          y1={64}
          x2={600}
          y2={428}
          stroke={COLORS.surfaceBorder}
          strokeWidth={1.5}
          strokeDasharray="5 8"
        />
      )}

      {/* Right/Bottom Panel: P2P Resilient Mesh */}
      <g opacity={appear}>
        <text
          x={p2pCx}
          y={p2pCy - radius - 34}
          textAnchor="middle"
          fill={COLORS.goldLight}
          fontFamily={FONTS.mono}
          fontSize={titleFontSize}
          fontWeight={700}
          letterSpacing="0.12em"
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
                stroke={COLORS.gold}
                strokeOpacity={0.38}
                strokeWidth={2.2}
              />
              {idx < 5 && (
                <circle
                  cx={px}
                  cy={py}
                  r={4.5}
                  fill={COLORS.goldLight}
                  opacity={0.92}
                />
              )}
            </g>
          );
        })}

        {p2pNodes.map((pt, i) => {
          const nodeSpring = spring({
            frame: Math.max(0, frame - 8 - i * 3),
            fps,
            config: { damping: 14, stiffness: 160 },
          });
          return (
            <g key={`p2p-node-${i}`} opacity={nodeSpring}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r={22}
                fill={COLORS.gold}
                fillOpacity={0.14}
              />
              <circle
                cx={pt.x}
                cy={pt.y}
                r={15}
                fill={COLORS.obsidianElevated}
                stroke={COLORS.goldLight}
                strokeWidth={3}
              />
              <circle cx={pt.x} cy={pt.y} r={4.5} fill={COLORS.goldLight} />
            </g>
          );
        })}
      </g>
    </svg>
  );
};

const DebtSnowball: React.FC<{
  frame: number;
  fps: number;
  nodes?: string[];
}> = ({ frame, fps, nodes }) => {
  const grow = spring({
    frame: Math.max(0, frame - 6),
    fps,
    config: { damping: 20, stiffness: 65 },
  });

  const labels =
    nodes && nodes.length >= 2
      ? nodes.slice(0, 6)
      : ["1971", "1990", "2008", "2020", "NOW"];

  const count = labels.length;
  const stages = labels.map((label, idx) => {
    const t = count <= 1 ? 1 : idx / (count - 1);
    // Smooth exponential progression from 0.16 to 1.0
    const value = Number((0.16 + 0.84 * Math.pow(t, 1.85)).toFixed(3));
    return { label: fitLabel(label, 14), value };
  });

  const vbW = 940;
  const leftAxisX = 76;
  const rightAxisX = 884;
  const usableW = rightAxisX - leftAxisX;
  const baseY = 398;
  const maxBarH = 280;
  const slotW = usableW / count;
  const barW = Math.min(96, Math.max(58, slotW * 0.54));

  const getCenterX = (idx: number) => leftAxisX + slotW * (idx + 0.5);

  const curvePoints = stages
    .map((s, idx) => {
      const x = getCenterX(idx);
      const y = baseY - s.value * maxBarH * grow;
      return `${x},${y}`;
    })
    .join(" ");

  const lastCenterX = getCenterX(count - 1);
  const labelFontSize =
    Math.max(...stages.map((s) => s.label.length)) > 10 ? 17 : 20;

  return (
    <svg
      viewBox={`0 0 ${vbW} 480`}
      style={{ width: "100%", height: "100%", overflow: "hidden" }}
    >
      {/* Subtle horizontal gridlines */}
      {[0.25, 0.5, 0.75, 1].map((lvl) => (
        <line
          key={lvl}
          x1={leftAxisX}
          y1={baseY - lvl * maxBarH}
          x2={rightAxisX}
          y2={baseY - lvl * maxBarH}
          stroke={COLORS.surfaceBorder}
          strokeDasharray="4 8"
        />
      ))}

      {/* Baseline axis */}
      <line
        x1={leftAxisX}
        y1={baseY}
        x2={rightAxisX}
        y2={baseY}
        stroke={COLORS.ivoryMuted}
        strokeWidth={2}
      />

      {/* Escalating debt bars */}
      {stages.map((stage, idx) => {
        const barSpring = spring({
          frame: Math.max(0, frame - 6 - idx * 6),
          fps,
          config: { damping: 18, stiffness: 100 },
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
              height={Math.max(4, h)}
              rx={10}
              fill={isLast ? COLORS.crimson : "rgba(224, 82, 82, 0.48)"}
              stroke={COLORS.crimson}
              strokeWidth={isLast ? 3 : 1.5}
            />
            <text
              x={cx}
              y={baseY + 38}
              textAnchor="middle"
              fill={isLast ? COLORS.crimson : COLORS.ivoryMuted}
              fontFamily={FONTS.mono}
              fontSize={labelFontSize}
              fontWeight={700}
            >
              {stage.label}
            </text>
          </g>
        );
      })}

      {/* Exponential compounding trend line */}
      <polyline
        fill="none"
        stroke={COLORS.goldLight}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
        points={curvePoints}
      />

      {/* Pulsing apex marker */}
      <circle
        cx={lastCenterX}
        cy={baseY - maxBarH * grow}
        r={11}
        fill={COLORS.goldLight}
      />
      <text
        x={Math.min(lastCenterX, 810)}
        y={baseY - maxBarH * grow - 24}
        textAnchor="middle"
        fill={COLORS.goldLight}
        fontFamily={FONTS.mono}
        fontSize={19}
        fontWeight={800}
        letterSpacing="0.1em"
      >
        COMPOUNDING
      </text>
    </svg>
  );
};

const ScarcityBottles: React.FC<{
  frame: number;
  fps: number;
  nodes?: string[];
}> = ({ frame, fps, nodes }) => {
  const fillProgress = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 20, stiffness: 70 },
  });
  const overflowWave = Math.sin(frame * 0.16) * 6;
  const fiatLabel = fitLabel(nodes?.[0] ?? "FIAT SUPPLY: ∞", 22).toUpperCase();
  const btcLabel = fitLabel(
    nodes?.[1] ?? "BITCOIN: 21M HARD CAP",
    22
  ).toUpperCase();
  const headerSize =
    Math.max(fiatLabel.length, btcLabel.length) > 18 ? 18 : 21;

  return (
    <svg
      viewBox="0 0 920 500"
      style={{ width: "100%", height: "100%", overflow: "hidden" }}
    >
      {/* Left: Expanding / overflowing fiat vessels */}
      <g>
        <text
          x={235}
          y={42}
          textAnchor="middle"
          fill={COLORS.crimson}
          fontFamily={FONTS.mono}
          fontSize={headerSize}
          fontWeight={700}
          letterSpacing="0.1em"
        >
          {fiatLabel}
        </text>

        {/* Continuous printing stream from top */}
        <rect
          x={226}
          y={66}
          width={18}
          height={118}
          rx={9}
          fill={COLORS.crimson}
          fillOpacity={0.7}
        />

        {/* Three diluting vessels */}
        {[125, 235, 345].map((cx, i) => {
          const vesselFill = interpolate(
            fillProgress,
            [0, 1],
            [20, 136 + i * 22]
          );
          return (
            <g key={cx}>
              <rect
                x={cx - 38}
                y={216}
                width={76}
                height={190}
                rx={14}
                fill={COLORS.obsidianElevated}
                stroke={COLORS.crimson}
                strokeOpacity={0.65}
                strokeWidth={2.5}
              />
              <rect
                x={cx - 32}
                y={400 - Math.min(180, vesselFill)}
                width={64}
                height={Math.min(180, vesselFill)}
                rx={8}
                fill={COLORS.crimson}
                fillOpacity={0.35 + i * 0.18}
              />
            </g>
          );
        })}

        {/* Overflow ripple */}
        <path
          d={`M 82 ${430 + overflowWave * 0.4} Q 235 ${416 - overflowWave} 388 ${430 + overflowWave * 0.4}`}
          fill="none"
          stroke={COLORS.crimson}
          strokeWidth={3}
          strokeOpacity={0.65}
        />
        <text
          x={235}
          y={468}
          textAnchor="middle"
          fill={COLORS.ivoryMuted}
          fontFamily={FONTS.sans}
          fontSize={20}
        >
          Endless dilution erodes value
        </text>
      </g>

      {/* Center vertical divider */}
      <line
        x1={460}
        y1={40}
        x2={460}
        y2={464}
        stroke={COLORS.surfaceBorder}
        strokeDasharray="6 8"
      />

      {/* Right: Sealed crystalline 21M cap vessel */}
      <g>
        <text
          x={690}
          y={42}
          textAnchor="middle"
          fill={COLORS.goldLight}
          fontFamily={FONTS.mono}
          fontSize={headerSize}
          fontWeight={700}
          letterSpacing="0.1em"
        >
          {btcLabel}
        </text>

        {/* Sealed cap lid */}
        <rect
          x={625}
          y={112}
          width={130}
          height={26}
          rx={8}
          fill={COLORS.gold}
        />
        <text
          x={690}
          y={131}
          textAnchor="middle"
          fill={COLORS.obsidian}
          fontFamily={FONTS.mono}
          fontSize={16}
          fontWeight={800}
          letterSpacing="0.12em"
        >
          HARD CAP
        </text>

        {/* Main vessel */}
        <rect
          x={590}
          y={146}
          width={200}
          height={260}
          rx={24}
          fill={COLORS.obsidianElevated}
          stroke={COLORS.goldLight}
          strokeWidth={3.5}
        />

        {/* Animated gold fill locking cleanly at ~94% issued */}
        <rect
          x={600}
          y={396 - 224 * fillProgress}
          width={180}
          height={224 * fillProgress}
          rx={16}
          fill={COLORS.gold}
          fillOpacity={0.84}
        />

        <text
          x={690}
          y={310}
          textAnchor="middle"
          fill={COLORS.obsidian}
          fontFamily={FONTS.mono}
          fontSize={44}
          fontWeight={900}
        >
          21M
        </text>

        <text
          x={690}
          y={468}
          textAnchor="middle"
          fill={COLORS.goldLight}
          fontFamily={FONTS.sans}
          fontSize={20}
          fontWeight={600}
        >
          Fixed supply enforced by math
        </text>
      </g>
    </svg>
  );
};

const AssetMatrix: React.FC<{
  frame: number;
  fps: number;
  nodes?: string[];
}> = ({ frame, fps, nodes }) => {
  const rawColumns =
    nodes && nodes.length >= 4
      ? nodes.slice(0, 4)
      : ["24/7", "Divisible", "Hard Cap", "Bearer"];
  const columns = rawColumns.map((col) => fitLabel(col, 12).toUpperCase());

  const rows: Array<{
    name: string;
    scores: Array<"high" | "mid" | "low">;
    highlight?: boolean;
  }> = [
    { name: "Fiat", scores: ["low", "high", "low", "low"] },
    { name: "Gold", scores: ["high", "low", "mid", "mid"] },
    { name: "Real Estate", scores: ["mid", "low", "mid", "low"] },
    {
      name: "Bitcoin",
      scores: ["high", "high", "high", "high"],
      highlight: true,
    },
  ];

  const colXs = [368, 526, 684, 842];
  const startY = 132;
  const rowH = 88;
  const maxColLen = Math.max(...columns.map((c) => c.length));
  const colFontSize = maxColLen > 9 ? 16 : 19;

  return (
    <svg
      viewBox="0 0 940 480"
      style={{ width: "100%", height: "100%", overflow: "hidden" }}
    >
      {/* Column headers */}
      {columns.map((col, cIdx) => (
        <text
          key={`${col}-${cIdx}`}
          x={colXs[cIdx] ?? 368}
          y={66}
          textAnchor="middle"
          fill={COLORS.ivoryMuted}
          fontFamily={FONTS.mono}
          fontSize={colFontSize}
          fontWeight={700}
          letterSpacing="0.06em"
        >
          {col}
        </text>
      ))}

      {/* Rows */}
      {rows.map((row, rIdx) => {
        const rowSpring = spring({
          frame: Math.max(0, frame - 6 - rIdx * 7),
          fps,
          config: { damping: 16, stiffness: 150 },
        });
        const y = startY + rIdx * rowH;

        return (
          <g key={row.name} opacity={rowSpring}>
            <rect
              x={20}
              y={y - 34}
              width={900}
              height={70}
              rx={16}
              fill={row.highlight ? COLORS.goldSoft : "rgba(245,242,234,0.03)"}
              stroke={row.highlight ? COLORS.goldBorder : COLORS.surfaceBorder}
              strokeWidth={row.highlight ? 2.5 : 1}
            />
            <text
              x={48}
              y={y + 8}
              fill={row.highlight ? COLORS.goldLight : COLORS.ivory}
              fontFamily={FONTS.serif}
              fontSize={27}
              fontWeight={700}
            >
              {row.name}
            </text>

            {row.scores.map((score, cIdx) => {
              const cx = colXs[cIdx] ?? 368;
              const color =
                score === "high"
                  ? row.highlight
                    ? COLORS.goldLight
                    : COLORS.emerald
                  : score === "mid"
                    ? COLORS.muted
                    : COLORS.crimson;
              const symbol =
                score === "high" ? "✓" : score === "mid" ? "–" : "×";

              return (
                <g key={`${row.name}-${cIdx}`}>
                  <circle
                    cx={cx}
                    cy={y + 1}
                    r={21}
                    fill={color}
                    fillOpacity={0.16}
                    stroke={color}
                    strokeWidth={2}
                  />
                  <text
                    x={cx}
                    y={y + 9}
                    textAnchor="middle"
                    fill={color}
                    fontFamily={FONTS.mono}
                    fontSize={24}
                    fontWeight={800}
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

export const DiagramFlowScene: React.FC<Props> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const layout = getLayoutMetrics(width, height);
  const palette = getAccentPalette(scene.accent);
  const { heading, mode, caption, nodes } = scene.visual;

  const headerSpring = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const captionSpring = spring({
    frame: Math.max(0, frame - 18),
    fps,
    config: { damping: 18, stiffness: 130 },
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
        gap: layout.isPortrait ? 26 : 20,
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
            letterSpacing: "0.2em",
            color: palette.bright,
            textTransform: "uppercase",
            textAlign: "center",
          }}
        >
          {heading}
        </div>
      )}

      {/* Diagram card container */}
      <div
        style={{
          width: "100%",
          flex: 1,
          maxHeight: layout.isPortrait ? 860 : 540,
          backgroundColor: COLORS.surface,
          border: `1px solid ${COLORS.surfaceBorder}`,
          borderRadius: 28,
          padding: layout.isPortrait ? "34px 28px" : "24px 38px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 24px 64px rgba(0, 0, 0, 0.45)",
        }}
      >
        {mode === "centralized-vs-p2p" && (
          <CentralizedVsP2P
            frame={frame}
            fps={fps}
            isPortrait={layout.isPortrait}
            nodes={nodes}
          />
        )}
        {mode === "debt-snowball" && (
          <DebtSnowball frame={frame} fps={fps} nodes={nodes} />
        )}
        {mode === "scarcity-bottles" && (
          <ScarcityBottles frame={frame} fps={fps} nodes={nodes} />
        )}
        {mode === "asset-matrix" && (
          <AssetMatrix frame={frame} fps={fps} nodes={nodes} />
        )}
      </div>

      {caption && (
        <div
          style={{
            opacity: captionSpring,
            transform: `translateY(${interpolate(captionSpring, [0, 1], [12, 0])}px)`,
            fontFamily: FONTS.sans,
            fontSize: layout.isPortrait ? 27 : 22,
            color: COLORS.ivorySoft,
            textAlign: "center",
            maxWidth: "88%",
          }}
        >
          {caption}
        </div>
      )}
    </div>
  );
};
