import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  TimingManifestSchema,
  type Scene,
  type SceneTiming,
  type TimingManifest,
  type TimingProvider,
  type WordTiming,
} from "../src/schema/episode";
import {
  BREATH_PAD_SEC,
  DEFAULT_FPS,
  countWords,
  estimateSpeakingDurationSec,
  estimateWordTimings,
} from "../src/lib/timing";
import {
  PROJECT_ROOT,
  PUBLIC_DIR,
  assertPathInside,
  assertSafeSlug,
  loadAllShorts,
  parseCliArgs,
  resolveShortTarget,
  type DiscoveredShort,
} from "./lib/content-loader";
import { loadDotEnv } from "./lib/env";
import {
  assertValidVoiceName,
  isEdgeTtsAvailable,
  masterVocalAudioWithFfmpeg,
  measureAudioDurationSec,
  resolveMacOsVoice,
  shiftWordTimings,
  synthesizeEdgeTts,
  synthesizeMacOsWav,
} from "./lib/audio-utils";
import { syncShortsRegistry } from "./sync-registry";

export const DEFAULT_SPEECH_RATE_WPM = 168;
export const FINAL_SCENE_TAIL_PAD_SEC = 0.4;

export type RequestedProvider =
  | "auto"
  | "edge-tts"
  | "macos-say"
  | "openai"
  | "elevenlabs";

export type VoiceSynthesisMode = "continuous" | "per-scene";

const VALID_PROVIDERS = new Set<RequestedProvider>([
  "auto",
  "edge-tts",
  "macos-say",
  "openai",
  "elevenlabs",
]);

export function parseRequestedProvider(raw: string): RequestedProvider {
  const normalized = raw.trim().toLowerCase();
  if (!VALID_PROVIDERS.has(normalized as RequestedProvider)) {
    throw new Error(
      `Invalid provider "${raw}". Allowed values: auto, edge-tts, macos-say, openai, elevenlabs.`
    );
  }
  return normalized as RequestedProvider;
}

export function parseSynthesisMode(raw: string): VoiceSynthesisMode {
  const normalized = raw.trim().toLowerCase();
  if (normalized !== "continuous" && normalized !== "per-scene") {
    throw new Error(
      `Invalid --mode "${raw}". Allowed values: continuous, per-scene.`
    );
  }
  return normalized;
}

export function parseRateWpm(raw: string | number, sourceLabel: string): number {
  const num = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(num) || num < 80 || num > 320) {
    throw new Error(
      `Invalid ${sourceLabel} "${String(raw)}". Must be a number between 80 and 320 WPM.`
    );
  }
  return num;
}

export interface GenerateVoiceOptions {
  provider?: RequestedProvider;
  voice?: string;
  rate?: number;
  locale?: string;
  mode?: VoiceSynthesisMode;
  force?: boolean;
}

const DEFAULT_OPENAI_VOICES: Record<string, string> = {
  en: "ash",
  es: "coral",
  pt: "coral",
  fr: "coral",
  de: "ash",
};

// Standard Neural voices emit 100% real millisecond WordBoundary timestamps in edge-tts
const DEFAULT_EDGE_TTS_VOICES: Record<string, string> = {
  en: "en-US-ChristopherNeural",
  es: "es-MX-JorgeNeural",
  pt: "pt-BR-AntonioNeural",
  "pt-br": "pt-BR-AntonioNeural",
  fr: "fr-FR-HenriNeural",
  de: "de-DE-ConradNeural",
};

interface SceneProsodyProfile {
  edgeExtraRatePct: number;
  edgePitchHz: number;
  openAiDirection: string;
  elevenStability: number;
  elevenStyle: number;
}

const BASE_OPENAI_INSTRUCTIONS =
  "Speak like a sharp, warm, friendly YouTube explainer host talking to a curious friend. Use a warm, natural, unhurried conversational rhythm — smooth phrasing between connected thoughts, lively natural emphasis on key words, crisp articulation, never choppy, monotone, or rushed.";

