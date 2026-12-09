import { execFileSync, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { WordTiming } from "../../src/schema/episode";

const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));
const EDGE_TTS_SYNTH_SCRIPT = path.join(THIS_DIR, "edge_tts_synth.py");

export const BROADCAST_MASTERING_FILTERCHAIN =
  "highpass=f=80,silenceremove=start_periods=1:start_duration=0.004:start_threshold=-46dB,areverse,silenceremove=start_periods=1:start_duration=0.004:start_threshold=-46dB,areverse,acompressor=threshold=-18dB:ratio=2.5:attack=8:release=80,loudnorm=I=-16:TP=-1.5:LRA=9";

export interface InstalledVoice {
  name: string;
  locale: string;
}

export interface EdgeTtsSynthesisOptions {
  pitchHz?: number;
  extraRatePct?: number;
}

export interface SentenceTiming {
  text: string;
  startSec: number;
  endSec: number;
}

export interface EdgeTtsSynthesisResult {
  wordTimings?: WordTiming[];
  sentenceTimings?: SentenceTiming[];
}

export interface MasterVocalResult {
  mastered: boolean;
  leadingTrimSec: number;
  durationSec?: number;
  wordTimings?: WordTiming[];
}

const PREFERRED_MACOS_VOICES: Record<string, string[]> = {
  en: ["Daniel", "Samantha", "Alex", "Karen", "Moira", "Rishi"],
  es: ["Paulina", "Monica", "Mónica", "Jorge", "Juan", "Eddy"],
  pt: ["Luciana", "Joana", "Felipe", "Reed"],
  fr: ["Thomas", "Amelie", "Amélie", "Audrey", "Aurelie"],
  de: ["Anna", "Markus", "Martin", "Petra"],
  it: ["Alice", "Luca", "Federica"],
  ja: ["Kyoko", "Otoya"],
  ko: ["Yuna"],
  zh: ["Tingting", "Sinji"],
};

let cachedMacVoices: InstalledVoice[] | null = null;

