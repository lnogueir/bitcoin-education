import type { Scene, ShortScript, TimingManifest, WordTiming } from "../schema/episode";

export const DEFAULT_FPS = 30;
export const BREATH_PAD_SEC = 0.35;
export const SCENE_TRANSITION_FRAMES = 8;

export interface CaptionChunk {
  words: WordTiming[];
  startSec: number;
  endSec: number;
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

export function estimateSpeakingDurationSec(
  narration: string,
  wpm = 155,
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
    weight += 4.5;
  } else if (/[,;:—–-]["'”’]?$/.test(word)) {
    weight += 2.2;
  }

  return weight;
}

/**
 * Estimates per-word start/end timestamps across a spoken duration using
 * character length + punctuation pause weights so captions track speech naturally.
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

  const effectivePad = Math.min(padEndSec, durationSec * 0.2);
  const speakDuration = Math.max(0.25, durationSec - effectivePad);
  const weights = words.map(getWordWeight);
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);

  let cursor = 0;
  return words.map((word, idx) => {
    const share = (weights[idx] ?? 1) / totalWeight;
    const wordDur = share * speakDuration;
    const startSec = Number(cursor.toFixed(3));
    const endSec = Number(
      Math.min(durationSec, cursor + wordDur).toFixed(3)
    );
    cursor += wordDur;
    return { word, startSec, endSec };
  });
}

/**
 * Groups word timings into tidy 4-6 word caption chunks that fit cleanly inside
 * safe zones without crowding visual diagrams.
 */
export function chunkWordTimings(
  wordTimings: WordTiming[],
  maxWordsPerChunk = 5,
  maxCharsPerChunk = 34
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
    const nextChars = currentChars + (current.length > 0 ? 1 : 0) + wt.word.length;
    const exceedsLimits =
      current.length >= maxWordsPerChunk ||
      (current.length >= 2 && nextChars > maxCharsPerChunk);

    if (exceedsLimits) {
      flush();
    }

    current.push(wt);
    currentChars += (current.length > 1 ? 1 : 0) + wt.word.length;

    const endsSentence = /[.!?]["'”’]?$/.test(wt.word);
    if (endsSentence && current.length >= 2) {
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
  if (manifestScene && manifestScene.durationSec > 0) {
    return manifestScene.durationSec;
  }
  return scene.durationSec;
}

export function getSceneDurationFrames(
  scene: Scene,
  timing?: TimingManifest | null,
  fps = DEFAULT_FPS
): number {
  const sec = getSceneDurationSec(scene, timing);
  return Math.max(Math.round(fps * 1.0), Math.round(sec * fps));
}

export function getTotalDurationFrames(
  short: ShortScript,
  timing?: TimingManifest | null,
  fps = DEFAULT_FPS
): number {
  return short.scenes.reduce(
    (sum, scene) => sum + getSceneDurationFrames(scene, timing, fps),
    0
  );
}

export function getSceneWordTimings(
  scene: Scene,
  timing?: TimingManifest | null
): WordTiming[] {
  const manifestScene = timing?.scenes?.[scene.id];
  if (manifestScene && manifestScene.wordTimings.length > 0) {
    return manifestScene.wordTimings;
  }
  return estimateWordTimings(scene.narration, getSceneDurationSec(scene, timing));
}

export function sanitizeCompositionId(raw: string): string {
  const cleaned = raw
    .replace(/[^a-zA-Z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned || "Short";
}