function getSceneProsody(sceneType: Scene["type"]): SceneProsodyProfile {
  switch (sceneType) {
    case "punch-beat":
    case "title-card":
      return {
        edgeExtraRatePct: 1,
        edgePitchHz: 1,
        openAiDirection:
          "Deliver this beat with warm curiosity and clear forward flow without rushing.",
        elevenStability: 0.45,
        elevenStyle: 0.36,
      };
    case "quote-moment":
      return {
        edgeExtraRatePct: -3,
        edgePitchHz: 0,
        openAiDirection:
          "Ease the tempo slightly with thoughtful warmth and steady weight on the key idea.",
        elevenStability: 0.62,
        elevenStyle: 0.25,
      };
    case "stat-reveal":
      return {
        edgeExtraRatePct: 0,
        edgePitchHz: 0,
        openAiDirection:
          "Land the numbers cleanly with calm clarity and natural emphasis.",
        elevenStability: 0.5,
        elevenStyle: 0.34,
      };
    case "call-to-action":
      return {
        edgeExtraRatePct: -1,
        edgePitchHz: 0,
        openAiDirection:
          "Close with warm, relaxed conversational energy and an inviting bridge into the next episode.",
        elevenStability: 0.52,
        elevenStyle: 0.32,
      };
    default:
      return {
        edgeExtraRatePct: 0,
        edgePitchHz: 0,
        openAiDirection:
          "Keep the explanation smooth, conversational, and naturally connected.",
        elevenStability: 0.52,
        elevenStyle: 0.3,
      };
  }
}

export function resolveEdgeTtsVoice(
  locale: string,
  explicitVoice?: string
): string {
  const trimmedExplicit = explicitVoice?.trim();
  if (trimmedExplicit) {
    return assertValidVoiceName(trimmedExplicit);
  }

  const envVoice = process.env.EDGE_TTS_VOICE?.trim();
  if (envVoice) {
    return assertValidVoiceName(envVoice);
  }

  const normalized = locale.trim().toLowerCase().replace(/_/g, "-");
  const baseLang = normalized.split("-")[0] ?? "en";
  return (
    DEFAULT_EDGE_TTS_VOICES[normalized] ??
    DEFAULT_EDGE_TTS_VOICES[baseLang] ??
    "en-US-ChristopherNeural"
  );
}

function resolveProvider(requested: RequestedProvider): TimingProvider {
  if (requested === "auto") {
    if (process.env.ELEVENLABS_API_KEY) return "elevenlabs";
    if (process.env.OPENAI_API_KEY) return "openai";
    if (isEdgeTtsAvailable()) return "edge-tts";
    if (process.platform === "darwin") return "macos-say";
    throw new Error(
      'No TTS provider available. Install free neural voiceover with "pip install edge-tts" (recommended), or set OPENAI_API_KEY / ELEVENLABS_API_KEY.'
    );
  }

  if (requested === "edge-tts" && !isEdgeTtsAvailable()) {
    throw new Error(
      'Provider "edge-tts" requested, but `edge-tts` was not found on PATH. Install it with: pip install edge-tts'
    );
  }

  if (requested === "macos-say" && process.platform !== "darwin") {
    throw new Error(
      'Provider "macos-say" is only available on macOS. Use --provider edge-tts, openai, or elevenlabs.'
    );
  }

  return requested;
}

export interface CharacterAlignment {
  characters: string[];
  character_start_times_seconds: number[];
  character_end_times_seconds: number[];
}

/**
 * Converts ElevenLabs character-level timestamps into word-level `WordTiming[]`.
 */
export function alignmentToWordTimings(
  alignment?: CharacterAlignment | null
): WordTiming[] {
  if (!alignment) return [];
  const {
    characters,
    character_start_times_seconds: starts,
    character_end_times_seconds: ends,
  } = alignment;
  if (
    !Array.isArray(characters) ||
    !Array.isArray(starts) ||
    !Array.isArray(ends)
  ) {
    return [];
  }

  const len = Math.min(characters.length, starts.length, ends.length);
  const words: WordTiming[] = [];
  let buf = "";
  let wordStart: number | null = null;
  let wordEnd = 0;

  const flush = () => {
    const trimmed = buf.trim();
    if (trimmed && wordStart !== null) {
      const startSec = Number(Math.max(0, wordStart).toFixed(3));
      const endSec = Number(Math.max(startSec + 0.015, wordEnd).toFixed(3));
      words.push({ word: trimmed, startSec, endSec });
    }
    buf = "";
    wordStart = null;
    wordEnd = 0;
  };

  for (let i = 0; i < len; i++) {
    const ch = characters[i] ?? "";
    const s = starts[i];
    const e = ends[i];
    if (/\s/.test(ch)) {
      flush();
      continue;
    }
    if (wordStart === null && typeof s === "number" && Number.isFinite(s)) {
      wordStart = s;
    }
    if (typeof e === "number" && Number.isFinite(e)) {
      wordEnd = e;
    } else if (typeof s === "number" && Number.isFinite(s)) {
      wordEnd = s + 0.04;
    }
    buf += ch;
  }
  flush();

  return words;
}