export function listMacOsVoices(): InstalledVoice[] {
  if (cachedMacVoices !== null) return cachedMacVoices;
  if (process.platform !== "darwin") {
    cachedMacVoices = [];
    return cachedMacVoices;
  }

  try {
    const out = execFileSync("say", ["-v", "?"], {
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    const voices: InstalledVoice[] = [];
    for (const line of out.split(/\r?\n/)) {
      const match = line.match(/^(.+?)\s+([a-z]{2,3}_[A-Z]{2})\s+#/);
      if (match?.[1] && match[2]) {
        voices.push({
          name: match[1].trim(),
          locale: match[2].trim(),
        });
      }
    }
    cachedMacVoices = voices;
    return voices;
  } catch {
    cachedMacVoices = [];
    return cachedMacVoices;
  }
}

export function assertValidVoiceName(voice: string): string {
  const trimmed = voice.trim();
  if (
    !trimmed ||
    trimmed.startsWith("-") ||
    !/^[\p{L}\p{N} ()_.-]+$/u.test(trimmed)
  ) {
    throw new Error(
      `Invalid voice name "${voice}". Voice names must contain only letters, digits, spaces, parentheses, '_', '.', or '-' and cannot start with '-'.`
    );
  }
  return trimmed;
}

export function resolveMacOsVoice(
  locale: string,
  explicitVoice?: string
): string {
  const installed = listMacOsVoices();
  if (explicitVoice) {
    return assertValidVoiceName(explicitVoice);
  }

  if (process.env.MACOS_VOICE) {
    return assertValidVoiceName(process.env.MACOS_VOICE);
  }

  const lang = locale.toLowerCase().split(/[-_]/)[0] ?? "en";
  const preferred =
    PREFERRED_MACOS_VOICES[lang] ?? PREFERRED_MACOS_VOICES.en ?? [];

  for (const candidate of preferred) {
    const found = installed.find(
      (v) => v.name.toLowerCase() === candidate.toLowerCase()
    );
    if (found) return found.name;
  }

  // Fallback to any installed voice matching the language prefix
  const langMatch = installed.find((v) =>
    v.locale.toLowerCase().startsWith(`${lang}_`)
  );
  if (langMatch) return langMatch.name;

  // Final safe fallback
  return installed[0]?.name ?? "Samantha";
}

export function synthesizeMacOsWav(params: {
  text: string;
  voice: string;
  rate: number;
  outputWavPath: string;
}): void {
  const { text, rate, outputWavPath } = params;
  const voice = assertValidVoiceName(params.voice);
  fs.mkdirSync(path.dirname(outputWavPath), { recursive: true });
  const aiffPath = `${outputWavPath}.tmp.aiff`;

  try {
    // Pass narration via stdin (`-f -`) to prevent CLI option injection regardless of text content
    execFileSync(
      "say",
      ["-v", voice, "-r", String(Math.round(rate)), "-o", aiffPath, "-f", "-"],
      {
        input: text,
        stdio: ["pipe", "pipe", "pipe"],
      }
    );

    execFileSync(
      "afconvert",
      ["-f", "WAVE", "-d", "LEI16@44100", aiffPath, outputWavPath],
      { stdio: ["ignore", "pipe", "pipe"] }
    );
  } finally {
    if (fs.existsSync(aiffPath)) {
      fs.unlinkSync(aiffPath);
    }
  }
}

/**
 * Converts a target speaking rate (WPM) relative to 165 WPM into the signed
 * percentage format expected by `edge-tts --rate`, clamped to `-30%..+40%`.
 * At the default lively documentary Shorts rate of 176 WPM this yields `+7%`.
 */
export function rateWpmToEdgeDelta(
  rateWpm: number,
  extraPctOffset = 0
): string {
  const baseWpm = 165;
  const rawPct =
    Math.round(((rateWpm - baseWpm) / baseWpm) * 100) +
    Math.round(extraPctOffset);
  const clamped = Math.max(-30, Math.min(40, rawPct));
  return clamped >= 0 ? `+${clamped}%` : `${clamped}%`;
}

/**
 * Formats an integer pitch offset in Hertz for `edge-tts --pitch`, clamped to `-10Hz..+10Hz`.
 */
export function formatEdgePitchHz(pitchHz = 0): string {
  const rounded = Number.isFinite(pitchHz) ? Math.round(pitchHz) : 0;
  const clamped = Math.max(-10, Math.min(10, rounded));
  return clamped >= 0 ? `+${clamped}Hz` : `${clamped}Hz`;
}

function findExecutableOnPath(binaryName: string): string | null {
  const pathEnv = process.env.PATH;
  if (!pathEnv) return null;

  const dirs = pathEnv.split(path.delimiter).filter(Boolean);
  const names =
    process.platform === "win32"
      ? [`${binaryName}.exe`, `${binaryName}.cmd`, binaryName]
      : [binaryName];

  for (const dir of dirs) {
    for (const name of names) {
      const candidate = path.join(dir, name);
      try {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          return candidate;
        }
      } catch {
        // Ignore unreadable PATH entries
      }
    }
  }
  return null;
}

function canImportEdgeTts(pythonBin: string): boolean {
  try {
    execFileSync(pythonBin, ["-c", "import edge_tts"], {
      stdio: ["ignore", "ignore", "ignore"],
      timeout: 10_000,
    });
    return true;
  } catch {
    return false;
  }
}

let cachedEdgeTtsPythonKey: string | null = null;
let cachedEdgeTtsPythonBin: string | null = null;

/**
 * Finds a Python executable that can `import edge_tts`:
 * 1. `process.env.EDGE_TTS_PYTHON`
 * 2. Sibling `python3` / `python` beside the `edge-tts` executable on PATH (handles venvs cleanly)
 * 3. `python3` / `python` on PATH
 */
export function resolveEdgeTtsPython(): string | null {
  const envPython = process.env.EDGE_TTS_PYTHON?.trim() ?? "";
  const cacheKey = `${envPython}|${process.env.PATH ?? ""}`;
  if (cachedEdgeTtsPythonKey === cacheKey) {
    return cachedEdgeTtsPythonBin;
  }

  const candidates: string[] = [];
  if (envPython) {
    candidates.push(envPython);
  }

  const edgeTtsBin = findExecutableOnPath("edge-tts");
  if (edgeTtsBin) {
    const dirsToCheck = new Set<string>([path.dirname(edgeTtsBin)]);
    try {
      dirsToCheck.add(path.dirname(fs.realpathSync(edgeTtsBin)));
    } catch {
      // Ignore realpath failure
    }
    const pyNames =
      process.platform === "win32"
        ? ["python.exe", "python3.exe"]
        : ["python3", "python"];
    for (const dir of dirsToCheck) {
      for (const pyName of pyNames) {
        const sibling = path.join(dir, pyName);
        if (fs.existsSync(sibling)) {
          candidates.push(sibling);
        }
      }
    }
  }

  candidates.push("python3", "python");

  const seen = new Set<string>();
  let resolved: string | null = null;
  for (const candidate of candidates) {
    if (!candidate || seen.has(candidate)) continue;
    seen.add(candidate);
    if (canImportEdgeTts(candidate)) {
      resolved = candidate;
      break;
    }
  }

  cachedEdgeTtsPythonKey = cacheKey;
  cachedEdgeTtsPythonBin = resolved;
  return resolved;
}

let cachedEdgeTtsAvailable: boolean | null = null;

export function isEdgeTtsAvailable(): boolean {
  if (cachedEdgeTtsAvailable !== null) {
    return cachedEdgeTtsAvailable;
  }
  if (resolveEdgeTtsPython() !== null) {
    cachedEdgeTtsAvailable = true;
    return true;
  }
  try {
    execFileSync("edge-tts", ["--version"], {
      stdio: ["ignore", "pipe", "ignore"],
    });
    cachedEdgeTtsAvailable = true;
    return true;
  } catch {
    cachedEdgeTtsAvailable = false;
    return false;
  }
}

function sanitizeWordTimings(raw: unknown): WordTiming[] {
  if (!Array.isArray(raw)) return [];
  const valid: WordTiming[] = [];
  let prevStart = 0;

  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const word = typeof rec.word === "string" ? rec.word.trim() : "";
    const startRaw = typeof rec.startSec === "number" ? rec.startSec : NaN;
    const endRaw = typeof rec.endSec === "number" ? rec.endSec : NaN;
    if (!word || !Number.isFinite(startRaw) || !Number.isFinite(endRaw)) {
      continue;
    }
    const startSec = Number(Math.max(prevStart, startRaw).toFixed(3));
    const endSec = Number(Math.max(startSec + 0.015, endRaw).toFixed(3));
    valid.push({ word, startSec, endSec });
    prevStart = startSec;
  }

  return valid;
}

function sanitizeSentenceTimings(raw: unknown): SentenceTiming[] {
  if (!Array.isArray(raw)) return [];
  const valid: SentenceTiming[] = [];
  let prevStart = 0;

  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const text = typeof rec.text === "string" ? rec.text.trim() : "";
    const startRaw = typeof rec.startSec === "number" ? rec.startSec : NaN;
    const endRaw = typeof rec.endSec === "number" ? rec.endSec : NaN;
    if (!text || !Number.isFinite(startRaw) || !Number.isFinite(endRaw)) {
      continue;
    }
    const startSec = Number(Math.max(prevStart, startRaw).toFixed(3));
    const endSec = Number(Math.max(startSec + 0.05, endRaw).toFixed(3));
    valid.push({ text, startSec, endSec });
    prevStart = startSec;
  }

  return valid;
}

