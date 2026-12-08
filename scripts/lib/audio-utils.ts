import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export interface InstalledVoice {
  name: string;
  locale: string;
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
 */
export function rateWpmToEdgeDelta(rateWpm: number): string {
  const baseWpm = 165;
  const rawPct = Math.round(((rateWpm - baseWpm) / baseWpm) * 100);
  const clamped = Math.max(-30, Math.min(40, rawPct));
  return clamped >= 0 ? `+${clamped}%` : `${clamped}%`;
}

let cachedEdgeTtsAvailable: boolean | null = null;

export function isEdgeTtsAvailable(): boolean {
  if (cachedEdgeTtsAvailable !== null) {
    return cachedEdgeTtsAvailable;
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

/**
 * Synthesizes neural speech to an MP3 file via the `edge-tts` CLI.
 * Passes narration through a temporary UTF-8 text file (`--file`) and uses
 * equals-joined `--rate=` / `--voice=` flags so Python `argparse` never
 * misinterprets negative rates (e.g. `-15%`) as CLI options.
 */
export function synthesizeEdgeTts(
  text: string,
  outMp3Path: string,
  voice: string,
  rateWpm = 165
): void {
  const safeVoice = assertValidVoiceName(voice);
  const rateDeltaPct = rateWpmToEdgeDelta(rateWpm);
  fs.mkdirSync(path.dirname(outMp3Path), { recursive: true });

  const tmpTxtPath = path.join(
    os.tmpdir(),
    `edge-tts-${process.pid}-${crypto.randomUUID()}.txt`
  );

  try {
    fs.writeFileSync(tmpTxtPath, text, "utf-8");
    execFileSync(
      "edge-tts",
      [
        `--voice=${safeVoice}`,
        `--rate=${rateDeltaPct}`,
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
  } finally {
    if (fs.existsSync(tmpTxtPath)) {
      fs.unlinkSync(tmpTxtPath);
    }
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
