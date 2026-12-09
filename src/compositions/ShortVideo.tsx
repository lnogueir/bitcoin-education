import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type {
  Scene,
  ShortScript,
  TimingManifest,
  WordTiming,
} from "../schema/episode";
import {
  getSceneTimelineSpans,
  getTotalDurationFrames,
  isContinuousTrackTiming,
} from "../lib/timing";
import { resolveCanvasTheme, type CanvasTheme } from "../lib/theme";
import {
  EditorialBackdrop,
  type BackdropBeatKeyframe,
} from "../components/EditorialBackdrop";
import { TopChrome } from "../components/TopChrome";
import { KineticCaptions } from "../components/KineticCaptions";
import { SceneRenderer } from "../components/scenes/SceneRenderer";

export interface AudioFxConfig {
  enabled?: boolean;
  sfxEnabled?: boolean;
  musicEnabled?: boolean;
  musicBedFile?: string;
}

export interface ShortVideoProps {
  short: ShortScript;
  timing?: TimingManifest | null;
  audioFx?: AudioFxConfig;
}

/**
 * Sparse, tasteful accent SFX: ONLY fires on explicit `"pop"` / `"chime"` cues
 * (plus gentle closing chime on CTA) — never on every cut, zero repetitive whooshes.
 */
function resolveSparseAccentSfx(
  scene: Scene
): { file: "pop" | "chime"; volume: number } | null {
  if (scene.sfx === "none" || scene.sfx === "whoosh" || scene.sfx === "tick") {
    return null;
  }
  if (scene.sfx === "pop") {
    return { file: "pop", volume: 0.13 };
  }
  if (scene.sfx === "chime") {
    return { file: "chime", volume: 0.15 };
  }
  if (scene.type === "call-to-action") {
    return { file: "chime", volume: 0.15 };
  }
  return null;
}

const BeatStageOverlay: React.FC<{
  scene: Scene;
  sceneIndex: number;
  durationFrames: number;
  isFirst: boolean;
  isLast: boolean;
  canvasTheme: CanvasTheme;
  wordTimings: WordTiming[];
  perSceneAudioFile?: string;
}> = ({
  scene,
  sceneIndex,
  durationFrames,
  isFirst,
  isLast,
  canvasTheme,
  wordTimings,
  perSceneAudioFile,
}) => {
  const frame = useCurrentFrame();

  // Smooth element cross-dissolve + gentle vertical glide (zero full-screen slide wipes!)
  const enterOpacity = isFirst
    ? 1
    : interpolate(frame, [0, 12], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.out(Easing.cubic),
      });
  const enterY = isFirst
    ? 0
    : interpolate(frame, [0, 12], [26, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.out(Easing.cubic),
      });

  const exitStart = Math.max(12, durationFrames - 10);
  const skipExit = isLast || durationFrames <= 12;
  const exitOpacity = skipExit
    ? 1
    : interpolate(frame, [exitStart, durationFrames], [1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.in(Easing.cubic),
      });
  const exitY = skipExit
    ? 0
    : interpolate(frame, [exitStart, durationFrames], [0, -20], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.in(Easing.cubic),
      });

  const stageOpacity = Math.min(enterOpacity, exitOpacity);
  const stageTranslateY = enterY + exitY;

  // Silky living editorial push-in across the beat
  const pushScale = interpolate(
    frame,
    [0, Math.max(1, durationFrames)],
    [1.0, 1.028],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  return (
    <AbsoluteFill>
      {/* Legacy per-scene voiceover (skipped automatically in continuous single-track mode) */}
      {perSceneAudioFile && (
        <Audio src={staticFile(perSceneAudioFile)} volume={1.0} />
      )}

      {/* Visual beat gliding smoothly over the single continuous canvas */}
      <AbsoluteFill
        style={{
          opacity: stageOpacity,
          transform: `translateY(${stageTranslateY}px) scale(${pushScale})`,
          transformOrigin: "50% 45%",
        }}
      >
        <SceneRenderer
          scene={scene}
          durationFrames={durationFrames}
          canvasTheme={canvasTheme}
          sceneIndex={sceneIndex}
        />
      </AbsoluteFill>

      {/* Smoothly anchored frameless pop captions */}
      <KineticCaptions
        wordTimings={wordTimings}
        canvasTheme={canvasTheme}
        durationFrames={isLast ? undefined : durationFrames}
      />
    </AbsoluteFill>
  );
};