async function synthesizeOpenAiMp3(params: {
  text: string;
  voice: string;
  sceneType: Scene["type"];
  outputMp3Path: string;
}): Promise<void> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is required for provider=openai");
  }
  const model = process.env.OPENAI_TTS_MODEL ?? "gpt-4o-mini-tts";
  const prosody = getSceneProsody(params.sceneType);
  const instructions = `${BASE_OPENAI_INSTRUCTIONS} ${prosody.openAiDirection}`;

  const payload: Record<string, unknown> = {
    model,
    voice: params.voice,
    input: params.text,
    response_format: "mp3",
  };
  if (!model.startsWith("tts-1")) {
    payload.instructions = instructions;
  }

  const response = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    signal: AbortSignal.timeout(60_000),
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(
      `OpenAI TTS failed (${response.status}): ${errText.slice(0, 300)}`
    );
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  fs.mkdirSync(path.dirname(params.outputMp3Path), { recursive: true });
  fs.writeFileSync(params.outputMp3Path, buffer);
}

async function synthesizeElevenLabsMp3(params: {
  text: string;
  voiceId: string;
  sceneType: Scene["type"];
  outputMp3Path: string;
}): Promise<{ wordTimings?: WordTiming[] }> {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    throw new Error("ELEVENLABS_API_KEY is required for provider=elevenlabs");
  }
  const modelId = process.env.ELEVENLABS_MODEL_ID ?? "eleven_multilingual_v2";
  const prosody = getSceneProsody(params.sceneType);
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(params.voiceId)}/with-timestamps`;

  const response = await fetch(url, {
    method: "POST",
    signal: AbortSignal.timeout(60_000),
    headers: {
      "xi-api-key": apiKey,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      text: params.text,
      model_id: modelId,
      voice_settings: {
        stability: prosody.elevenStability,
        similarity_boost: 0.8,
        style: prosody.elevenStyle,
        use_speaker_boost: true,
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(
      `ElevenLabs TTS failed (${response.status}): ${errText.slice(0, 300)}`
    );
  }

  const data = (await response.json()) as {
    audio_base64?: string;
    alignment?: CharacterAlignment | null;
    normalized_alignment?: CharacterAlignment | null;
  };
  if (!data.audio_base64) {
    throw new Error("ElevenLabs /with-timestamps returned empty audio_base64");
  }

  const buffer = Buffer.from(data.audio_base64, "base64");
  fs.mkdirSync(path.dirname(params.outputMp3Path), { recursive: true });
  fs.writeFileSync(params.outputMp3Path, buffer);

  const wordTimings = alignmentToWordTimings(
    data.alignment ?? data.normalized_alignment
  );
  return wordTimings.length > 0 ? { wordTimings } : {};
}

export function normalizeNarrationKey(text: string): string {
  return text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
}

export function hasSufficientWordTimings(
  narration: string,
  wordTimings?: WordTiming[]
): boolean {
  if (!wordTimings || wordTimings.length === 0) return false;
  const minExpected = Math.max(1, Math.floor(countWords(narration) * 0.6));
  return wordTimings.length >= minExpected;
}

export interface AlignedSceneTiming {
  sceneId: string;
  startSec: number;
  endSec: number;
  durationSec: number;
  wordTimings: WordTiming[];
}

function normalizeToken(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "");
}

function extractNormalizedWords(narration: string): string[] {
  return narration
    .trim()
    .split(/\s+/)
    .map(normalizeToken)
    .filter((t) => t.length > 0);
}

/**
 * Aligns a single continuous track's real `WordBoundary` timings back to individual scenes.
 *
 * Uses sequential normalized-word matching with multi-token concatenation (handling
 * contractions like `don't`, hyphens like `twenty-one`, dollar amounts like `$1.05` / `$40`,
 * and expanded years like `1971`) plus lookahead boundary snapping and breath-midpoint cuts
 * so visuals transition cleanly at the exact midpoint of each natural spoken pause.
 */