function estimateTokenWeight(word: string): number {
  const cleanLen = word.replace(/[^a-zA-Z0-9\u00C0-\u024F]/g, "").length;
  let weight = Math.max(2, cleanLen) + 1.2;
  if (/[.!?]["'”’]?$/.test(word)) {
    weight += 3.5;
  } else if (/[,;:—–-]["'”’]?$/.test(word)) {
    weight += 1.8;
  }
  return weight;
}

export function deriveWordTimingsFromSentences(
  sentences: ReadonlyArray<SentenceTiming>
): WordTiming[] {
  const words: WordTiming[] = [];
  let prevStart = 0;

  for (const sent of sentences) {
    const tokens = sent.text
      .trim()
      .split(/\s+/)
      .filter((t) => t.length > 0);
    if (tokens.length === 0) continue;

    const spanSec = Math.max(0.05 * tokens.length, sent.endSec - sent.startSec);
    const weights = tokens.map(estimateTokenWeight);
    const totalWeight = weights.reduce((sum, w) => sum + w, 0) || tokens.length;

    let cursor = Math.max(prevStart, sent.startSec);
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i]!;
      const dur = ((weights[i] ?? 1) / totalWeight) * spanSec;
      const startSec = Number(Math.max(prevStart, cursor).toFixed(3));
      const endSec = Number(
        Math.min(
          Math.max(sent.endSec, startSec + 0.015),
          Math.max(startSec + 0.015, cursor + dur)
        ).toFixed(3)
      );
      words.push({ word: tok, startSec, endSec });
      cursor += dur;
      prevStart = startSec;
    }
  }

  return words;
}

