import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { PUBLIC_DIR, parseCliArgs } from "./lib/content-loader";

export const SFX_SUBDIR = "audio-fx";

export const SFX_FILES = [
  "whoosh.wav",
  "pop.wav",
  "tick.wav",
  "chime.wav",
  "bed.wav",
] as const;

export type SfxFileName = (typeof SFX_FILES)[number];

export interface GeneratedSfxResult {
  dir: string;
  files: Record<SfxFileName, string>;
  created: SfxFileName[];
  skipped: SfxFileName[];
}

const TWO_PI = Math.PI * 2;
const SFX_SAMPLE_RATE = 44_100;
const BED_SAMPLE_RATE = 22_050;

/**
 * Deterministic PRNG (Mulberry32) so synthesized noise SFX are reproducible across runs.
 */
function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Removes DC offset from a sample buffer in-place.
 */
function removeDcOffset(samples: Float32Array): void {
  if (samples.length === 0) return;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    sum += samples[i] ?? 0;
  }
  const mean = sum / samples.length;
  for (let i = 0; i < samples.length; i++) {
    samples[i] = (samples[i] ?? 0) - mean;
  }
}

/**
 * Applies a smooth zero-crossing cosine fade at the start and end of a buffer.
 */
function applyEdgeFades(
  samples: Float32Array,
  fadeInSamples: number,
  fadeOutSamples: number
): void {
  const n = samples.length;
  const inCount = Math.min(fadeInSamples, Math.floor(n / 2));
  const outCount = Math.min(fadeOutSamples, Math.floor(n / 2));

  for (let i = 0; i < inCount; i++) {
    const gain = 0.5 - 0.5 * Math.cos((Math.PI * i) / Math.max(1, inCount));
    samples[i] = (samples[i] ?? 0) * gain;
  }

  for (let i = 0; i < outCount; i++) {
    const idx = n - 1 - i;
    const gain = 0.5 - 0.5 * Math.cos((Math.PI * i) / Math.max(1, outCount));
    samples[idx] = (samples[idx] ?? 0) * gain;
  }
}

/**
 * Peak-normalizes a buffer in-place to `targetPeak` (linear 0..1) with gentle soft-limiting.
 */
function normalizePeak(samples: Float32Array, targetPeak: number): void {
  let maxAbs = 0;
  for (let i = 0; i < samples.length; i++) {
    const v = Math.abs(samples[i] ?? 0);
    if (v > maxAbs) maxAbs = v;
  }
  if (maxAbs <= 1e-9) return;
  const scale = targetPeak / maxAbs;
  for (let i = 0; i < samples.length; i++) {
    samples[i] = (samples[i] ?? 0) * scale;
  }
}

/**
 * Normalizes a buffer in-place to a target RMS in dBFS while keeping peaks softly bounded.
 */
function normalizeRmsDbfs(
  samples: Float32Array,
  targetDbfs: number,
  maxPeakLinear = 0.52
): void {
  if (samples.length === 0) return;
  let sumSq = 0;
  for (let i = 0; i < samples.length; i++) {
    const v = samples[i] ?? 0;
    sumSq += v * v;
  }
  const rms = Math.sqrt(sumSq / samples.length);
  if (rms <= 1e-9) return;

  const targetRms = Math.pow(10, targetDbfs / 20);
  const scale = targetRms / rms;

  for (let i = 0; i < samples.length; i++) {
    const scaled = (samples[i] ?? 0) * scale;
    // Soft-limit only near peak ceiling so dynamic warmth stays intact without clipping
    if (Math.abs(scaled) > maxPeakLinear * 0.85) {
      samples[i] = maxPeakLinear * Math.tanh(scaled / maxPeakLinear);
    } else {
      samples[i] = scaled;
    }
  }
}

/**
 * Two-stage warm low-pass filter (cascaded 1-pole IIR).
 * When `circular` is true, pre-warms filter state on the tail of the buffer so
 * the filtered loop wraps seamlessly from sample N-1 to sample 0 with zero click.
 */