export function alignContinuousWordTimingsToScenes(
  scenes: ReadonlyArray<Pick<Scene, "id" | "narration">>,
  wordTimings: ReadonlyArray<WordTiming>,
  totalAudioDurationSec: number,
  finalTailPadSec = FINAL_SCENE_TAIL_PAD_SEC
): AlignedSceneTiming[] {
  const sceneCount = scenes.length;
  if (sceneCount === 0) return [];

  const tokenCount = wordTimings.length;
  const lastWordEnd = tokenCount > 0 ? (wordTimings[tokenCount - 1]?.endSec ?? 0) : 0;
  const effectiveAudioEnd = Math.max(totalAudioDurationSec, lastWordEnd, 0.5);
  const finalEndSec = Number((effectiveAudioEnd + Math.max(0, finalTailPadSec)).toFixed(3));

  if (tokenCount === 0) {
    // Graceful proportional fallback if called with empty tokens
    const weights = scenes.map((s) => Math.max(1, countWords(s.narration)));
    const totalW = weights.reduce((a, b) => a + b, 0);
    let cursorSec = 0;
    return scenes.map((scene, idx) => {
      const isLast = idx === sceneCount - 1;
      const share = ((weights[idx] ?? 1) / totalW) * effectiveAudioEnd;
      const startSec = Number(cursorSec.toFixed(3));
      const endSec = isLast ? finalEndSec : Number((cursorSec + share).toFixed(3));
      cursorSec = endSec;
      const durationSec = Number(Math.max(0.25, endSec - startSec).toFixed(3));
      return {
        sceneId: scene.id,
        startSec,
        endSec,
        durationSec,
        wordTimings: estimateWordTimings(scene.narration, durationSec, isLast ? finalTailPadSec : 0),
      };
    });
  }

  const normTts = wordTimings.map((wt) => normalizeToken(wt.word));
  const sceneWordLists = scenes.map((s) => extractNormalizedWords(s.narration));

  /**
   * Checks if `target` matches 1, 2, or 3 consecutive normalized TTS tokens starting at `idx`
   * (skipping standalone symbol tokens like `$` whose normalized value is `""`).
   */
  const matchAt = (idx: number, target: string): number => {
    if (!target || idx < 0 || idx >= tokenCount) return 0;
    const t0 = normTts[idx] ?? "";
    if (t0 === target) return 1;

    if (idx + 1 < tokenCount) {
      const t1 = normTts[idx + 1] ?? "";
      if (t0 === "" && t1 === target) return 2;
      if (t0 + t1 === target) return 2;
    }

    if (idx + 2 < tokenCount) {
      const t1 = normTts[idx + 1] ?? "";
      const t2 = normTts[idx + 2] ?? "";
      if (t0 + t1 + t2 === target) return 3;
    }

    return 0;
  };

  // Compute exact token cut indices `cutTokens[i]` = start token of scene `i + 1`
  const cutTokens: number[] = [];
  let cursor = 0;
  const WORD_LOOKAHEAD = 8;
  const BOUNDARY_LOOKAHEAD = 12;

  for (let i = 0; i < sceneCount - 1; i++) {
    const prevCut = i > 0 ? (cutTokens[i - 1] ?? 0) : 0;
    const remainingScenesAfter = sceneCount - 1 - i;
    const maxCutIdx = Math.max(prevCut + 1, tokenCount - remainingScenesAfter);
    const curWords = sceneWordLists[i] ?? [];
    const nextWords = sceneWordLists[i + 1] ?? [];

    // Advance sequentially through every script word in scene `i`
    for (const sw of curWords) {
      const limit = Math.min(maxCutIdx, cursor + WORD_LOOKAHEAD);
      for (let probe = cursor; probe < limit; probe++) {
        const consumed = matchAt(probe, sw);
        if (consumed > 0 && probe + consumed <= maxCutIdx) {
          cursor = probe + consumed;
          break;
        }
      }
    }

    // Snap boundary cleanly to the start of scene `i + 1`
    const nextW0 = nextWords[0];
    const nextW1 = nextWords[1];
    const nextW2 = nextWords[2];
    let boundaryIdx = cursor;

    if (nextW0) {
      const c0Here = matchAt(cursor, nextW0);
      const exactHere =
        c0Here > 0 &&
        (!nextW1 ||
          matchAt(cursor + c0Here, nextW1) > 0 ||
          matchAt(cursor + c0Here + 1, nextW1) > 0);

      if (!exactHere) {
        let bestScore = -Infinity;
        let bestCandidate: number | null = null;
        const searchStart = Math.max(prevCut + 1, cursor - 4);
        const searchEnd = Math.min(maxCutIdx, cursor + BOUNDARY_LOOKAHEAD);

        for (let j = searchStart; j <= searchEnd; j++) {
          const c0 = matchAt(j, nextW0);
          if (c0 <= 0) continue;

          let score = 100 - Math.abs(j - cursor) * 2;
          const after0 = j + c0;
          const c1 = nextW1 ? matchAt(after0, nextW1) : 0;
          if (c1 > 0) {
            score += 80;
            if (nextW2 && matchAt(after0 + c1, nextW2) > 0) {
              score += 40;
            }
          } else if (nextW1 && matchAt(after0 + 1, nextW1) > 0) {
            score += 55;
          }

          if (j > 0) {
            const gapSec =
              (wordTimings[j]?.startSec ?? 0) -
              (wordTimings[j - 1]?.endSec ?? 0);
            if (gapSec >= 0.12) {
              score += Math.min(35, gapSec * 80);
            }
          }

          if (score > bestScore) {
            bestScore = score;
            bestCandidate = j;
          }
        }

        if (bestCandidate !== null) {
          boundaryIdx = bestCandidate;
        } else if (nextW1) {
          // If the very first word of scene `i + 1` was an expanded number (e.g. `1971`),
          // locate `nextW1` and place the cut strictly before `j1` at the largest breath gap.
          const w1Start = Math.max(prevCut + 1, searchStart);
          const w1End = Math.min(maxCutIdx, cursor + BOUNDARY_LOOKAHEAD);
          for (let j1 = w1Start; j1 <= w1End; j1++) {
            if (matchAt(j1, nextW1) > 0) {
              let gapIdx = Math.max(prevCut + 1, j1 - 1);
              if (cursor < j1) {
                let maxGap = -1;
                for (let g = Math.max(prevCut + 1, cursor); g < j1; g++) {
                  const gap =
                    (wordTimings[g]?.startSec ?? 0) -
                    (wordTimings[g - 1]?.endSec ?? 0);
                  if (gap > maxGap) {
                    maxGap = gap;
                    gapIdx = g;
                  }
                }
              }
              boundaryIdx = gapIdx;
              break;
            }
          }
        }
      }
    }

    const clampedBoundary = Math.max(
      Math.min(prevCut + 1, maxCutIdx),
      Math.min(maxCutIdx, boundaryIdx)
    );
    cutTokens.push(clampedBoundary);
    cursor = clampedBoundary;
  }

  // Convert token boundaries into exact breath-midpoint cut timestamps
  const cutTimes: number[] = [];
  for (let i = 0; i < sceneCount - 1; i++) {
    const cutIdx = cutTokens[i] ?? 0;
    const prevCutSec = i > 0 ? (cutTimes[i - 1] ?? 0) : 0;
    const remainingAfter = sceneCount - 1 - i;

    const lastOfCur =
      cutIdx > 0 ? wordTimings[Math.min(tokenCount - 1, cutIdx - 1)] : undefined;
    const firstOfNext =
      cutIdx < tokenCount ? wordTimings[cutIdx] : undefined;

    let rawMidpoint: number;
    if (lastOfCur && firstOfNext) {
      rawMidpoint = (lastOfCur.endSec + firstOfNext.startSec) / 2;
    } else if (lastOfCur) {
      rawMidpoint = lastOfCur.endSec + 0.1;
    } else if (firstOfNext) {
      rawMidpoint = firstOfNext.startSec;
    } else {
      rawMidpoint = ((i + 1) / sceneCount) * effectiveAudioEnd;
    }

    const minAllowed = prevCutSec + 0.25;
    const maxAllowed = Math.max(minAllowed, effectiveAudioEnd - remainingAfter * 0.25);
    const clampedSec = Number(
      Math.max(minAllowed, Math.min(maxAllowed, rawMidpoint)).toFixed(3)
    );
    cutTimes.push(clampedSec);
  }

  // Construct contiguous scene slices with scene-local word timings
  return scenes.map((scene, i) => {
    const startSec = i === 0 ? 0 : (cutTimes[i - 1] ?? 0);
    const endSec = i === sceneCount - 1 ? finalEndSec : (cutTimes[i] ?? finalEndSec);
    const durationSec = Number(Math.max(0.25, endSec - startSec).toFixed(3));

    const tokStart = i === 0 ? 0 : (cutTokens[i - 1] ?? 0);
    const tokEnd = i === sceneCount - 1 ? tokenCount : (cutTokens[i] ?? tokenCount);
    const rawSlice = wordTimings.slice(tokStart, tokEnd);

    const localWords: WordTiming[] =
      rawSlice.length > 0
        ? shiftWordTimings(rawSlice, startSec, durationSec)
        : estimateWordTimings(
            scene.narration,
            durationSec,
            i === sceneCount - 1 ? finalTailPadSec : 0
          );

    return {
      sceneId: scene.id,
      startSec,
      endSec,
      durationSec,
      wordTimings: localWords,
    };
  });
}

