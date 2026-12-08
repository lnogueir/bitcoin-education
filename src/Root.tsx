import "./lib/fonts";
import React from "react";
import {
  Composition,
  Folder,
  Still,
  type CalculateMetadataFunction,
} from "remotion";
import { ShortVideo, type ShortVideoProps } from "./compositions/ShortVideo";
import {
  ThumbnailStill,
  type ThumbnailStillProps,
} from "./compositions/ThumbnailStill";
import { DEMO_SHORT } from "./lib/demoShort";
import {
  DEFAULT_FPS,
  getTotalDurationFrames,
  sanitizeCompositionId,
} from "./lib/timing";
import { REGISTERED_SHORTS } from "./generated/shorts-registry";

type ShortCompositionProps = Record<string, unknown> & ShortVideoProps;
type ThumbCompositionProps = Record<string, unknown> & ThumbnailStillProps;

const calculateShortMetadata: CalculateMetadataFunction<
  ShortCompositionProps
> = ({ props }) => {
  const fps = props.timing?.fps ?? DEFAULT_FPS;
  const durationInFrames = getTotalDurationFrames(
    props.short,
    props.timing,
    fps
  );
  return {
    durationInFrames: Math.max(30, durationInFrames),
    fps,
  };
};

const ShortVideoEntry: React.FC<ShortCompositionProps> = (props) => (
  <ShortVideo
    short={props.short}
    timing={props.timing}
    audioFx={props.audioFx}
  />
);

const ThumbnailEntry: React.FC<ThumbCompositionProps> = (props) => (
  <ThumbnailStill short={props.short} />
);

export const RemotionRoot: React.FC = () => {
  const defaultEntry = REGISTERED_SHORTS[0];
  const defaultShort = defaultEntry?.short ?? DEMO_SHORT;
  const defaultTiming = defaultEntry?.timing ?? null;
  const defaultDuration = getTotalDurationFrames(
    defaultShort,
    defaultTiming,
    DEFAULT_FPS
  );

  return (
    <>
      {/* Primary programmatic render targets (accept dynamic inputProps via CLI) */}
      <Composition
        id="ShortVertical"
        component={ShortVideoEntry}
        durationInFrames={defaultDuration}
        fps={DEFAULT_FPS}
        width={1080}
        height={1920}
        defaultProps={{
          short: defaultShort,
          timing: defaultTiming,
        }}
        calculateMetadata={calculateShortMetadata}
      />

      <Composition
        id="ShortLandscape"
        component={ShortVideoEntry}
        durationInFrames={defaultDuration}
        fps={DEFAULT_FPS}
        width={1920}
        height={1080}
        defaultProps={{
          short: defaultShort,
          timing: defaultTiming,
        }}
        calculateMetadata={calculateShortMetadata}
      />

      <Still
        id="ThumbnailStill"
        component={ThumbnailEntry}
        width={1080}
        height={1920}
        defaultProps={{
          short: defaultShort,
        }}
      />

      {/* Library folder auto-populated from content/episodes/<episode>/shorts/<id>.json */}
      {REGISTERED_SHORTS.length > 0 && (
        <Folder name="Library">
          {REGISTERED_SHORTS.map((entry) => {
            const baseId = sanitizeCompositionId(entry.compositionKey);
            const dur = getTotalDurationFrames(
              entry.short,
              entry.timing,
              entry.timing?.fps ?? DEFAULT_FPS
            );
            return (
              <React.Fragment key={entry.compositionKey}>
                <Composition
                  id={`${baseId}-9x16`}
                  component={ShortVideoEntry}
                  durationInFrames={dur}
                  fps={entry.timing?.fps ?? DEFAULT_FPS}
                  width={1080}
                  height={1920}
                  defaultProps={{
                    short: entry.short,
                    timing: entry.timing,
                  }}
                  calculateMetadata={calculateShortMetadata}
                />
                <Composition
                  id={`${baseId}-16x9`}
                  component={ShortVideoEntry}
                  durationInFrames={dur}
                  fps={entry.timing?.fps ?? DEFAULT_FPS}
                  width={1920}
                  height={1080}
                  defaultProps={{
                    short: entry.short,
                    timing: entry.timing,
                  }}
                  calculateMetadata={calculateShortMetadata}
                />
              </React.Fragment>
            );
          })}
        </Folder>
      )}
    </>
  );
};