function applyWarmLowPass(
  samples: Float32Array,
  sampleRate: number,
  cutoffHz: number,
  circular = false
): void {
  const n = samples.length;
  if (n === 0) return;

  const alpha = 1 - Math.exp((-TWO_PI * cutoffHz) / sampleRate);
  let y1 = 0;
  let y2 = 0;

  if (circular) {
    const warmup = Math.min(n, Math.floor(sampleRate * 1.0));
    for (let i = n - warmup; i < n; i++) {
      const x = samples[i] ?? 0;
      y1 += alpha * (x - y1);
      y2 += alpha * (y1 - y2);
    }
  }

  for (let i = 0; i < n; i++) {
    const x = samples[i] ?? 0;
    y1 += alpha * (x - y1);
    y2 += alpha * (y1 - y2);
    samples[i] = y2;
  }
}

/**
 * Encodes mono Float32 PCM samples into a canonical 44-byte-header 16-bit PCM WAV Buffer.
 */
export function encodeMono16BitWav(
  samples: Float32Array,
  sampleRate: number
): Buffer {
  const copy = new Float32Array(samples);
  removeDcOffset(copy);

  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = copy.length * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write("RIFF", 0, 4, "ascii");
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8, 4, "ascii");
  buffer.write("fmt ", 12, 4, "ascii");
  buffer.writeUInt32LE(16, 16); // PCM fmt chunk length
  buffer.writeUInt16LE(1, 20); // PCM format
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(blockAlign, 32);
  buffer.writeUInt16LE(bitsPerSample, 34);
  buffer.write("data", 36, 4, "ascii");
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < copy.length; i++) {
    const raw = copy[i] ?? 0;
    const safe = Math.max(-0.98, Math.min(0.98, raw));
    buffer.writeInt16LE(Math.round(safe * 32767), 44 + i * 2);
  }

  return buffer;
}

/**
 * `whoosh.wav` (~0.26s @ 44.1kHz):
 * Smooth bandpass-filtered pink-noise sweep + subtle warm air body for scene slides/wipes.
 */
function synthesizeWhoosh(): Buffer {
  const durationSec = 0.26;
  const totalSamples = Math.round(durationSec * SFX_SAMPLE_RATE);
  const out = new Float32Array(totalSamples);
  const rand = createSeededRandom(0x57484f4f);

  // Paul Kellet's pink noise filter state
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;

  // State-variable bandpass filter state
  let low = 0;
  let band = 0;
  let bodyPhase = 0;

  for (let i = 0; i < totalSamples; i++) {
    const p = i / (totalSamples - 1);
    const white = rand() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.969 * b2 + white * 0.153852;
    b3 = 0.8665 * b3 + white * 0.3104856;
    b4 = 0.55 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.016898;
    const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
    b6 = white * 0.115926;

    // Asymmetric smooth bell peaking around p = 0.42
    const env = Math.pow(Math.sin(Math.PI * Math.pow(p, 0.82)), 1.65);

    // Sweeping center frequency: 260 Hz -> 1680 Hz -> 460 Hz
    const sweepCurve = Math.sin(Math.PI * Math.pow(p, 0.85));
    const centerHz = 260 + 1420 * sweepCurve;
    const f = Math.min(0.42, 2 * Math.sin((Math.PI * centerHz) / SFX_SAMPLE_RATE));
    const qDamp = 0.62; // Warm Q ~ 1.6

    low += f * band;
    const high = pink - low - qDamp * band;
    band += f * high;

    // Soft air-body harmonic for tactile depth
    const bodyHz = 160 + 190 * sweepCurve;
    bodyPhase += (TWO_PI * bodyHz) / SFX_SAMPLE_RATE;
    const airBody = Math.sin(bodyPhase) * 0.09;

    out[i] = (band * 0.95 + airBody) * env;
  }

  applyWarmLowPass(out, SFX_SAMPLE_RATE, 4200, false);
  applyEdgeFades(out, Math.round(0.012 * SFX_SAMPLE_RATE), Math.round(0.025 * SFX_SAMPLE_RATE));
  normalizePeak(out, 0.52);
  return encodeMono16BitWav(out, SFX_SAMPLE_RATE);
}

/**
 * `pop.wav` (~0.14s @ 44.1kHz):
 * Warm crisp pitch-drop sine thump + soft tactile click for hooks & stat hits.
 */
