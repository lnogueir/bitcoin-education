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

export const DEFAULT_SPEECH_RATE_WPM = 170;

export type RequestedProvider =
  | "auto"
  | "edge-tts"
  | "macos-say"
  | "openai"
  | "elevenlabs";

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
  force?: boolean;
}

const DEFAULT_OPENAI_VOICES: Record<string, string> = {
  en: "ash",
  es: "coral",
  pt: "coral",
  fr: "coral",
  de: "ash",
};

const DEFAULT_EDGE_TTS_VOICES: Record<string, string> = {
  en: "en-US-BrianMultilingualNeural",
  es: "es-ES-XimenaMultilingualNeural",
  pt: "pt-BR-ThalitaMultilingualNeural",
  "pt-br": "pt-BR-ThalitaMultilingualNeural",
  fr: "fr-FR-VivienneMultilingualNeural",
  de: "de-DE-FlorianMultilingualNeural",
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
    "en-US-BrianMultilingualNeural"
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
  // provider & voice match, scene counts & narrations match, and every audio file exists on disk.
  if (
    !options.force &&
    options.rate === undefined &&
    target.timing &&
    target.timing.provider === provider
  ) {
    const voiceMatches = !options.voice || target.timing.voice === voice;
    const sceneCountMatches =
      Object.keys(target.timing.scenes).length === target.short.scenes.length;
    const allScenesFresh =
      sceneCountMatches &&
      target.short.scenes.every((scene) => {
        const existingScene = target.timing?.scenes[scene.id];
        if (!existingScene || existingScene.durationSec <= 0) return false;
        if (!existingScene.audioFile) return false;
        const absAudio = assertPathInside(
          PUBLIC_DIR,
          path.join(PUBLIC_DIR, existingScene.audioFile)
        );
        if (!fs.existsSync(absAudio)) return false;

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

  console.log(
    `\nGenerating voiceover for "${target.short.id}" [locale=${locale}, provider=${provider}, voice=${voice}, rate=${rate}wpm]`
  );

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
      "Usage: npm run voice -- --short <id-or-path> | --all [--provider auto|edge-tts|macos-say|openai|elevenlabs] [--voice <name>] [--rate <wpm>] [--locale <code>] [--force]"
    );
    process.exit(1);
  }

  for (const target of targets) {
    await generateVoiceForShort(target, {
      provider: providerFlag,
      voice: voiceFlag,
      rate: rateFlag,
      locale: localeFlag,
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