export const ShortVideo: React.FC<ShortVideoProps> = ({
  short,
  timing,
  audioFx,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const continuousMode = isContinuousTrackTiming(timing);
  const fullTrackAudioFile = timing?.fullTrackAudioFile;

  const musicBedFile = audioFx?.musicBedFile ?? "audio-fx/bed.wav";
  const sfxEnabled = audioFx?.sfxEnabled ?? audioFx?.enabled ?? true;
  const musicEnabled =
    (audioFx?.musicEnabled ?? audioFx?.enabled ?? true) &&
    Boolean(musicBedFile);

  const spans = useMemo(
    () => getSceneTimelineSpans(short, timing, fps),
    [short, timing, fps]
  );

  const totalFrames = useMemo(
    () => getTotalDurationFrames(short, timing, fps),
    [short, timing, fps]
  );

  const backdropBeats: BackdropBeatKeyframe[] = useMemo(
    () =>
      spans.map((span) => ({
        startFrame: span.startFrame,
        endFrame: span.endFrame,
        theme: resolveCanvasTheme(
          span.scene.canvas,
          span.scene.accent,
          span.index
        ),
      })),
    [spans]
  );

  let activeIdx = 0;
  for (let i = 0; i < spans.length; i++) {
    const s = spans[i];
    if (s && frame >= s.startFrame) {
      activeIdx = i;
    }
  }
  const activeTheme =
    backdropBeats[Math.max(0, activeIdx)]?.theme ??
    resolveCanvasTheme("light", "orange", 0);

  // Warm ducked ambient bed (0.09 during speech, smooth 1.0s fade-out at end)
  const bedVolume = (f: number): number => {
    const fadeOutStart = Math.max(0, totalFrames - 30);
    const fadeMultiplier =
      f >= fadeOutStart
        ? interpolate(f, [fadeOutStart, totalFrames], [1, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })
        : 1;
    return 0.09 * fadeMultiplier;
  };

  return (
    <AbsoluteFill>
      {/* ONE continuous living backdrop morphing smoothly across the entire video */}
      <EditorialBackdrop
        canvasTheme={activeTheme}
        beats={backdropBeats}
      />

      {/* Layer 1 (Continuous Mode): Single uninterrupted voiceover track */}
      {continuousMode && fullTrackAudioFile && (
        <Audio src={staticFile(fullTrackAudioFile)} volume={1.0} />
      )}

      {/* Layer 2: Warm ducked ambient music bed */}
      {musicEnabled && (
        <Audio src={staticFile(musicBedFile)} loop volume={bedVolume} />
      )}

      {/* Layer 3: Sparse, tasteful accent SFX ONLY on explicit pop/chime cues (zero whoosh spam) */}
      {sfxEnabled &&
        spans.map((span) => {
          const sfx = resolveSparseAccentSfx(span.scene);
          if (!sfx || span.startFrame >= totalFrames) return null;
          const dur = Math.max(1, Math.min(30, totalFrames - span.startFrame));
          return (
            <Sequence
              key={`sfx-${span.id}`}
              from={span.startFrame}
              durationInFrames={dur}
              name={`sfx-${sfx.file}-${span.id}`}
            >
              <Audio
                src={staticFile(`audio-fx/${sfx.file}.wav`)}
                volume={sfx.volume}
              />
            </Sequence>
          );
        })}

      {/* Continuous visual beats gliding seamlessly over the unified backdrop */}
      {spans.map((span, idx) => {
        const theme =
          backdropBeats[idx]?.theme ??
          resolveCanvasTheme(span.scene.canvas, span.scene.accent, idx);
        const perSceneAudioFile = continuousMode
          ? undefined
          : timing?.scenes?.[span.scene.id]?.audioFile;

        return (
          <Sequence
            key={span.id}
            from={span.startFrame}
            durationInFrames={span.durationFrames}
            name={`${idx + 1}. ${span.scene.type} (${span.id})`}
          >
            <BeatStageOverlay
              scene={span.scene}
              sceneIndex={idx}
              durationFrames={span.durationFrames}
              isFirst={idx === 0}
              isLast={idx === spans.length - 1}
              canvasTheme={theme}
              wordTimings={span.words}
              perSceneAudioFile={perSceneAudioFile}
            />
          </Sequence>
        );
      })}

      {/* Sleek single continuous progress hairline + floating UNPRINTA₿LE pill */}
      <TopChrome
        bridge={short.bridge}
        totalFrames={totalFrames}
        canvasTheme={activeTheme}
      />
    </AbsoluteFill>
  );
};