function synthesizePop(): Buffer {
  const durationSec = 0.14;
  const totalSamples = Math.round(durationSec * SFX_SAMPLE_RATE);
  const out = new Float32Array(totalSamples);

  let mainPhase = 0;
  let clickPhase = 0;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SFX_SAMPLE_RATE;

    // Exponential pitch drop 340 Hz -> 86 Hz
    const freq = 86 + 254 * Math.exp(-t / 0.022);
    mainPhase += (TWO_PI * freq) / SFX_SAMPLE_RATE;

    const attack = Math.min(1, t / 0.0028);
    const bodyEnv = attack * Math.exp(-t / 0.032);
    const harmEnv = attack * Math.exp(-t / 0.014);

    // Subtle crisp wooden transient click (first ~12ms)
    const clickFreq = 760 + 620 * Math.exp(-t / 0.004);
    clickPhase += (TWO_PI * clickFreq) / SFX_SAMPLE_RATE;
    const clickEnv = Math.min(1, t / 0.0012) * Math.exp(-t / 0.0042);

    out[i] =
      Math.sin(mainPhase) * bodyEnv * 0.88 +
      Math.sin(mainPhase * 2) * harmEnv * 0.12 +
      Math.sin(clickPhase) * clickEnv * 0.15;
  }

  applyEdgeFades(out, Math.round(0.0015 * SFX_SAMPLE_RATE), Math.round(0.016 * SFX_SAMPLE_RATE));
  normalizePeak(out, 0.6);
  return encodeMono16BitWav(out, SFX_SAMPLE_RATE);
}

/**
 * `tick.wav` (~0.07s @ 44.1kHz):
 * Crisp wooden marimba/woodblock tap for bullets & timeline nodes.
 */
function synthesizeTick(): Buffer {
  const durationSec = 0.07;
  const totalSamples = Math.round(durationSec * SFX_SAMPLE_RATE);
  const out = new Float32Array(totalSamples);

  let phase1 = 0;
  let phase2 = 0;
  let phase3 = 0;
  let phaseSub = 0;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SFX_SAMPLE_RATE;
    const baseHz = 690 + 38 * Math.exp(-t / 0.006);

    phase1 += (TWO_PI * baseHz) / SFX_SAMPLE_RATE;
    phase2 += (TWO_PI * (baseHz * 2.74)) / SFX_SAMPLE_RATE;
    phase3 += (TWO_PI * (baseHz * 3.92)) / SFX_SAMPLE_RATE;
    phaseSub += (TWO_PI * (baseHz * 0.5)) / SFX_SAMPLE_RATE;

    const attack = Math.min(1, t / 0.0012);
    const e1 = attack * Math.exp(-t / 0.0135);
    const e2 = attack * Math.exp(-t / 0.0065);
    const e3 = attack * Math.exp(-t / 0.0035);
    const eSub = attack * Math.exp(-t / 0.016);

    out[i] =
      Math.sin(phase1) * e1 * 0.72 +
      Math.sin(phaseSub) * eSub * 0.24 +
      Math.sin(phase2) * e2 * 0.2 +
      Math.sin(phase3) * e3 * 0.07;
  }

  applyWarmLowPass(out, SFX_SAMPLE_RATE, 3400, false);
  applyEdgeFades(out, Math.round(0.001 * SFX_SAMPLE_RATE), Math.round(0.009 * SFX_SAMPLE_RATE));
  normalizePeak(out, 0.5);
  return encodeMono16BitWav(out, SFX_SAMPLE_RATE);
}

/**
 * `chime.wav` (~0.65s @ 44.1kHz):
 * Warm major-ninth Rhodes-like harmonic chime bloom for curiosity-loop CTAs.
 */
