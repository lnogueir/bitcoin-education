import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  TimingManifestSchema,
  type SceneTiming,
  type TimingManifest,
  type TimingProvider,
} from "../src/schema/episode";
import {
  BREATH_PAD_SEC,
  DEFAULT_FPS,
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
  measureAudioDurationSec,
  resolveMacOsVoice,
  synthesizeEdgeTts,
  synthesizeMacOsWav,
} from "./lib/audio-utils";
import { syncShortsRegistry } from "./sync-registry";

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
  en: "onyx",
  es: "nova",
  pt: "nova",
  fr: "alloy",
  de: "onyx",
};

const DEFAULT_EDGE_TTS_VOICES: Record<string, string> = {
  en: "en-US-AndrewNeural",
  es: "es-MX-JorgeNeural",
  pt: "pt-BR-AntonioNeural",
  "pt-br": "pt-BR-AntonioNeural",
  fr: "fr-FR-HenriNeural",
  de: "de-DE-ConradNeural",
};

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
    "en-US-AndrewNeural"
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
      'Provider "edge-tts" requested, but `edge-tts` CLI was not found on PATH. Install it with: pip install edge-tts'
    );
  }

  if (requested === "macos-say" && process.platform !== "darwin") {
    throw new Error(
      'Provider "macos-say" is only available on macOS. Use --provider edge-tts, openai, or elevenlabs.'
    );
  }

  return requested;
}

async function synthesizeOpenAiMp3(params: {
  text: string;
  voice: string;
  outputMp3Path: string;
}): Promise<void> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is required for provider=openai");
  }
  const model = process.env.OPENAI_TTS_MODEL ?? "gpt-4o-mini-tts";

  const response = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    signal: AbortSignal.timeout(60_000),
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      voice: params.voice,
      input: params.text,
      response_format: "mp3",
    }),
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
  outputMp3Path: string;
}): Promise<void> {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    throw new Error("ELEVENLABS_API_KEY is required for provider=elevenlabs");
  }
  const modelId = process.env.ELEVENLABS_MODEL_ID ?? "eleven_multilingual_v2";
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(params.voiceId)}`;

  const response = await fetch(url, {
    method: "POST",
    signal: AbortSignal.timeout(60_000),
    headers: {
      "xi-api-key": apiKey,
      "Content-Type": "application/json",
      Accept: "audio/mpeg",
    },
    body: JSON.stringify({
      text: params.text,
      model_id: modelId,
      voice_settings: {
        stability: 0.55,
        similarity_boost: 0.78,
        style: 0.25,
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(
      `ElevenLabs TTS failed (${response.status}): ${errText.slice(0, 300)}`
    );
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  fs.mkdirSync(path.dirname(params.outputMp3Path), { recursive: true });
  fs.writeFileSync(params.outputMp3Path, buffer);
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
  const rate =
    options.rate !== undefined
      ? parseRateWpm(options.rate, "--rate")
      : parseRateWpm(process.env.MACOS_RATE ?? "165", "MACOS_RATE");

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
      "onyx";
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

  // Reuse existing manifest + audio when `--force` is not set, provider & voice match,
  // and every scene has its referenced audio file present on disk.
  if (!options.force && target.timing && target.timing.provider === provider) {
    const voiceMatches = !options.voice || target.timing.voice === voice;
    const allScenesPresent = target.short.scenes.every((scene) => {
      const existingScene = target.timing?.scenes[scene.id];
      if (!existingScene || existingScene.durationSec <= 0) return false;
      if (!existingScene.audioFile) return false;
      const absAudio = assertPathInside(
        PUBLIC_DIR,
        path.join(PUBLIC_DIR, existingScene.audioFile)
      );
      return fs.existsSync(absAudio);
    });

    if (voiceMatches && allScenesPresent) {
      console.log(
        `\nSkipping "${target.short.id}" — existing ${provider} audio & timing manifest up to date (pass --force to regenerate).`
      );
      return target.timing;
    }
  }

  console.log(
    `\nGenerating voiceover for "${target.short.id}" [locale=${locale}, provider=${provider}, voice=${voice}]`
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

    if (provider === "edge-tts") {
      synthesizeEdgeTts(scene.narration, absoluteAudioPath, voice, rate);
      measuredSec = measureAudioDurationSec(
        absoluteAudioPath,
        estimatedFallback
      );
    } else if (provider === "macos-say") {
      synthesizeMacOsWav({
        text: scene.narration,
        voice,
        rate,
        outputWavPath: absoluteAudioPath,
      });
      measuredSec = measureAudioDurationSec(
        absoluteAudioPath,
        estimatedFallback
      );
    } else if (provider === "openai") {
      await synthesizeOpenAiMp3({
        text: scene.narration,
        voice,
        outputMp3Path: absoluteAudioPath,
      });
      measuredSec = measureAudioDurationSec(
        absoluteAudioPath,
        estimatedFallback
      );
    } else if (provider === "elevenlabs") {
      await synthesizeElevenLabsMp3({
        text: scene.narration,
        voiceId: voice,
        outputMp3Path: absoluteAudioPath,
      });
      measuredSec = measureAudioDurationSec(
        absoluteAudioPath,
        estimatedFallback
      );
    } else {
      audioFile = undefined;
      measuredSec = estimatedFallback;
    }

    const paddedDurationSec = Number(
      (measuredSec + BREATH_PAD_SEC).toFixed(3)
    );
    const wordTimings = estimateWordTimings(
      scene.narration,
      paddedDurationSec,
      BREATH_PAD_SEC
    );

    scenesRecord[scene.id] = {
      ...(audioFile ? { audioFile } : {}),
      durationSec: paddedDurationSec,
      wordTimings,
    };

    console.log(
      `  ✓ ${scene.id.padEnd(20)} ${paddedDurationSec.toFixed(2)}s (${wordTimings.length} words)`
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
