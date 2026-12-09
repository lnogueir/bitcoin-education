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
  /** Beat duration in frames on the continuous canvas */
  durationFrames: number;
  /** Pure spoken beat duration in frames (matches durationFrames on continuous canvas) */
  spokenFrames: number;
  /** Local frame offset before voiceover/captions start (0 on continuous canvas) */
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
 * On the continuous cinema canvas (no slide-wipe overlap compression), every beat
 * starts speaking immediately at local frame `0` with zero overlap against adjacent beats.
 */
export function getSceneAudioOffsetFrames(
  _sceneIndex = 0,
  _isContinuousTrack = false
): number {
  return 0;
}

export function getSceneSpokenFrames(
  scene: Scene,
  timing?: TimingManifest | null,
  fps = DEFAULT_FPS
): number {
  const sec = getSceneDurationSec(scene, timing);
  const minFrames = Math.max(Math.round(fps * 1.0), SCENE_TRANSITION_FRAMES * 2);
  return Math.max(minFrames, Math.round(sec * fps));
}

export function getSceneDurationFrames(
  scene: Scene,
  timing?: TimingManifest | null,
  fps = DEFAULT_FPS,
  _sceneIndex = 0,
  _totalScenes = 1
): number {
  return getSceneSpokenFrames(scene, timing, fps);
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
 * Computes frame-accurate sequential beat spans `[F_i, F_{i+1})` on ONE continuous
 * living canvas for both continuous single-track narration and legacy per-scene audio.
 * Uses boundary rounding in continuous mode so captions lock with 0ms cumulative drift.
 */
export function getSceneTimelineSpans(
  short: ShortScript,
  timing?: TimingManifest | null,
  fps = DEFAULT_FPS
): SceneTimelineSpan[] {
  const count = short.scenes.length;
  if (count === 0) return [];

  if (isContinuousTrackTiming(timing)) {
    const boundaries: number[] = [0];
    let accumSec = 0;

    for (let i = 0; i < count; i++) {
      const scene = short.scenes[i]!;
      const manifestScene = timing?.scenes?.[scene.id];
      const nextScene = short.scenes[i + 1];
      const nextManifest = nextScene ? timing?.scenes?.[nextScene.id] : undefined;

      if (
        nextManifest?.startSec !== undefined &&
        nextManifest.startSec > accumSec
      ) {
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
      const startFrame = boundaries[index] ?? 0;
      const endFrame = boundaries[index + 1] ?? startFrame + fps;
      const durationFrames = Math.max(1, endFrame - startFrame);

      return {
        scene,
        id: scene.id,
        index,
        startFrame,
        durationFrames,
        spokenFrames: durationFrames,
        audioOffsetFrames: 0,
        endFrame,
        words: getSceneWordTimings(scene, timing),
      };
    });
  }

  // Legacy per-scene audio mode: clean sequential beats, zero overlap
  let cursor = 0;
  return short.scenes.map((scene, index) => {
    const durationFrames = getSceneSpokenFrames(scene, timing, fps);
    const startFrame = cursor;
    const endFrame = startFrame + durationFrames;
    cursor = endFrame;

    return {
      scene,
      id: scene.id,
      index,
      startFrame,
      durationFrames,
      spokenFrames: durationFrames,
      audioOffsetFrames: 0,
      endFrame,
      words: getSceneWordTimings(scene, timing),
    };
  });
}

export function getTotalDurationFrames(
  short: ShortScript,
  timing?: TimingManifest | null,
  fps = DEFAULT_FPS
): number {
  const spans = getSceneTimelineSpans(short, timing, fps);
  const last = spans[spans.length - 1];
  return Math.max(1, last?.endFrame ?? 1);
}

export function sanitizeCompositionId(raw: string): string {
  const cleaned = raw
    .replace(/[^a-zA-Z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned || "Short";
}
