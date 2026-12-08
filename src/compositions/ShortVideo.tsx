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
import type { Scene, ShortScript, TimingManifest } from "../schema/episode";
import {
  SCENE_TRANSITION_FRAMES,
  getSceneDurationFrames,
  getSceneWordTimings,
} from "../lib/timing";
import { EditorialBackdrop } from "../components/EditorialBackdrop";
import { TopChrome } from "../components/TopChrome";
import { KineticCaptions } from "../components/KineticCaptions";
import { SceneRenderer } from "../components/scenes/SceneRenderer";

export interface ShortVideoProps {
  short: ShortScript;
  timing?: TimingManifest | null;
}

const SceneFrameContainer: React.FC<{
  scene: Scene;
  timing?: TimingManifest | null;
  durationFrames: number;
  isFirst: boolean;
  isLast: boolean;
}> = ({ scene, timing, durationFrames, isFirst, isLast }) => {
  const frame = useCurrentFrame();
  const wordTimings = useMemo(
    () => getSceneWordTimings(scene, timing),
    [scene, timing]
  );

  const fadeIn = isFirst
    ? 1
    : interpolate(frame, [0, SCENE_TRANSITION_FRAMES], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });

  const fadeOut = isLast
    ? 1
    : interpolate(
        frame,
        [Math.max(0, durationFrames - SCENE_TRANSITION_FRAMES), durationFrames],
        [1, 0],
        {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }
      );

  const opacity = Math.min(fadeIn, fadeOut);
  const audioFile = timing?.scenes?.[scene.id]?.audioFile;

  return (
    <AbsoluteFill style={{ opacity }}>
      {audioFile && <Audio src={staticFile(audioFile)} />}
      <SceneRenderer scene={scene} />
      <KineticCaptions wordTimings={wordTimings} accent={scene.accent} />
    </AbsoluteFill>
  );
};

export const ShortVideo: React.FC<ShortVideoProps> = ({ short, timing }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const timeline = useMemo(() => {
    let cursor = 0;
    return short.scenes.map((scene) => {
      const durationFrames = getSceneDurationFrames(scene, timing, fps);
      const entry = {
        scene,
        id: scene.id,
        startFrame: cursor,
        durationFrames,
      };
      cursor += durationFrames;
      return entry;
    });
  }, [short.scenes, timing, fps]);

  const activeEntry =
    timeline.find(
      (entry) =>
        frame >= entry.startFrame &&
        frame < entry.startFrame + entry.durationFrames
    ) ?? timeline[timeline.length - 1];

  return (
    <AbsoluteFill>
      <EditorialBackdrop accent={activeEntry?.scene.accent ?? "gold"} />

      {timeline.map((entry, idx) => (
        <Sequence
          key={entry.id}
          from={entry.startFrame}
          durationInFrames={entry.durationFrames}
          name={`${idx + 1}. ${entry.scene.type} (${entry.id})`}
        >
          <SceneFrameContainer
            scene={entry.scene}
            timing={timing}
            durationFrames={entry.durationFrames}
            isFirst={idx === 0}
            isLast={idx === timeline.length - 1}
          />
        </Sequence>
      ))}

      <TopChrome
        series={short.series}
        bridge={short.bridge}
        scenes={timeline.map(({ id, startFrame, durationFrames }) => ({
          id,
          startFrame,
          durationFrames,
        }))}
      />
    </AbsoluteFill>
  );
};