function synthesizeChime(): Buffer {
  const durationSec = 0.65;
  const totalSamples = Math.round(durationSec * SFX_SAMPLE_RATE);
  const out = new Float32Array(totalSamples);

  // Warm Cmaj9 bloom: C4, G4, B4, D5, E5 staggered delicately
  const notes = [
    { freq: 261.63, onsetSec: 0.0, amp: 0.34, decaySec: 0.28 },
    { freq: 392.0, onsetSec: 0.036, amp: 0.3, decaySec: 0.26 },
    { freq: 493.88, onsetSec: 0.074, amp: 0.24, decaySec: 0.24 },
    { freq: 587.33, onsetSec: 0.112, amp: 0.25, decaySec: 0.25 },
    { freq: 659.25, onsetSec: 0.15, amp: 0.22, decaySec: 0.23 },
  ];

  for (const note of notes) {
    const startIdx = Math.round(note.onsetSec * SFX_SAMPLE_RATE);
    for (let i = startIdx; i < totalSamples; i++) {
      const localT = (i - startIdx) / SFX_SAMPLE_RATE;
      const attack = 1 - Math.exp(-localT / 0.007);
      const decay = Math.exp(-localT / note.decaySec);
      const tremolo = 1 - 0.05 * Math.sin(TWO_PI * 4.5 * localT);
      const f = note.freq;

      const tine =
        Math.sin(TWO_PI * f * localT) +
        0.19 * Math.exp(-localT / 0.11) * Math.sin(TWO_PI * f * 2 * localT) +
        0.055 * Math.exp(-localT / 0.045) * Math.sin(TWO_PI * f * 3 * localT);

      out[i] = (out[i] ?? 0) + tine * note.amp * attack * decay * tremolo;
    }
  }

  applyWarmLowPass(out, SFX_SAMPLE_RATE, 2800, false);
  applyEdgeFades(out, Math.round(0.006 * SFX_SAMPLE_RATE), Math.round(0.075 * SFX_SAMPLE_RATE));
  normalizePeak(out, 0.56);
  return encodeMono16BitWav(out, SFX_SAMPLE_RATE);
}

/**
 * Adds a warm Rhodes-style tone circularly into `buffer` so decay tails wrap cleanly
 * across the loop boundary with zero discontinuity.
 */
function addCircularRhodesNote(
  buffer: Float32Array,
  sampleRate: number,
  onsetSec: number,
  freqHz: number,
  durationSec: number,
  amplitude: number,
  decaySec: number
): void {
  const totalSamples = buffer.length;
  const startSample = Math.round(onsetSec * sampleRate);
  const noteSamples = Math.round(durationSec * sampleRate);

  for (let n = 0; n < noteSamples; n++) {
    const t = n / sampleRate;
    const attack = Math.min(1, t / 0.022);
    const releaseTail =
      n > noteSamples - Math.round(0.06 * sampleRate)
        ? (noteSamples - n) / Math.max(1, Math.round(0.06 * sampleRate))
        : 1;
    const env = attack * releaseTail * Math.exp(-t / decaySec);
    const sample =
      (Math.sin(TWO_PI * freqHz * t) +
        0.14 * Math.exp(-t / 0.25) * Math.sin(TWO_PI * freqHz * 2 * t) +
        0.03 * Math.exp(-t / 0.08) * Math.sin(TWO_PI * freqHz * 3 * t)) *
      amplitude *
      env;

    const idx = (startSample + n) % totalSamples;
    buffer[idx] = (buffer[idx] ?? 0) + sample;
  }
}

/**
 * Adds a gentle muted marimba pluck circularly into `buffer`.
 */
function addCircularMarimbaPluck(
  buffer: Float32Array,
  sampleRate: number,
  onsetSec: number,
  freqHz: number,
  amplitude: number
): void {
  const totalSamples = buffer.length;
  const startSample = Math.round(onsetSec * sampleRate);
  const noteSamples = Math.round(0.32 * sampleRate);

  for (let n = 0; n < noteSamples; n++) {
    const t = n / sampleRate;
    const attack = Math.min(1, t / 0.005);
    const env = attack * Math.exp(-t / 0.085);
    const sample =
      (Math.sin(TWO_PI * freqHz * t) +
        0.11 * Math.exp(-t / 0.025) * Math.sin(TWO_PI * freqHz * 2 * t)) *
      amplitude *
      env;
    const idx = (startSample + n) % totalSamples;
    buffer[idx] = (buffer[idx] ?? 0) + sample;
  }
}

/**
 * Adds an ultra-gentle sub bass pulse circularly into `buffer`.
 */