export async function generateVoiceForShort(
  target: DiscoveredShort,
  options: GenerateVoiceOptions = {}
): Promise<TimingManifest> {
  loadDotEnv(PROJECT_ROOT);

  const requestedProvider = options.provider
    ? parseRequestedProvider(options.provider)
    : parseRequestedProvider(process.env.VOICE_PROVIDER ?? "auto");
  const provider = resolveProvider(requestedProvider);
  const locale = options.locale ?? target.short.locale ?? "en";
  const lang = locale.toLowerCase().split(/[-_]/)[0] ?? "en";
  const requestedMode: VoiceSynthesisMode =
    options.mode ?? (provider === "edge-tts" ? "continuous" : "per-scene");

  const envRateRaw =
    process.env.DEFAULT_SPEECH_RATE?.trim() || process.env.MACOS_RATE?.trim();
  const envRateLabel = process.env.DEFAULT_SPEECH_RATE?.trim()
    ? "DEFAULT_SPEECH_RATE"
    : "MACOS_RATE";
  const rate =
    options.rate !== undefined
      ? parseRateWpm(options.rate, "--rate")
      : envRateRaw
        ? parseRateWpm(envRateRaw, envRateLabel)
        : DEFAULT_SPEECH_RATE_WPM;

  let voice: string;
  if (provider === "edge-tts") {
    voice = resolveEdgeTtsVoice(locale, options.voice);
  } else if (provider === "macos-say") {
    voice = resolveMacOsVoice(locale, options.voice);
  } else if (provider === "openai") {
    voice =
      options.voice?.trim() ||
      process.env.OPENAI_TTS_VOICE?.trim() ||
      DEFAULT_OPENAI_VOICES[lang] ||
      "ash";
  } else if (provider === "elevenlabs") {
    voice =
      options.voice?.trim() ||
      process.env.ELEVENLABS_VOICE_ID?.trim() ||
      "JBFqnCBsd6RMkjVDRZzb";
  } else {
    voice = "estimated";
  }

  const safeEpisode = assertSafeSlug(target.short.episode, "episode");
  const safeShortDir = assertSafeSlug(target.fileStem, "shortId");

  // Reuse existing manifest + audio when `--force` and `--rate` are not set,
  // provider, voice, synthesis mode, scene count & narrations match, and audio exists on disk.
  if (
    !options.force &&
    options.rate === undefined &&
    target.timing &&
    target.timing.provider === provider
  ) {
    const voiceMatches = !options.voice || target.timing.voice === voice;
    const sceneCountMatches =
      Object.keys(target.timing.scenes).length === target.short.scenes.length;
    const isExistingContinuous = Boolean(target.timing.fullTrackAudioFile);
    const modeMatches =
      provider === "edge-tts" && requestedMode === "continuous"
        ? isExistingContinuous
        : !isExistingContinuous;

    let audioFilesExist = true;
    if (target.timing.fullTrackAudioFile) {
      const absFull = assertPathInside(
        PUBLIC_DIR,
        path.join(PUBLIC_DIR, target.timing.fullTrackAudioFile)
      );
      audioFilesExist = fs.existsSync(absFull);
    }

    const allScenesFresh =
      modeMatches &&
      sceneCountMatches &&
      audioFilesExist &&
      target.short.scenes.every((scene) => {
        const existingScene = target.timing?.scenes[scene.id];
        if (!existingScene || existingScene.durationSec <= 0) return false;
        if (!target.timing?.fullTrackAudioFile) {
          if (!existingScene.audioFile) return false;
          const absAudio = assertPathInside(
            PUBLIC_DIR,
            path.join(PUBLIC_DIR, existingScene.audioFile)
          );
          if (!fs.existsSync(absAudio)) return false;
        }

        // Verify cached narration matches current script text so edits invalidate stale audio
        const cachedText = existingScene.wordTimings.map((w) => w.word).join(" ");
        return (
          normalizeNarrationKey(cachedText) ===
          normalizeNarrationKey(scene.narration)
        );
      });

    if (voiceMatches && allScenesFresh) {
      console.log(
        `\nSkipping "${target.short.id}" — existing ${provider} audio & timing manifest up to date (pass --force to regenerate).`
      );
      return target.timing;
    }
  }

  const useContinuousEdgeTts =
    provider === "edge-tts" && requestedMode === "continuous";

  console.log(
    `\nGenerating voiceover for "${target.short.id}" [locale=${locale}, provider=${provider}, voice=${voice}, rate=${rate}wpm, mode=${useContinuousEdgeTts ? "continuous" : "per-scene"}]`
  );

  // Primary v4 path: single-track continuous synthesis with real millisecond WordBoundary alignment
  if (useContinuousEdgeTts) {
    const fullScript = target.short.scenes
      .map((s) => s.narration.trim())
      .join("\n\n");
    const relativeFullTrack = path.posix.join(
      "audio",
      safeEpisode,
      safeShortDir,
      "full-track.mp3"
    );
    const absoluteFullTrack = assertPathInside(
      PUBLIC_DIR,
      path.join(PUBLIC_DIR, relativeFullTrack)
    );

    const synthResult = synthesizeEdgeTts(
      fullScript,
      absoluteFullTrack,
      voice,
      rate,
      { extraRatePct: 0, pitchHz: 0 }
    );

    if (hasSufficientWordTimings(fullScript, synthResult.wordTimings)) {
      const masterResult = masterVocalAudioWithFfmpeg(
        absoluteFullTrack,
        absoluteFullTrack,
        synthResult.wordTimings
      );
      const fallbackTotalSec = estimateSpeakingDurationSec(fullScript, rate, 0);
      const measuredTotalSec = measureAudioDurationSec(
        absoluteFullTrack,
        masterResult.durationSec ?? fallbackTotalSec
      );
      const shiftedWords =
        masterResult.wordTimings ?? synthResult.wordTimings ?? [];

      const alignedScenes = alignContinuousWordTimingsToScenes(
        target.short.scenes,
        shiftedWords,
        measuredTotalSec,
        FINAL_SCENE_TAIL_PAD_SEC
      );

      const scenesRecord: Record<string, SceneTiming> = {};
      for (const aligned of alignedScenes) {
        scenesRecord[aligned.sceneId] = {
          startSec: aligned.startSec,
          endSec: aligned.endSec,
          durationSec: aligned.durationSec,
          wordTimings: aligned.wordTimings,
        };
        console.log(
          `  ✓ ${aligned.sceneId.padEnd(20)} ${aligned.startSec.toFixed(2)}s–${aligned.endSec.toFixed(2)}s (${aligned.durationSec.toFixed(2)}s, ${aligned.wordTimings.length} words, real-sync)`
        );
      }

      const manifest: TimingManifest = TimingManifestSchema.parse({
        shortId: target.short.id,
        provider,
        voice,
        fps: DEFAULT_FPS,
        fullTrackAudioFile: relativeFullTrack,
        scenes: scenesRecord,
      });

      fs.writeFileSync(
        target.timingPath,
        `${JSON.stringify(manifest, null, 2)}\n`,
        "utf-8"
      );
      const masterTag = masterResult.mastered ? "mastered, " : "";
      console.log(
        `  -> Continuous full track: ${relativeFullTrack} (${measuredTotalSec.toFixed(2)}s, ${masterTag}${shiftedWords.length} real words)`
      );
      console.log(
        `  -> Wrote timing manifest: ${path.relative(PROJECT_ROOT, target.timingPath)}`
      );
      return manifest;
    }

    // Fallback gracefully if voice does not emit WordBoundary timestamps (e.g. MultilingualNeural override)
    console.warn(
      `  ⚠ Voice "${voice}" emitted insufficient WordBoundary timestamps (${synthResult.wordTimings?.length ?? 0}/${countWords(fullScript)} words) for continuous alignment; falling back to per-scene synthesis.`
    );
    if (fs.existsSync(absoluteFullTrack)) {
      fs.unlinkSync(absoluteFullTrack);
    }
  }

  // Per-scene synthesis path (fallback for non-WordBoundary voices, OpenAI, ElevenLabs, macOS say, or --mode per-scene)
  const scenesRecord: Record<string, SceneTiming> = {};

  for (const scene of target.short.scenes) {
    const safeSceneId = assertSafeSlug(scene.id, "sceneId");
    const ext = provider === "macos-say" ? "wav" : "mp3";
    const relativeAudioPath = path.posix.join(
      "audio",
      safeEpisode,
      safeShortDir,
      `${safeSceneId}.${ext}`
    );
    const absoluteAudioPath = assertPathInside(
      PUBLIC_DIR,
      path.join(PUBLIC_DIR, relativeAudioPath)
    );

    const estimatedFallback = estimateSpeakingDurationSec(
      scene.narration,
      rate,
      0
    );

    let measuredSec = estimatedFallback;
    let audioFile: string | undefined = relativeAudioPath;
    let capturedWordTimings: WordTiming[] | undefined;
    let mastered = false;

    const prosody = getSceneProsody(scene.type);

    if (provider === "edge-tts") {
      const synthResult = synthesizeEdgeTts(
        scene.narration,
        absoluteAudioPath,
        voice,
        rate,
        {
          extraRatePct: prosody.edgeExtraRatePct,
          pitchHz: prosody.edgePitchHz,
        }
      );
      capturedWordTimings = synthResult.wordTimings;
    } else if (provider === "macos-say") {
      synthesizeMacOsWav({
        text: scene.narration,
        voice,
        rate,
        outputWavPath: absoluteAudioPath,
      });
    } else if (provider === "openai") {
      await synthesizeOpenAiMp3({
        text: scene.narration,
        voice,
        sceneType: scene.type,
        outputMp3Path: absoluteAudioPath,
      });
    } else if (provider === "elevenlabs") {
      const elResult = await synthesizeElevenLabsMp3({
        text: scene.narration,
        voiceId: voice,
        sceneType: scene.type,
        outputMp3Path: absoluteAudioPath,
      });
      capturedWordTimings = elResult.wordTimings;
    } else {
      audioFile = undefined;
      measuredSec = estimatedFallback;
    }

    if (audioFile) {
      const masterResult = masterVocalAudioWithFfmpeg(
        absoluteAudioPath,
        absoluteAudioPath,
        capturedWordTimings
      );
      mastered = masterResult.mastered;
      capturedWordTimings = masterResult.wordTimings;
      measuredSec = measureAudioDurationSec(
        absoluteAudioPath,
        masterResult.durationSec ?? estimatedFallback
      );
    }

    const paddedDurationSec = Number(
      (measuredSec + BREATH_PAD_SEC).toFixed(3)
    );

    const hasRealTimings = hasSufficientWordTimings(
      scene.narration,
      capturedWordTimings
    );
    const wordTimings = hasRealTimings
      ? shiftWordTimings(capturedWordTimings!, 0, paddedDurationSec)
      : estimateWordTimings(scene.narration, paddedDurationSec, BREATH_PAD_SEC);

    scenesRecord[scene.id] = {
      ...(audioFile ? { audioFile } : {}),
      durationSec: paddedDurationSec,
      wordTimings,
    };

    const timingMode = hasRealTimings ? "real-sync" : "est-sync";
    const masterTag = mastered ? ", mastered" : "";
    console.log(
      `  ✓ ${scene.id.padEnd(20)} ${paddedDurationSec.toFixed(2)}s (${wordTimings.length} words, ${timingMode}${masterTag})`
    );
  }

  const manifest: TimingManifest = TimingManifestSchema.parse({
    shortId: target.short.id,
    provider,
    voice,
    fps: DEFAULT_FPS,
    scenes: scenesRecord,
  });

  fs.writeFileSync(
    target.timingPath,
    `${JSON.stringify(manifest, null, 2)}\n`,
    "utf-8"
  );
  console.log(
    `  -> Wrote timing manifest: ${path.relative(PROJECT_ROOT, target.timingPath)}`
  );

  return manifest;
}