function formatExecErrorDetails(err: unknown): string {
  if (!err || typeof err !== "object") {
    return String(err);
  }
  const rec = err as {
    message?: unknown;
    stderr?: unknown;
    stdout?: unknown;
    status?: unknown;
  };
  const stderrText = Buffer.isBuffer(rec.stderr)
    ? rec.stderr.toString("utf-8").trim()
    : typeof rec.stderr === "string"
      ? rec.stderr.trim()
      : "";
  const stdoutText = Buffer.isBuffer(rec.stdout)
    ? rec.stdout.toString("utf-8").trim()
    : typeof rec.stdout === "string"
      ? rec.stdout.trim()
      : "";
  const baseMsg =
    typeof rec.message === "string"
      ? (rec.message.split("\n")[0] ?? rec.message)
      : String(err);
  const detail = stderrText || stdoutText;
  if (detail) {
    const clipped = detail.length > 800 ? detail.slice(-800) : detail;
    return `${baseMsg}\n    stderr: ${clipped.replace(/\r?\n/g, "\n    ")}`;
  }
  return baseMsg;
}

/**
 * Synthesizes expressive neural speech to an MP3 file via `edge_tts_synth.py`
 * (capturing real WordBoundary & SentenceBoundary timestamps) with automatic
 * fallback to `edge-tts` CLI.
 * Always passes narration through a temporary UTF-8 text file and equals-joined
 * `--voice=` / `--rate=` / `--pitch=` flags so negative values are never parsed as options.
 */