function addCircularSubPulse(
  buffer: Float32Array,
  sampleRate: number,
  onsetSec: number,
  freqHz: number,
  amplitude: number
): void {
  const totalSamples = buffer.length;
  const startSample = Math.round(onsetSec * sampleRate);
  const noteSamples = Math.round(0.62 * sampleRate);

  for (let n = 0; n < noteSamples; n++) {
    const t = n / sampleRate;
    const attack = Math.min(1, t / 0.028);
    const tail =
      n > noteSamples - Math.round(0.08 * sampleRate)
        ? (noteSamples - n) / Math.max(1, Math.round(0.08 * sampleRate))
        : 1;
    const env = attack * tail * Math.exp(-t / 0.28);
    const sample = Math.sin(TWO_PI * freqHz * t) * amplitude * env;
    const idx = (startSample + n) % totalSamples;
    buffer[idx] = (buffer[idx] ?? 0) + sample;
  }
}

/**
 * Adds a subtle muted warm thump (kick-like soft pulse) circularly into `buffer`.
 */
function addCircularSoftThump(
  buffer: Float32Array,
  sampleRate: number,
  onsetSec: number,
  amplitude: number
): void {
  const totalSamples = buffer.length;
  const startSample = Math.round(onsetSec * sampleRate);
  const noteSamples = Math.round(0.14 * sampleRate);
  let phase = 0;

  for (let n = 0; n < noteSamples; n++) {
    const t = n / sampleRate;
    const freq = 48 + 42 * Math.exp(-t / 0.026);
    phase += (TWO_PI * freq) / sampleRate;
    const attack = Math.min(1, t / 0.005);
    const env = attack * Math.exp(-t / 0.044);
    const idx = (startSample + n) % totalSamples;
    buffer[idx] = (buffer[idx] ?? 0) + Math.sin(phase) * amplitude * env;
  }
}

/**
 * `bed.wav` (~17.14s = exact 8 bars / 32 beats at 112 BPM, 378,000 samples @ 22.05kHz mono):
 * Warm subtle editorial lo-fi pulse (muted Rhodes chords + delicate marimba pulse +
 * ultra-gentle sub pulse, low-pass smoothed, normalized to ~-18 dBFS, 100% seamless loop).
 */
function synthesizeAmbientBed(): Buffer {
  const bpm = 112;
  const totalBeats = 32; // 8 bars of 4/4
  const beatSec = 60 / bpm;
  // Exact integer: (32 * 60 / 112) * 22050 = 378000 samples
  const totalSamples = Math.round(totalBeats * beatSec * BED_SAMPLE_RATE);
  const out = new Float32Array(totalSamples);

  // Warm editorial Dm9 -> Bbmaj7 -> Fmaj9 -> C6/9 progression (2 bars each, low-mid register)
  const chords = [
    {
      startBeat: 0,
      bassHz: 73.42, // D2
      voicing: [146.83, 174.61, 220.0, 261.63, 329.63], // D3 F3 A3 C4 E4
      arp: [220.0, 261.63, 329.63, 261.63, 293.66, 261.63, 220.0, 174.61],
    },
    {
      startBeat: 8,
      bassHz: 58.27, // Bb1 (paired with Bb2 warmth)
      voicing: [116.54, 146.83, 174.61, 220.0, 261.63], // Bb2 D3 F3 A3 C4
      arp: [174.61, 220.0, 261.63, 220.0, 293.66, 220.0, 174.61, 146.83],
    },
    {
      startBeat: 16,
      bassHz: 87.31, // F2
      voicing: [174.61, 220.0, 261.63, 329.63, 392.0], // F3 A3 C4 E4 G4
      arp: [261.63, 329.63, 392.0, 329.63, 261.63, 220.0, 261.63, 329.63],
    },
    {
      startBeat: 24,
      bassHz: 65.41, // C2
      voicing: [130.81, 164.81, 196.0, 220.0, 293.66], // C3 E3 G3 A3 D4
      arp: [196.0, 220.0, 293.66, 220.0, 261.63, 220.0, 196.0, 164.81],
    },
  ];

  for (const chord of chords) {
    // 1. Warm Rhodes chord swells on beat 0 and gentle re-voicing on beat 4
    for (const barOffset of [0, 4]) {
      const onsetSec = (chord.startBeat + barOffset) * beatSec;
      const ampScale = barOffset === 0 ? 1.0 : 0.72;
      chord.voicing.forEach((freq, idx) => {
        // Subtle 14ms strum spread for natural human feel
        addCircularRhodesNote(
          out,
          BED_SAMPLE_RATE,
          onsetSec + idx * 0.014,
          freq,
          beatSec * 4.2,
          0.11 * ampScale,
          1.45
        );
      });
    }

    // 2. Soft editorial marimba quarter/eighth pulse for forward momentum
    for (let step = 0; step < 8; step++) {
      const freq = chord.arp[step] ?? chord.voicing[2] ?? 220;
      const accent = step % 2 === 0 ? 0.105 : 0.068;
      // Subtle syncopation on steps 2 & 6
      const beatPos = chord.startBeat + step + (step === 3 || step === 7 ? 0.5 : 0);
      addCircularMarimbaPluck(out, BED_SAMPLE_RATE, beatPos * beatSec, freq, accent);
    }

    // 3. Gentle warm sub bass pulse on beats 0, 2, 4, 6
    for (const subBeat of [0, 2, 4, 6]) {
      const onsetSec = (chord.startBeat + subBeat) * beatSec;
      const amp = subBeat % 4 === 0 ? 0.24 : 0.16;
      addCircularSubPulse(out, BED_SAMPLE_RATE, onsetSec, chord.bassHz, amp);
      // Warm octave companion for tiny phone speakers that roll off < 80Hz
      addCircularSubPulse(
        out,
        BED_SAMPLE_RATE,
        onsetSec,
        chord.bassHz * 2,
        amp * 0.42
      );
    }

    // 4. Ultra-soft low-passed editorial thump on beats 0 & 4 (and lighter on 2 & 6)
    for (const beat of [0, 2, 4, 6]) {
      const onsetSec = (chord.startBeat + beat) * beatSec;
      addCircularSoftThump(
        out,
        BED_SAMPLE_RATE,
        onsetSec,
        beat % 4 === 0 ? 0.16 : 0.09
      );
    }
  }

  removeDcOffset(out);
  // Pre-warmed circular warm low-pass at 1400 Hz: velvety, zero piercing highs, seamless loop
  applyWarmLowPass(out, BED_SAMPLE_RATE, 1400, true);
  removeDcOffset(out);
  normalizeRmsDbfs(out, -18, 0.48);

  return encodeMono16BitWav(out, BED_SAMPLE_RATE);
}

