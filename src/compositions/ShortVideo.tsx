import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { TransitionSeries, springTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import type {
  Scene,
  ShortScript,
  TimingManifest,
  WordTiming,
} from "../schema/episode";
import {
  HALF_TRANSITION_FRAMES,
  SCENE_TRANSITION_FRAMES,
  getSceneTimelineSpans,
  getTotalDurationFrames,
  isContinuousTrackTiming,
} from "../lib/timing";
import { resolveCanvasTheme, type CanvasTheme } from "../lib/theme";
import { EditorialBackdrop } from "../components/EditorialBackdrop";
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

type ResolvedSfxFile = "pop" | "whoosh" | "tick" | "chime" | null;

function resolveSceneSfxCue(scene: Scene): ResolvedSfxFile {
  const cue = scene.sfx ?? "auto";
  if (cue === "none") return null;
  if (cue !== "auto") return cue;

  switch (scene.type) {
    case "punch-beat":
    case "title-card":
    case "split-compare":
      return "pop";
    case "stat-reveal":
    case "timeline":
    case "diagram-flow":
      return "tick";
    case "quote-moment":
    case "call-to-action":
      return "chime";
  }
}

const SceneStageSlide: React.FC<{
  scene: Scene;
  sceneIndex: number;
  durationFrames: number;
  spokenFrames: number;
  audioOffsetFrames: number;
  canvasTheme: CanvasTheme;
  wordTimings: WordTiming[];
  perSceneAudioFile?: string;
}> = ({
  scene,
  sceneIndex,
  durationFrames,
  spokenFrames,
  audioOffsetFrames,
  canvasTheme,
  wordTimings,
  perSceneAudioFile,
}) => {
  const frame = useCurrentFrame();

  // Silky editorial camera push-in (1.0 -> 1.03) with no jumpy entry jolt
  const pushScale = interpolate(
    frame,
    [0, Math.max(1, durationFrames)],
    [1.0, 1.03],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  return (
    <AbsoluteFill>
      <EditorialBackdrop
        canvasTheme={canvasTheme}
        accent={scene.accent}
        sceneIndex={sceneIndex}
      />

      {/* Legacy per-scene voiceover (skipped automatically in continuous single-track mode) */}
      {perSceneAudioFile && (
        <Sequence
          from={audioOffsetFrames}
          durationInFrames={spokenFrames}
          name={`voice-${scene.id}`}
        >
          <Audio src={staticFile(perSceneAudioFile)} volume={1.0} />
        </Sequence>
      )}

      {/* Smooth living camera stage wrapper */}
      <AbsoluteFill
        style={{
          transform: `scale(${pushScale})`,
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

      {/* Frameless pop captions frame-locked to exact spoken start */}
      <Sequence
        from={audioOffsetFrames}
        durationInFrames={spokenFrames}
        name={`captions-${scene.id}`}
      >
        <KineticCaptions wordTimings={wordTimings} canvasTheme={canvasTheme} />
      </Sequence>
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

  const themes = useMemo(
    () =>
      spans.map((span) =>
        resolveCanvasTheme(span.scene.canvas, span.scene.accent, span.index)
      ),
    [spans]
  );

  // Active scene theme for TopChrome switches cleanly at the 50% transition midpoint
  let activeIdx = 0;
  for (let i = 0; i < spans.length; i++) {
    const s = spans[i];
    if (s && frame >= s.startFrame + (i > 0 ? HALF_TRANSITION_FRAMES : 0)) {
      activeIdx = i;
    }
  }
  const activeTheme =
    themes[Math.max(0, activeIdx)] ?? resolveCanvasTheme("light", "orange", 0);

  const transitionTiming = useMemo(
    () =>
      springTiming({
        config: { damping: 200 },
        durationInFrames: SCENE_TRANSITION_FRAMES,
      }),
    []
  );

  // Warm ambient bed: ducked to 0.09 during speech, gently swelling to 0.14 on transitions, 30f fade-out
  const bedVolume = (f: number): number => {
    const fadeOutStart = Math.max(0, totalFrames - 30);
    const fadeMultiplier =
      f >= fadeOutStart
        ? interpolate(f, [fadeOutStart, totalFrames], [1, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })
        : 1;

    const inTransition = spans.some(
      (s, idx) =>
        idx > 0 &&
        f >= s.startFrame &&
        f < s.startFrame + SCENE_TRANSITION_FRAMES + 4
    );

    const baseVol = inTransition ? 0.14 : 0.09;
    return baseVol * fadeMultiplier;
  };

  return (
    <AbsoluteFill>
      {/* Layer 1 (Continuous Mode): Single uninterrupted voiceover track from frame 0 to end */}
      {continuousMode && fullTrackAudioFile && (
        <Audio src={staticFile(fullTrackAudioFile)} volume={1.0} />
      )}

      {/* Layer 2: Warm ambient pulse music bed */}
      {musicEnabled && (
        <Audio src={staticFile(musicBedFile)} loop volume={bedVolume} />
      )}

      {/* Layer 3: Subtle transition air + gentle beat SFX cues (clamped to totalFrames) */}
      {sfxEnabled &&
        spans.map((span, idx) => {
          const beatCue = resolveSceneSfxCue(span.scene);
          const whooshFrom = span.startFrame;
          const whooshDur = Math.max(1, Math.min(24, totalFrames - whooshFrom));
          const beatFrom = Math.min(
            Math.max(0, totalFrames - 1),
            span.startFrame + span.audioOffsetFrames
          );
          const beatDur = Math.max(1, Math.min(30, totalFrames - beatFrom));

          return (
            <React.Fragment key={`sfx-${span.id}`}>
              {idx > 0 && whooshFrom < totalFrames && (
                <Sequence
                  from={whooshFrom}
                  durationInFrames={whooshDur}
                  name={`sfx-whoosh-${span.id}`}
                >
                  <Audio src={staticFile("audio-fx/whoosh.wav")} volume={0.11} />
                </Sequence>
              )}
              {beatCue &&
                !(idx > 0 && beatCue === "whoosh") &&
                beatFrom < totalFrames && (
                  <Sequence
                    from={beatFrom}
                    durationInFrames={beatDur}
                    name={`sfx-${beatCue}-${span.id}`}
                  >
                    <Audio
                      src={staticFile(`audio-fx/${beatCue}.wav`)}
                      volume={0.16}
                    />
                  </Sequence>
                )}
            </React.Fragment>
          );
        })}

      {/* Smooth TransitionSeries: alternating gentle fade() and smooth slide(from-right) */}
      <TransitionSeries>
        {spans.map((span, idx) => {
          const theme =
            themes[idx] ??
            resolveCanvasTheme(span.scene.canvas, span.scene.accent, idx);
          const perSceneAudioFile = continuousMode
            ? undefined
            : timing?.scenes?.[span.scene.id]?.audioFile;
          const isLast = idx === spans.length - 1;
          const useFade = idx % 2 === 0;

          return (
            <React.Fragment key={span.id}>
              <TransitionSeries.Sequence
                durationInFrames={span.durationFrames}
                name={`${idx + 1}. ${span.scene.type} (${span.id})`}
              >
                <SceneStageSlide
                  scene={span.scene}
                  sceneIndex={idx}
                  durationFrames={span.durationFrames}
                  spokenFrames={span.spokenFrames}
                  audioOffsetFrames={span.audioOffsetFrames}
                  canvasTheme={theme}
                  wordTimings={span.words}
                  perSceneAudioFile={perSceneAudioFile}
                />
              </TransitionSeries.Sequence>

              {!isLast && useFade && (
                <TransitionSeries.Transition
                  presentation={fade()}
                  timing={transitionTiming}
                />
              )}
              {!isLast && !useFade && (
                <TransitionSeries.Transition
                  presentation={slide({ direction: "from-right" })}
                  timing={transitionTiming}
                />
              )}
            </React.Fragment>
          );
        })}
      </TransitionSeries>

      {/* Top segmented progress chrome */}
      <TopChrome
        series={short.series}
        bridge={short.bridge}
        canvasTheme={activeTheme}
        scenes={spans.map(({ id, startFrame, durationFrames }) => ({
          id,
          startFrame,
          durationFrames,
        }))}
      />
    </AbsoluteFill>
  );
};