export function synthesizeEdgeTts(
  text: string,
  outMp3Path: string,
  voice: string,
  rateWpm = 176,
  options: EdgeTtsSynthesisOptions = {}
): EdgeTtsSynthesisResult {
  const safeVoice = assertValidVoiceName(voice);
  const rateDeltaPct = rateWpmToEdgeDelta(rateWpm, options.extraRatePct ?? 0);
  const pitchDeltaHz = formatEdgePitchHz(options.pitchHz ?? 0);
  fs.mkdirSync(path.dirname(outMp3Path), { recursive: true });

  const id = `${process.pid}-${crypto.randomUUID()}`;
  const tmpTxtPath = path.join(os.tmpdir(), `edge-tts-${id}.txt`);
  const tmpWordsPath = path.join(os.tmpdir(), `edge-tts-${id}.words.json`);

  try {
    fs.writeFileSync(tmpTxtPath, text, "utf-8");

    const pythonBin = resolveEdgeTtsPython();
    if (pythonBin && fs.existsSync(EDGE_TTS_SYNTH_SCRIPT)) {
      try {
        execFileSync(
          pythonBin,
          [
            EDGE_TTS_SYNTH_SCRIPT,
            `--voice=${safeVoice}`,
            `--rate=${rateDeltaPct}`,
            `--pitch=${pitchDeltaHz}`,
            `--text-file=${tmpTxtPath}`,
            `--out-audio=${outMp3Path}`,
            `--out-words-json=${tmpWordsPath}`,
          ],
          {
            stdio: ["ignore", "pipe", "pipe"],
            timeout: 90_000,
          }
        );

        if (fs.existsSync(tmpWordsPath)) {
          try {
            const parsed: unknown = JSON.parse(
              fs.readFileSync(tmpWordsPath, "utf-8")
            );
            let wordTimings: WordTiming[] = [];
            let sentenceTimings: SentenceTiming[] = [];

            if (Array.isArray(parsed)) {
              wordTimings = sanitizeWordTimings(parsed);
            } else if (parsed && typeof parsed === "object") {
              const obj = parsed as Record<string, unknown>;
              wordTimings = sanitizeWordTimings(obj.words);
              sentenceTimings = sanitizeSentenceTimings(obj.sentences);
              if (wordTimings.length === 0 && sentenceTimings.length > 0) {
                wordTimings = deriveWordTimingsFromSentences(sentenceTimings);
              }
            }

            return {
              ...(wordTimings.length > 0 ? { wordTimings } : {}),
              ...(sentenceTimings.length > 0 ? { sentenceTimings } : {}),
            };
          } catch {
            // Fall back cleanly to proportional estimates in caller
          }
        }
        return {};
      } catch (err) {
        console.warn(
          `  ⚠ edge_tts_synth.py helper failed (${formatExecErrorDetails(err)}); falling back to edge-tts CLI.`
        );
      }
    }

    execFileSync(
      "edge-tts",
      [
        `--voice=${safeVoice}`,
        `--rate=${rateDeltaPct}`,
        `--pitch=${pitchDeltaHz}`,
        "--file",
        tmpTxtPath,
        "--write-media",
        outMp3Path,
      ],
      {
        stdio: ["ignore", "pipe", "pipe"],
        timeout: 60_000,
      }
    );
    return {};
  } finally {
    if (fs.existsSync(tmpTxtPath)) {
      fs.unlinkSync(tmpTxtPath);
    }
    if (fs.existsSync(tmpWordsPath)) {
      fs.unlinkSync(tmpWordsPath);
    }
  }
}

let cachedFfmpegAvailable: boolean | null = null;

export function isFfmpegAvailable(): boolean {
  if (cachedFfmpegAvailable !== null) {
    return cachedFfmpegAvailable;
  }
  try {
    execFileSync("ffmpeg", ["-version"], {
      stdio: ["ignore", "pipe", "ignore"],
      timeout: 10_000,
    });
    cachedFfmpegAvailable = true;
    return true;
  } catch {
    cachedFfmpegAvailable = false;
    return false;
  }
}

/**
 * Shifts captured word timings backwards after leading silence trimming so
 * kinetic captions stay frame-locked to the mastered vocal track.
 */