const GENERATORS: Record<SfxFileName, () => Buffer> = {
  "whoosh.wav": synthesizeWhoosh,
  "pop.wav": synthesizePop,
  "tick.wav": synthesizeTick,
  "chime.wav": synthesizeChime,
  "bed.wav": synthesizeAmbientBed,
};

/**
 * Ensures all 5 programmatic WAV SFX + ambient bed files exist inside `<publicDir>/audio-fx/`.
 * Skips valid existing files unless `options.force` is true.
 */
export function ensureSfxAssets(
  publicDir = PUBLIC_DIR,
  options: { force?: boolean } = {}
): GeneratedSfxResult {
  const targetDir = path.join(publicDir, SFX_SUBDIR);
  fs.mkdirSync(targetDir, { recursive: true });

  const files = {} as Record<SfxFileName, string>;
  const created: SfxFileName[] = [];
  const skipped: SfxFileName[] = [];

  for (const fileName of SFX_FILES) {
    const filePath = path.join(targetDir, fileName);
    files[fileName] = filePath;

    const alreadyValid =
      !options.force &&
      fs.existsSync(filePath) &&
      fs.statSync(filePath).size > 44;

    if (alreadyValid) {
      skipped.push(fileName);
      continue;
    }

    const wavBuffer = GENERATORS[fileName]();
    fs.writeFileSync(filePath, wavBuffer);
    created.push(fileName);
  }

  return {
    dir: targetDir,
    files,
    created,
    skipped,
  };
}

function main(): void {
  const { flags } = parseCliArgs(process.argv.slice(2));
  const force = Boolean(flags.force);
  const result = ensureSfxAssets(PUBLIC_DIR, { force });

  console.log(`Audio FX directory: ${result.dir}`);
  for (const fileName of SFX_FILES) {
    const filePath = result.files[fileName];
    const sizeKb = (fs.statSync(filePath).size / 1024).toFixed(1);
    const status = result.created.includes(fileName) ? "generated" : "cached";
    console.log(`  ✓ ${fileName.padEnd(12)} ${sizeKb.padStart(6)} KB (${status})`);
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main();
}