async function main(): Promise<void> {
  loadDotEnv(PROJECT_ROOT);
  const { flags } = parseCliArgs(process.argv.slice(2));

  const providerFlag =
    typeof flags.provider === "string"
      ? parseRequestedProvider(flags.provider)
      : undefined;
  const voiceFlag =
    typeof flags.voice === "string" && flags.voice.trim().length > 0
      ? flags.voice.trim()
      : undefined;
  const localeFlag = typeof flags.locale === "string" ? flags.locale : undefined;
  const rateFlag =
    typeof flags.rate === "string"
      ? parseRateWpm(flags.rate, "--rate")
      : undefined;
  const modeFlag =
    typeof flags.mode === "string" ? parseSynthesisMode(flags.mode) : undefined;
  const forceFlag = Boolean(flags.force);

  let targets: DiscoveredShort[];
  if (flags.all) {
    targets = loadAllShorts();
    if (targets.length === 0) {
      console.log("No shorts found under content/episodes/**/shorts/*.json.");
      return;
    }
  } else if (typeof flags.short === "string") {
    targets = [resolveShortTarget(flags.short)];
  } else {
    console.error(
      "Usage: npm run voice -- --short <id-or-path> | --all [--provider auto|edge-tts|macos-say|openai|elevenlabs] [--voice <name>] [--rate <wpm>] [--locale <code>] [--mode continuous|per-scene] [--force]"
    );
    process.exit(1);
  }

  for (const target of targets) {
    await generateVoiceForShort(target, {
      provider: providerFlag,
      voice: voiceFlag,
      rate: rateFlag,
      locale: localeFlag,
      mode: modeFlag,
      force: forceFlag,
    });
  }

  syncShortsRegistry();
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}