export function shiftWordTimings(
  wordTimings: WordTiming[],
  leadingTrimSec: number,
  maxDurationSec?: number
): WordTiming[] {
  if (wordTimings.length === 0) return [];
  const trim = Number.isFinite(leadingTrimSec) ? Math.max(0, leadingTrimSec) : 0;
  const maxSec =
    maxDurationSec !== undefined &&
    Number.isFinite(maxDurationSec) &&
    maxDurationSec > 0.05
      ? maxDurationSec
      : undefined;

  let prevStart = 0;
  return wordTimings.map((wt) => {
    let startSec = Math.max(prevStart, wt.startSec - trim);
    let endSec = Math.max(startSec + 0.02, wt.endSec - trim);
    if (maxSec !== undefined) {
      startSec = Math.min(startSec, Math.max(0, maxSec - 0.02));
      endSec = Math.min(maxSec, Math.max(startSec + 0.015, endSec));
    }
    prevStart = startSec;
    return {
      word: wt.word,
      startSec: Number(startSec.toFixed(3)),
      endSec: Number(endSec.toFixed(3)),
    };
  });
}

function detectLeadingSilenceSec(audioPath: string): number {
  const res = spawnSync(
    "ffmpeg",
    [
      "-hide_banner",
      "-i",
      audioPath,
      "-af",
      "silencedetect=noise=-46dB:d=0.02",
      "-f",
      "null",
      "-",
    ],
    {
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 30_000,
    }
  );

  const stderr = res.stderr ?? "";
  const startMatch = stderr.match(/silence_start:\s*(-?[0-9]+(?:\.[0-9]+)?)/);
  if (!startMatch?.[1]) return 0;

  const silenceStart = Number(startMatch[1]);
  // Only count silence that begins right at the start of the clip
  if (!Number.isFinite(silenceStart) || silenceStart > 0.03) {
    return 0;
  }

  const endMatch = stderr.match(/silence_end:\s*([0-9]+(?:\.[0-9]+)?)/);
  if (!endMatch?.[1]) return 0;

  const silenceEnd = Number(endMatch[1]);
  if (!Number.isFinite(silenceEnd) || silenceEnd <= 0) {
    return 0;
  }

  return Math.max(0, silenceEnd);
}

/**
 * Applies broadcast vocal mastering (`highpass`, tight head/tail `silenceremove`,
 * gentle `acompressor`, and `-16 LUFS` `loudnorm`) via `ffmpeg` when available.
 * Cleanly no-ops if `ffmpeg` is not installed on the machine.
 */
export function masterVocalAudioWithFfmpeg(
  inputPath: string,
  outputPath: string,
  wordTimings?: WordTiming[]
): MasterVocalResult {
  if (!isFfmpegAvailable()) {
    if (path.resolve(inputPath) !== path.resolve(outputPath)) {
      fs.mkdirSync(path.dirname(outputPath), { recursive: true });
      fs.copyFileSync(inputPath, outputPath);
    }
    return {
      mastered: false,
      leadingTrimSec: 0,
      wordTimings,
    };
  }

  const originalDurationSec = measureAudioDurationSec(inputPath, 0);
  const detectedLeadingSec = detectLeadingSilenceSec(inputPath);

  const ext = path.extname(outputPath).toLowerCase() || ".mp3";
  const tmpOutPath = path.join(
    path.dirname(outputPath),
    `.master-${process.pid}-${crypto.randomUUID()}${ext}`
  );
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });

  const codecArgs =
    ext === ".wav"
      ? ["-c:a", "pcm_s16le", "-ar", "44100"]
      : ["-c:a", "libmp3lame", "-b:a", "192k", "-ar", "44100"];

  try {
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-i",
        inputPath,
        "-af",
        BROADCAST_MASTERING_FILTERCHAIN,
        ...codecArgs,
        tmpOutPath,
      ],
      {
        stdio: ["ignore", "pipe", "pipe"],
        timeout: 60_000,
      }
    );

    const statOk = fs.existsSync(tmpOutPath) && fs.statSync(tmpOutPath).size > 0;
    const masteredDurationSec = statOk
      ? measureAudioDurationSec(tmpOutPath, 0)
      : 0;

    if (!statOk || masteredDurationSec <= 0.1) {
      throw new Error("Mastered audio output was empty or too short");
    }

    fs.renameSync(tmpOutPath, outputPath);

    const totalTrimmedSec =
      originalDurationSec > 0
        ? Math.max(0, originalDurationSec - masteredDurationSec)
        : detectedLeadingSec;
    const safeLeadingTrimSec = Number(
      Math.max(0, Math.min(detectedLeadingSec, totalTrimmedSec)).toFixed(3)
    );

    const shiftedTimings =
      wordTimings && wordTimings.length > 0
        ? shiftWordTimings(wordTimings, safeLeadingTrimSec, masteredDurationSec)
        : wordTimings;

    return {
      mastered: true,
      leadingTrimSec: safeLeadingTrimSec,
      durationSec: masteredDurationSec,
      wordTimings: shiftedTimings,
    };
  } catch (err) {
    console.warn(
      `  ⚠ ffmpeg vocal mastering skipped for ${path.basename(inputPath)}: ${formatExecErrorDetails(err)}`
    );
    if (fs.existsSync(tmpOutPath)) {
      fs.unlinkSync(tmpOutPath);
    }
    if (path.resolve(inputPath) !== path.resolve(outputPath)) {
      fs.copyFileSync(inputPath, outputPath);
    }
    return {
      mastered: false,
      leadingTrimSec: 0,
      wordTimings,
    };
  }
}

