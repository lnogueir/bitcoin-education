import type {
  Scene,
  ShortScript,
  TimingManifest,
  WordTiming,
} from "../schema/episode";

export const DEFAULT_FPS = 30;
export const BREATH_PAD_SEC = 0.22;
export const SCENE_TRANSITION_FRAMES = 12;
export const HALF_TRANSITION_FRAMES = SCENE_TRANSITION_FRAMES / 2;
export const DEFAULT_WPM = 170;

export interface CaptionChunk {
  words: WordTiming[];
  startSec: number;
  endSec: number;
}

export interface SceneTimelineSpan {
  scene: Scene;
  id: string;
  index: number;
  startFrame: number;
  /** Total `<TransitionSeries.Sequence>` duration */
  durationFrames: number;
  /** Pure spoken scene duration in frames (voiceover + captions length) */
  spokenFrames: number;
  /** Local frame offset before voiceover/captions start inside this sequence */
  audioOffsetFrames: number;
  endFrame: number;
  words: WordTiming[];
}

export function isContinuousTrackTiming(
  timing?: TimingManifest | null
): boolean {
  return Boolean(timing?.fullTrackAudioFile);
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

export function estimateSpeakingDurationSec(
  narration: string,
  wpm = DEFAULT_WPM,
  padSec = BREATH_PAD_SEC
): number {
  const words = countWords(narration);
  if (words === 0) return Math.max(1, padSec);
  const rawSec = (words / wpm) * 60;
  return Number((rawSec + padSec).toFixed(2));
}

function getWordWeight(word: string): number {
  const cleanLength = word.replace(/[^a-zA-Z0-9\u00C0-\u024F]/g, "").length;
  let weight = Math.max(2, cleanLength) + 1.2;

  if (/[.!?]["'”’]?$/.test(word)) {
    weight += 3.8;
  } else if (/[,;:—–-]["'”’]?$/.test(word)) {
    weight += 1.9;
  }

  return weight;
}

/**
 * Estimates per-word start/end timestamps across a spoken duration using
 * character length + punctuation pause weights so captions track speech tightly.
 */
export function estimateWordTimings(
  narration: string,
  durationSec: number,
  padEndSec = BREATH_PAD_SEC
): WordTiming[] {
  const words = narration
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0);

  if (words.length === 0 || durationSec <= 0) {
    return [];
  }

  const effectivePad = Math.min(padEndSec, durationSec * 0.16);
  const speakDuration = Math.max(0.25, durationSec - effectivePad);
  const weights = words.map(getWordWeight);
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);

  let cursor = 0;
  return words.map((word, idx) => {
    const share = (weights[idx] ?? 1) / totalWeight;
    const wordDur = share * speakDuration;
    const startSec = Number(cursor.toFixed(3));
    const endSec = Number(Math.min(durationSec, cursor + wordDur).toFixed(3));
    cursor += wordDur;
    return { word, startSec, endSec };
  });
}

/**
 * Groups word timings into punchy 2-4 word viral pop caption chunks so large
 * frameless subtitles stay crisp and centered without wrapping awkwardly.
 */
export function chunkWordTimings(
  wordTimings: WordTiming[],
  maxWordsPerChunk = 3,
  maxCharsPerChunk = 20
): CaptionChunk[] {
  if (wordTimings.length === 0) return [];

  const chunks: CaptionChunk[] = [];
  let current: WordTiming[] = [];
  let currentChars = 0;

  const flush = () => {
    if (current.length === 0) return;
    const first = current[0];
    const last = current[current.length - 1];
    if (first && last) {
      chunks.push({
        words: current,
        startSec: first.startSec,
        endSec: last.endSec,
      });
    }
    current = [];
    currentChars = 0;
  };

  for (const wt of wordTimings) {
    const nextChars =
      currentChars + (current.length > 0 ? 1 : 0) + wt.word.length;
    const exceedsLimits =
      current.length >= maxWordsPerChunk ||
      (current.length >= 2 && nextChars > maxCharsPerChunk);

    if (exceedsLimits) {
      flush();
    }

    current.push(wt);
    currentChars += (current.length > 1 ? 1 : 0) + wt.word.length;

    const endsSentence = /[.!?]["'”’]?$/.test(wt.word);
    if (endsSentence && current.length >= 1) {
      flush();
    }
  }

  flush();
  return chunks;
}

export function getSceneDurationSec(
  scene: Scene,
  timing?: TimingManifest | null
): number {
  const manifestScene = timing?.scenes?.[scene.id];
  if (manifestScene) {
    if (
      manifestScene.startSec !== undefined &&
      manifestScene.endSec !== undefined &&
      manifestScene.endSec > manifestScene.startSec
    ) {
      return Number((manifestScene.endSec - manifestScene.startSec).toFixed(3));
    }
    if (manifestScene.durationSec > 0) {
      return manifestScene.durationSec;
    }
  }
  return scene.durationSec;
}

/**
 * Returns local frame offset before a scene's captions/audio start:
 * - Legacy per-scene mode (`isContinuousTrack = false`): `SCENE_TRANSITION_FRAMES` for `sceneIndex > 0`
 *   so per-scene audio tracks never overlap across transitions.
 * - Continuous single-track mode (`isContinuousTrack = true`): `HALF_TRANSITION_FRAMES` for `sceneIndex > 0`
 *   so transitions center symmetrically across each spoken boundary with 0ms caption drift!
 */
export function getSceneAudioOffsetFrames(
  sceneIndex: number,
  isContinuousTrack = false
): number {
  if (sceneIndex <= 0) return 0;
  return isContinuousTrack ? HALF_TRANSITION_FRAMES : SCENE_TRANSITION_FRAMES;
}

export function getSceneSpokenFrames(
  scene: Scene,
  timing?: TimingManifest | null,
  fps = DEFAULT_FPS
): number {
  const sec = getSceneDurationSec(scene, timing);
  const minFrames = Math.max(
    Math.round(fps * 1.0),
    SCENE_TRANSITION_FRAMES * 2 + 4
  );
  return Math.max(minFrames, Math.round(sec * fps));
}

export function getSceneDurationFrames(
  scene: Scene,
  timing?: TimingManifest | null,
  fps = DEFAULT_FPS,
  sceneIndex = 0,
  totalScenes = 2
): number {
  const spoken = getSceneSpokenFrames(scene, timing, fps);
  if (isContinuousTrackTiming(timing)) {
    if (totalScenes <= 1) return spoken;
    const isFirst = sceneIndex === 0;
    const isLast = sceneIndex === totalScenes - 1;
    return (
      spoken +
      (isFirst || isLast ? HALF_TRANSITION_FRAMES : SCENE_TRANSITION_FRAMES)
    );
  }
  return spoken + getSceneAudioOffsetFrames(sceneIndex, false);
}

export function getSceneWordTimings(
  scene: Scene,
  timing?: TimingManifest | null
): WordTiming[] {
  const manifestScene = timing?.scenes?.[scene.id];
  if (manifestScene && manifestScene.wordTimings.length > 0) {
    return manifestScene.wordTimings;
  }
  return estimateWordTimings(
    scene.narration,
    getSceneDurationSec(scene, timing)
  );
}

/**
 * Computes frame-accurate `<TransitionSeries>` timeline spans for both:
 * 1. **Continuous single-track mode** (`timing.fullTrackAudioFile` present):
 *    Visual crossfades (`SCENE_TRANSITION_FRAMES = 12`) center symmetrically across
 *    exact continuous audio slice boundaries (`[F_i - 6, F_i + 6]`) so ONE uninterrupted
 *    audio track plays end-to-end with 0ms caption drift.
 * 2. **Legacy per-scene audio mode**:
 *    Non-first scenes reserve `SCENE_TRANSITION_FRAMES` before speaking so per-scene
 *    audio clips never overlap.
 */
export function getSceneTimelineSpans(
  short: ShortScript,
  timing?: TimingManifest | null,
  fps = DEFAULT_FPS
): SceneTimelineSpan[] {
  const count = short.scenes.length;
  if (count === 0) return [];

  if (isContinuousTrackTiming(timing)) {
    // Compute exact global frame boundaries [F_0, F_1, ..., F_N] from slice start/end (no cumulative rounding drift)
    const boundaries: number[] = [0];
    let accumSec = 0;

    for (let i = 0; i < count; i++) {
      const scene = short.scenes[i]!;
      const manifestScene = timing?.scenes?.[scene.id];
      const nextScene = short.scenes[i + 1];
      const nextManifest = nextScene ? timing?.scenes?.[nextScene.id] : undefined;

      if (nextManifest?.startSec !== undefined && nextManifest.startSec > accumSec) {
        accumSec = nextManifest.startSec;
      } else if (
        manifestScene?.endSec !== undefined &&
        manifestScene.endSec > accumSec
      ) {
        accumSec = manifestScene.endSec;
      } else {
        accumSec += getSceneDurationSec(scene, timing);
      }

      const prevBoundary = boundaries[i] ?? 0;
      const minBoundary = prevBoundary + SCENE_TRANSITION_FRAMES + 4;
      boundaries.push(Math.max(minBoundary, Math.round(accumSec * fps)));
    }

    return short.scenes.map((scene, index) => {
      const globalStart = boundaries[index] ?? 0;
      const globalEnd = boundaries[index + 1] ?? globalStart + fps;
      const spokenFrames = Math.max(
        SCENE_TRANSITION_FRAMES + 4,
        globalEnd - globalStart
      );

      if (count === 1) {
        return {
          scene,
          id: scene.id,
          index,
          startFrame: 0,
          durationFrames: spokenFrames,
          spokenFrames,
          audioOffsetFrames: 0,
          endFrame: spokenFrames,
          words: getSceneWordTimings(scene, timing),
        };
      }

      const isFirst = index === 0;
      const isLast = index === count - 1;
      const audioOffsetFrames = isFirst ? 0 : HALF_TRANSITION_FRAMES;
      const durationFrames =
        spokenFrames +
        (isFirst || isLast ? HALF_TRANSITION_FRAMES : SCENE_TRANSITION_FRAMES);
      const startFrame = isFirst ? 0 : globalStart - HALF_TRANSITION_FRAMES;
      const endFrame = startFrame + durationFrames;

      return {
        scene,
        id: scene.id,
        index,
        startFrame,
        durationFrames,
        spokenFrames,
        audioOffsetFrames,
        endFrame,
        words: getSceneWordTimings(scene, timing),
      };
    });
  }

  // Legacy per-scene audio mode
  let cursor = 0;
  return short.scenes.map((scene, index) => {
    const spokenFrames = getSceneSpokenFrames(scene, timing, fps);
    const audioOffsetFrames = getSceneAudioOffsetFrames(index, false);
    const durationFrames = spokenFrames + audioOffsetFrames;
    const startFrame = cursor;
    const endFrame = startFrame + durationFrames;
    const words = getSceneWordTimings(scene, timing);

    const isLast = index === count - 1;
    cursor = isLast
      ? endFrame
      : Math.max(startFrame + 1, endFrame - SCENE_TRANSITION_FRAMES);

    return {
      scene,
      id: scene.id,
      index,
      startFrame,
      durationFrames,
      spokenFrames,
      audioOffsetFrames,
      endFrame,
      words,
    };
  });
}

export function getTotalDurationFrames(
  short: ShortScript,
  timing?: TimingManifest | null,
  fps = DEFAULT_FPS
): number {
  const spans = getSceneTimelineSpans(short, timing, fps);
  if (spans.length === 0) return 1;
  const sumSequenceFrames = spans.reduce(
    (sum, span) => sum + span.durationFrames,
    0
  );
  const totalOverlap = Math.max(0, spans.length - 1) * SCENE_TRANSITION_FRAMES;
  return Math.max(1, sumSequenceFrames - totalOverlap);
}

export function sanitizeCompositionId(raw: string): string {
  const cleaned = raw
    .replace(/[^a-zA-Z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned || "Short";
}