/**
 * Reads exact duration from a standard PCM WAV file header as a portable fallback.
 */
export function parseWavDurationSec(filePath: string): number | null {
  try {
    const buf = fs.readFileSync(filePath);
    if (buf.length < 44) return null;
    if (buf.toString("ascii", 0, 4) !== "RIFF") return null;
    if (buf.toString("ascii", 8, 12) !== "WAVE") return null;

    let offset = 12;
    let byteRate = 0;
    let dataSize = 0;

    while (offset + 8 <= buf.length) {
      const chunkId = buf.toString("ascii", offset, offset + 4);
      const chunkSize = buf.readUInt32LE(offset + 4);
      if (chunkId === "fmt " && offset + 20 <= buf.length) {
        byteRate = buf.readUInt32LE(offset + 16);
      } else if (chunkId === "data") {
        dataSize = chunkSize;
        break;
      }
      offset += 8 + chunkSize + (chunkSize % 2);
    }

    if (byteRate > 0 && dataSize > 0) {
      return dataSize / byteRate;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Measures exact audio duration in seconds:
 * 1. macOS `afinfo` (on darwin)
 * 2. Cross-platform `ffprobe` on PATH
 * 3. Portable PCM WAV header parser (for `.wav`)
 * 4. `fallbackSec`
 */
export function measureAudioDurationSec(
  audioPath: string,
  fallbackSec: number
): number {
  if (process.platform === "darwin") {
    try {
      const output = execFileSync("afinfo", [audioPath], {
        encoding: "utf-8",
        stdio: ["ignore", "pipe", "pipe"],
      });
      const match = output.match(
        /estimated duration:\s*([0-9]+(?:\.[0-9]+)?)\s*sec/i
      );
      if (match?.[1]) {
        const parsed = Number(match[1]);
        if (Number.isFinite(parsed) && parsed > 0) {
          return parsed;
        }
      }
    } catch {
      // Fall through to ffprobe
    }
  }

  try {
    const output = execFileSync(
      "ffprobe",
      [
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        audioPath,
      ],
      {
        encoding: "utf-8",
        stdio: ["ignore", "pipe", "ignore"],
      }
    ).trim();
    const parsed = Number(output);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  } catch {
    // Fall through to WAV parser / fallback
  }

  if (audioPath.toLowerCase().endsWith(".wav")) {
    const wavSec = parseWavDurationSec(audioPath);
    if (wavSec !== null && wavSec > 0) {
      return wavSec;
    }
  }

  return fallbackSec;
}
