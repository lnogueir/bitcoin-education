import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  SafeRelativeAudioPathSchema,
  ShortScriptSchema,
  TimingManifestSchema,
  type ShortScript,
} from "../src/schema/episode";
import {
  BREATH_PAD_SEC,
  DEFAULT_WPM,
  HALF_TRANSITION_FRAMES,
  SCENE_TRANSITION_FRAMES,
  chunkWordTimings,
  countWords,
  estimateSpeakingDurationSec,
  estimateWordTimings,
  getSceneAudioOffsetFrames,
  getSceneDurationFrames,
  getSceneSpokenFrames,
  getSceneTimelineSpans,
  getTotalDurationFrames,
  isContinuousTrackTiming,
  sanitizeCompositionId,
} from "../src/lib/timing";
import {
  assertPathInside,
  assertSafeSlug,
  parseCliArgs,
  resolveShortTarget,
} from "../scripts/lib/content-loader";
import {
  assertValidVoiceName,
  deriveWordTimingsFromSentences,
  formatEdgePitchHz,
  parseWavDurationSec,
  rateWpmToEdgeDelta,
  shiftWordTimings,
} from "../scripts/lib/audio-utils";
import {
  DEFAULT_SPEECH_RATE_WPM,
  FINAL_SCENE_TAIL_PAD_SEC,
  alignContinuousWordTimingsToScenes,
  alignmentToWordTimings,
  hasSufficientWordTimings,
  normalizeNarrationKey,
  parseRateWpm,
  parseRequestedProvider,
  parseSynthesisMode,
  resolveEdgeTtsVoice,
} from "../scripts/generate-voice";
import {
  SFX_FILES,
  ensureSfxAssets,
} from "../scripts/generate-sfx";
import { lintShortForRetention } from "../scripts/validate-content";
import {
  buildLocalizedTemplate,
  enforceLocalizationInvariants,
  normalizeLocaleCode,
} from "../scripts/localize";

function makeValidShort(): ShortScript {
  return {
    id: "separation-of-money-and-state",
    episode: "ep01-second-enlightenment",
    locale: "en",
    series: "THE SECOND ENLIGHTENMENT",
    title: "The Unfinished Enlightenment",
    hook: "We separated church and state, but left money centralized.",
    bridge: "history-philosophy",
    cta: {
      headline: "Learn First Principles",
      subline: "Follow for calm Bitcoin education.",
    },
    social: {
      youtubeTitle: "The Unfinished Enlightenment",
      description: "Why separation of money and state matters.",
      hashtags: ["#Bitcoin", "#History"],
    },
    scenes: [
      {
        id: "s1-hook",
        type: "title-card",
        accent: "gold",
        durationSec: 5.5,
        narration: "Three hundred years ago we separated church and state.",
        visual: {
          kicker: "HISTORY",
          headline: "The Unfinished Enlightenment",
          subtitle: "One monopoly remained untouched.",
        },
      },
      {
        id: "s2-quote",
        type: "quote-moment",
        accent: "ivory",
        durationSec: 6.5,
        narration: "Hayek argued money must leave government hands.",
        visual: {
          quote:
            "We shall never have good money before we take it from government.",
          author: "Friedrich Hayek",
          year: "1984",
          context: "Nobel Laureate",
        },
      },
      {
        id: "s3-compare",
        type: "split-compare",
        accent: "crimson",
        durationSec: 7.0,
        narration: "Fiat relies on committees. Bitcoin relies on verification.",
        visual: {
          heading: "TWO SYSTEMS",
          left: {
            label: "Fiat",
            badge: "UNLIMITED",
            tone: "crimson",
            points: ["Expandable supply", "Permissioned rails"],
          },
          right: {
            label: "Bitcoin",
            badge: "21M CAP",
            tone: "gold",
            points: ["Fixed supply", "Open verification"],
          },
        },
      },
      {
        id: "s4-stat",
        type: "stat-reveal",
        accent: "gold",
        durationSec: 6.0,
        narration: "Only twenty-one million bitcoin will ever exist.",
        visual: {
          kicker: "SCARCITY",
          value: "21,000,000",
          unit: "BTC MAX",
          label: "Hard Cap",
          comparison: {
            fromLabel: "1971 M2",
            fromValue: 0.7,
            toLabel: "2024 M2",
            toValue: 21.2,
            unit: "T",
          },
        },
      },
      {
        id: "s5-timeline",
        type: "timeline",
        accent: "gold",
        durationSec: 7.0,
        narration: "From Bretton Woods to the Genesis Block.",
        visual: {
          heading: "MONETARY TIMELINE",
          items: [
            { year: "1944", title: "Bretton Woods" },
            { year: "1971", title: "Gold Window Closed" },
            { year: "2009", title: "Bitcoin Genesis Block", highlight: true },
          ],
        },
      },
      {
        id: "s6-diagram",
        type: "diagram-flow",
        accent: "gold",
        durationSec: 6.5,
        narration: "Peer-to-peer networks remove single points of failure.",
        visual: {
          heading: "TOPOLOGY",
          mode: "centralized-vs-p2p",
          caption: "Decentralized verification",
        },
      },
      {
        id: "s7-cta",
        type: "call-to-action",
        accent: "emerald",
        durationSec: 5.0,
        narration: "Follow the series to learn more.",
        visual: {
          headline: "Protect Your Time",
          subline: "Follow for Episode 2",
          thesisTag: "FIRST PRINCIPLES",
        },
      },
    ],
  };
}

function makePlainEnglishShort(): ShortScript {
  const narrations = [
    "Ever wonder why your grocery cart costs twice as much for the exact same food?",
    "Prices did not just climb alone. The money in your pocket got stretched much thinner.",
    "Over the last twenty years, trillions of brand-new bills were printed into everyday life.",
    "Every extra bill quietly shrinks the hours you worked so hard to put aside.",
    "Paper money has no upper limit at all. Bitcoin runs on one fixed rule.",
    "Only twenty-one million bitcoin will ever exist, locked into open math from day one.",
    "Thousands of independent computers check that rule every ten minutes right out in the open.",
    "Your savings represent your time. Follow along to see what happens when banks hit print.",
  ];

  const moods = [
    "pop",
    "light",
    "deep",
    "alert",
    "light",
    "deep",
    "light",
    "deep",
  ] as const;

  const icons = [
    "flame",
    "money",
    "snowball",
    "clock",
    "scale",
    "bitcoin",
    "globe",
    "shield",
  ] as const;

  return ShortScriptSchema.parse({
    id: "why-groceries-cost-more",
    episode: "ep01-plain-money",
    locale: "en",
    series: "PLAIN MONEY",
    title: "Why Your Grocery Cart Costs More",
    hook: "Ever wonder why your grocery cart costs twice as much for the exact same food?",
    bridge: "everyday-economics",
    cta: {
      headline: "Protect Your Time",
      subline: "Follow for clear money truths every week.",
    },
    social: {
      youtubeTitle: "Why Your Grocery Cart Costs More | Plain Money",
      description: "A simple look at why prices keep climbing and how fixed rules work.",
      hashtags: ["#Bitcoin", "#Money", "#PlainMoney"],
    },
    scenes: narrations.map((narration, idx) => ({
      id: `beat-${idx + 1}`,
      type: "punch-beat" as const,
      accent: idx % 2 === 0 ? ("orange" as const) : ("cobalt" as const),
      canvas: moods[idx],
      sfx: idx === narrations.length - 1 ? ("chime" as const) : ("pop" as const),
      durationSec: 5.2,
      narration,
      visual: {
        icon: icons[idx],
        kicker: "PLAIN MONEY",
        headline: `Clear Money Point ${idx + 1}`,
        highlightWord: "Money",
        subtext: "Simple everyday truth.",
      },
    })),
  });
}

test("ShortScriptSchema accepts all 8 scene types, bitcoin icon, canvas/sfx/accents, and enforces 100-char youtubeTitle max", () => {
  const short = makeValidShort();
  const parsed = ShortScriptSchema.parse(short);
  assert.equal(parsed.id, short.id);
  assert.equal(parsed.scenes.length, 7);
  assert.equal(parsed.locale, "en");

  // Validate new punch-beat scene with bitcoin icon, canvas moods, sfx cues, and orange/cobalt accents
  const withPunchBeat = makeValidShort();
  withPunchBeat.scenes.push({
    id: "s8-punch",
    type: "punch-beat",
    accent: "orange",
    canvas: "pop",
    sfx: "pop",
    durationSec: 4.8,
    narration: "Here is the one fixed rule nobody explains.",
    visual: {
      icon: "bitcoin",
      kicker: "PLAIN MONEY",
      headline: "21 Million Forever",
      highlightWord: "21 Million",
      subtext: "Built into open math.",
    },
  });
  withPunchBeat.scenes[0] = {
    id: "s1-hook",
    type: "title-card",
    accent: "cobalt",
    canvas: "light",
    sfx: "whoosh",
    durationSec: 5.5,
    narration: "Three hundred years ago we separated church and state.",
    visual: {
      kicker: "HISTORY",
      headline: "The Unfinished Enlightenment",
      subtitle: "One monopoly remained untouched.",
    },
  };
  const parsedEight = ShortScriptSchema.parse(withPunchBeat);
  assert.equal(parsedEight.scenes.length, 8);
  assert.equal(parsedEight.scenes[7]?.type, "punch-beat");
  assert.equal(parsedEight.scenes[7]?.canvas, "pop");
  assert.equal(parsedEight.scenes[7]?.sfx, "pop");
  if (parsedEight.scenes[7]?.type === "punch-beat") {
    assert.equal(parsedEight.scenes[7].visual.icon, "bitcoin");
  }

  const overlongTitle = makeValidShort();
  overlongTitle.social.youtubeTitle = "A".repeat(101);
  assert.equal(ShortScriptSchema.safeParse(overlongTitle).success, false);
});

test("ShortScriptSchema rejects duplicate scene IDs", () => {
  const short = makeValidShort();
  short.scenes[1] = {
    ...short.scenes[1]!,
    id: short.scenes[0]!.id,
  };
  const result = ShortScriptSchema.safeParse(short);
  assert.equal(result.success, false);
  if (!result.success) {
    assert.ok(
      result.error.issues.some((i) => i.message.includes("Duplicate scene id"))
    );
  }
});

test("ShortScriptSchema enforces min 3 and max 18 scenes", () => {
  const tooShort = makeValidShort();
  tooShort.scenes = tooShort.scenes.slice(0, 2);
  assert.equal(ShortScriptSchema.safeParse(tooShort).success, false);

  const maxAllowed = makeValidShort();
  maxAllowed.scenes = Array.from({ length: 18 }, (_, i) => ({
    id: `scene-${i}`,
    type: "punch-beat" as const,
    accent: i % 2 === 0 ? ("orange" as const) : ("cobalt" as const),
    canvas: i % 2 === 0 ? ("light" as const) : ("deep" as const),
    sfx: "pop" as const,
    durationSec: 3.5,
    narration: "Short test beat narration.",
    visual: { icon: "bolt" as const, headline: `Beat ${i}` },
  }));
  assert.equal(ShortScriptSchema.safeParse(maxAllowed).success, true);

  const tooLong = makeValidShort();
  tooLong.scenes = Array.from({ length: 19 }, (_, i) => ({
    id: `scene-${i}`,
    type: "title-card" as const,
    accent: "gold" as const,
    durationSec: 4,
    narration: "Test narration.",
    visual: { headline: `Headline ${i}` },
  }));
  assert.equal(ShortScriptSchema.safeParse(tooLong).success, false);
});

test("ShortScriptSchema accepts all 4 diagram-flow modes", () => {
  const modes = [
    "centralized-vs-p2p",
    "debt-snowball",
    "scarcity-bottles",
    "asset-matrix",
  ] as const;

  for (const mode of modes) {
    const short = makeValidShort();
    short.scenes[5] = {
      id: "s6-diagram",
      type: "diagram-flow",
      accent: "gold",
      durationSec: 6.5,
      narration: "Diagram narration.",
      visual: { mode },
    };
    assert.equal(ShortScriptSchema.safeParse(short).success, true);
  }
});

test("TimingManifestSchema validates safe relative audioFile paths and computes continuous canvas total frames", () => {
  assert.equal(BREATH_PAD_SEC, 0.22);
  assert.equal(SCENE_TRANSITION_FRAMES, 12);
  assert.equal(HALF_TRANSITION_FRAMES, 6);
  assert.equal(DEFAULT_WPM, 170);
  assert.equal(getSceneAudioOffsetFrames(0, false), 0);
  assert.equal(getSceneAudioOffsetFrames(1, false), 0);
  assert.equal(getSceneAudioOffsetFrames(0, true), 0);
  assert.equal(getSceneAudioOffsetFrames(1, true), 0);

  const short = makeValidShort();
  const manifest = TimingManifestSchema.parse({
    shortId: short.id,
    provider: "macos-say",
    voice: "Daniel",
    fps: 30,
    scenes: {
      "s1-hook": {
        audioFile: "audio/ep01/short/s1-hook.wav",
        durationSec: 6.0,
        wordTimings: [{ word: "Three", startSec: 0, endSec: 0.4 }],
      },
    },
  });

  assert.equal(manifest.fps, 30);
  assert.equal(isContinuousTrackTiming(manifest), false);

  // Continuous living canvas: clean sequential [startFrame, endFrame) spans, audioOffsetFrames = 0,
  // total duration equals exact sum of spoken scene frames.
  const spokenSum = short.scenes.reduce(
    (sum, scene) => sum + getSceneSpokenFrames(scene, manifest, 30),
    0
  );
  const sequenceSum = short.scenes.reduce(
    (sum, scene, idx) => sum + getSceneDurationFrames(scene, manifest, 30, idx),
    0
  );
  assert.equal(spokenSum, 1320);
  assert.equal(sequenceSum, 1320);
  assert.equal(getTotalDurationFrames(short, manifest, 30), 1320);

  const spans = getSceneTimelineSpans(short, manifest, 30);
  assert.equal(spans.length, short.scenes.length);
  assert.equal(spans[0]?.startFrame, 0);
  assert.equal(spans[0]?.audioOffsetFrames, 0);
  assert.equal(spans[spans.length - 1]?.endFrame, 1320);
  for (let i = 1; i < spans.length; i++) {
    const prev = spans[i - 1]!;
    const cur = spans[i]!;
    assert.equal(cur.audioOffsetFrames, 0);
    assert.equal(cur.durationFrames, cur.spokenFrames);
    assert.equal(
      cur.startFrame,
      prev.endFrame,
      `Scene ${cur.id} should start seamlessly on the exact frame ${prev.id} ends`
    );
  }

  // Verify the same invariant scales cleanly for an 8-scene smooth-flow short
  const eightSceneShort = makePlainEnglishShort();
  const eightSpokenSum = eightSceneShort.scenes.reduce(
    (sum, scene) => sum + getSceneSpokenFrames(scene, null, 30),
    0
  );
  const eightSpans = getSceneTimelineSpans(eightSceneShort, null, 30);
  assert.equal(getTotalDurationFrames(eightSceneShort, null, 30), eightSpokenSum);
  assert.equal(eightSpans[eightSpans.length - 1]?.endFrame, eightSpokenSum);

  // Reject unsafe audioFile / fullTrackAudioFile paths
  const badPaths = [
    "/etc/passwd",
    "../secret.wav",
    "audio/../../etc/passwd",
    "audio\\ep01\\s1.wav",
    "audio//double-slash.wav",
    "./audio/s1.wav",
  ];
  for (const badPath of badPaths) {
    assert.equal(
      SafeRelativeAudioPathSchema.safeParse(badPath).success,
      false,
      `Expected "${badPath}" to be rejected`
    );
    assert.equal(
      TimingManifestSchema.safeParse({
        shortId: short.id,
        provider: "edge-tts",
        voice: "en-US-ChristopherNeural",
        fps: 30,
        fullTrackAudioFile: badPath,
        scenes: {
          "s1-hook": { durationSec: 4.0, wordTimings: [] },
        },
      }).success,
      false,
      `Expected fullTrackAudioFile "${badPath}" to be rejected`
    );
  }
});

test("continuous fullTrackAudioFile timeline produces contiguous [F_i, F_{i+1}) spans with zero caption drift", () => {
  const short = makeValidShort();
  short.scenes = short.scenes.slice(0, 3);

  const continuousManifest = TimingManifestSchema.parse({
    shortId: short.id,
    provider: "edge-tts",
    voice: "en-US-ChristopherNeural",
    fps: 30,
    fullTrackAudioFile: "audio/ep01/short/full-track.mp3",
    scenes: {
      [short.scenes[0]!.id]: {
        startSec: 0,
        endSec: 4.0,
        durationSec: 4.0,
        wordTimings: [{ word: "Three", startSec: 0.05, endSec: 0.4 }],
      },
      [short.scenes[1]!.id]: {
        startSec: 4.0,
        endSec: 9.5,
        durationSec: 5.5,
        wordTimings: [{ word: "Hayek", startSec: 0.15, endSec: 0.5 }],
      },
      [short.scenes[2]!.id]: {
        startSec: 9.5,
        endSec: 14.4,
        durationSec: 4.9,
        wordTimings: [{ word: "Fiat", startSec: 0.15, endSec: 0.5 }],
      },
    },
  });

  assert.equal(isContinuousTrackTiming(continuousManifest), true);
  const spans = getSceneTimelineSpans(short, continuousManifest, 30);
  const totalFrames = getTotalDurationFrames(short, continuousManifest, 30);

  // Exact global boundaries: 0 -> 120 -> 285 -> 432
  assert.equal(totalFrames, 432);
  assert.equal(spans.length, 3);

  // Scene 0: [0, 120)
  assert.equal(spans[0]?.startFrame, 0);
  assert.equal(spans[0]?.endFrame, 120);
  assert.equal(spans[0]?.audioOffsetFrames, 0);
  assert.equal(spans[0]?.spokenFrames, 120);
  assert.equal(spans[0]?.durationFrames, 120);

  // Scene 1: [120, 285)
  assert.equal(spans[1]?.startFrame, 120);
  assert.equal(spans[1]?.endFrame, 285);
  assert.equal(spans[1]?.audioOffsetFrames, 0);
  assert.equal(spans[1]?.spokenFrames, 165);
  assert.equal(spans[1]?.durationFrames, 165);

  // Scene 2: [285, 432)
  assert.equal(spans[2]?.startFrame, 285);
  assert.equal(spans[2]?.endFrame, 432);
  assert.equal(spans[2]?.audioOffsetFrames, 0);
  assert.equal(spans[2]?.spokenFrames, 147);
  assert.equal(spans[2]?.durationFrames, 147);

  // Continuous canvas identity: contiguous non-overlapping beats sum directly to totalFrames
  const sumDurationFrames = spans.reduce((s, sp) => s + sp.durationFrames, 0);
  assert.equal(sumDurationFrames, totalFrames);
  for (let i = 1; i < spans.length; i++) {
    assert.equal(spans[i]!.startFrame, spans[i - 1]!.endFrame);
  }
});

test("alignContinuousWordTimingsToScenes aligns contractions, numbers/currency, and exact breath midpoints", () => {
  const scenes = [
    { id: "s1", narration: "In 1971, a burger cost $1.05." },
    {
      id: "s2",
      narration: "Now it's over $40 trillion — twenty-one million changes everything.",
    },
    { id: "s3", narration: "Don't miss what happens next." },
  ];

  // Realistic edge-tts WordBoundary stream with expanded years/currency, split contractions, and natural breath gaps
  const wordTimings = [
    // Scene 0 (0.00 -> 2.40)
    { word: "In", startSec: 0.0, endSec: 0.18 },
    { word: "nineteen", startSec: 0.2, endSec: 0.5 },
    { word: "seventy", startSec: 0.5, endSec: 0.8 },
    { word: "one", startSec: 0.8, endSec: 1.0 },
    { word: "a", startSec: 1.05, endSec: 1.12 },
    { word: "burger", startSec: 1.12, endSec: 1.45 },
    { word: "cost", startSec: 1.45, endSec: 1.72 },
    { word: "one", startSec: 1.75, endSec: 1.9 },
    { word: "dollar", startSec: 1.9, endSec: 2.08 },
    { word: "and", startSec: 2.08, endSec: 2.16 },
    { word: "five", startSec: 2.16, endSec: 2.28 },
    { word: "cents", startSec: 2.28, endSec: 2.4 },
    // Natural 0.40s breath gap: 2.40 -> 2.80 (exact midpoint = 2.60)
    // Scene 1 (2.80 -> 6.20)
    { word: "Now", startSec: 2.8, endSec: 3.0 },
    { word: "it", startSec: 3.0, endSec: 3.1 },
    { word: "s", startSec: 3.1, endSec: 3.2 },
    { word: "over", startSec: 3.2, endSec: 3.48 },
    { word: "$", startSec: 3.5, endSec: 3.55 },
    { word: "40", startSec: 3.55, endSec: 3.85 },
    { word: "trillion", startSec: 3.85, endSec: 4.35 },
    { word: "twenty", startSec: 4.45, endSec: 4.72 },
    { word: "one", startSec: 4.72, endSec: 4.92 },
    { word: "million", startSec: 4.92, endSec: 5.32 },
    { word: "changes", startSec: 5.32, endSec: 5.72 },
    { word: "everything", startSec: 5.72, endSec: 6.2 },
    // Natural 0.40s breath gap: 6.20 -> 6.60 (exact midpoint = 6.40)
    // Scene 2 (6.60 -> 8.00)
    { word: "Don't", startSec: 6.6, endSec: 6.86 },
    { word: "miss", startSec: 6.86, endSec: 7.1 },
    { word: "what", startSec: 7.1, endSec: 7.3 },
    { word: "happens", startSec: 7.3, endSec: 7.66 },
    { word: "next", startSec: 7.66, endSec: 8.0 },
  ];

  assert.equal(FINAL_SCENE_TAIL_PAD_SEC, 0.4);
  const aligned = alignContinuousWordTimingsToScenes(scenes, wordTimings, 8.1);
  assert.equal(aligned.length, 3);

  // Scene 0: [0, 2.60]
  assert.equal(aligned[0]?.sceneId, "s1");
  assert.equal(aligned[0]?.startSec, 0);
  assert.equal(aligned[0]?.endSec, 2.6);
  assert.equal(aligned[0]?.durationSec, 2.6);
  assert.equal(aligned[0]?.wordTimings[0]?.word, "In");
  assert.equal(aligned[0]?.wordTimings.at(-1)?.word, "cents");

  // Scene 1: [2.60, 6.40] with scene-local timestamps shifted by -2.60
  assert.equal(aligned[1]?.sceneId, "s2");
  assert.equal(aligned[1]?.startSec, 2.6);
  assert.equal(aligned[1]?.endSec, 6.4);
  assert.equal(aligned[1]?.durationSec, 3.8);
  assert.equal(aligned[1]?.wordTimings[0]?.word, "Now");
  assert.equal(aligned[1]?.wordTimings[0]?.startSec, 0.2);
  assert.equal(aligned[1]?.wordTimings.at(-1)?.word, "everything");

  // Scene 2: [6.40, 8.50] (8.10 audio + 0.40 visual tail breath)
  assert.equal(aligned[2]?.sceneId, "s3");
  assert.equal(aligned[2]?.startSec, 6.4);
  assert.equal(aligned[2]?.endSec, 8.5);
  assert.equal(aligned[2]?.durationSec, 2.1);
  assert.equal(aligned[2]?.wordTimings[0]?.word, "Don't");
  assert.equal(aligned[2]?.wordTimings[0]?.startSec, 0.2);
  assert.equal(aligned[2]?.wordTimings.at(-1)?.word, "next");

  // Every local word timing stays strictly inside [0, scene.durationSec] and monotonic
  for (const scene of aligned) {
    for (let i = 0; i < scene.wordTimings.length; i++) {
      const wt = scene.wordTimings[i]!;
      assert.ok(wt.startSec >= 0);
      assert.ok(wt.endSec > wt.startSec);
      assert.ok(wt.endSec <= scene.durationSec);
      if (i > 0) {
        assert.ok(wt.startSec >= scene.wordTimings[i - 1]!.startSec);
      }
    }
  }
});

test("alignContinuousWordTimingsToScenes recovers from cursor overshoot and keeps leading expanded numbers in scene i+1", () => {
  // Case 1: cursor overshoots past scene 1 start when a trailing word matches inside scene 1
  const overshootAligned = alignContinuousWordTimingsToScenes(
    [
      { id: "overshoot-a", narration: "Prices jumped 500% fast." },
      { id: "overshoot-b", narration: "Watch fast changes reshape money." },
    ],
    [
      { word: "Prices", startSec: 0.0, endSec: 0.3 },
      { word: "jumped", startSec: 0.3, endSec: 0.6 },
      { word: "five", startSec: 0.6, endSec: 0.85 },
      { word: "hundred", startSec: 0.85, endSec: 1.15 },
      { word: "percent", startSec: 1.15, endSec: 1.5 },
      // Breath gap 1.50 -> 1.90 (exact midpoint = 1.70)
      { word: "Watch", startSec: 1.9, endSec: 2.2 },
      { word: "fast", startSec: 2.2, endSec: 2.45 },
      { word: "changes", startSec: 2.45, endSec: 2.85 },
      { word: "reshape", startSec: 2.85, endSec: 3.25 },
      { word: "money", startSec: 3.25, endSec: 3.6 },
    ],
    3.6
  );

  assert.equal(overshootAligned[0]?.endSec, 1.7);
  assert.equal(overshootAligned[0]?.wordTimings.at(-1)?.word, "percent");
  assert.equal(overshootAligned[1]?.startSec, 1.7);
  assert.equal(overshootAligned[1]?.wordTimings[0]?.word, "Watch");
  assert.equal(overshootAligned[1]?.wordTimings[0]?.startSec, 0.2);

  // Case 2: scene 1 starts with expanded year `1971` followed by a dramatic pause before `changed`;
  // strict `g < j1` ensures `nineteen seventy one` stays at the start of scene 1 instead of scene 0.
  const leadingNumberAligned = alignContinuousWordTimingsToScenes(
    [
      { id: "lead-a", narration: "Everything broke quietly." },
      { id: "lead-b", narration: "1971 changed the rules forever." },
    ],
    [
      { word: "Everything", startSec: 0.0, endSec: 0.45 },
      { word: "broke", startSec: 0.45, endSec: 0.75 },
      { word: "quietly", startSec: 0.75, endSec: 1.2 },
      // Natural 0.40s breath before expanded year (exact midpoint = 1.40)
      { word: "nineteen", startSec: 1.6, endSec: 1.95 },
      { word: "seventy", startSec: 1.95, endSec: 2.3 },
      { word: "one", startSec: 2.3, endSec: 2.5 },
      // Dramatic 0.50s pause before `changed` — must NOT pull `nineteen seventy one` into scene 0
      { word: "changed", startSec: 3.0, endSec: 3.4 },
      { word: "the", startSec: 3.4, endSec: 3.55 },
      { word: "rules", startSec: 3.55, endSec: 3.9 },
      { word: "forever", startSec: 3.9, endSec: 4.3 },
    ],
    4.3
  );

  assert.equal(leadingNumberAligned[0]?.endSec, 1.4);
  assert.equal(leadingNumberAligned[0]?.wordTimings.at(-1)?.word, "quietly");
  assert.equal(leadingNumberAligned[1]?.startSec, 1.4);
  assert.equal(leadingNumberAligned[1]?.wordTimings[0]?.word, "nineteen");
  assert.equal(leadingNumberAligned[1]?.wordTimings[0]?.startSec, 0.2);
});

test("estimateWordTimings produces monotonic timestamps within duration", () => {
  const narration =
    "Money is stored human time. Never forget what you trade for it.";
  const timings = estimateWordTimings(narration, 5.0);

  assert.equal(timings.length, countWords(narration));
  for (let i = 0; i < timings.length; i++) {
    const cur = timings[i]!;
    assert.ok(cur.startSec >= 0);
    assert.ok(cur.endSec > cur.startSec);
    assert.ok(cur.endSec <= 5.0);
    if (i > 0) {
      assert.ok(cur.startSec >= timings[i - 1]!.endSec - 0.002);
    }
  }
  assert.ok(estimateSpeakingDurationSec(narration) > 2);
});

test("chunkWordTimings preserves all words in compact caption chunks", () => {
  const narration =
    "Three hundred years ago, the Enlightenment separated church and state, yet money stayed centralized.";
  const timings = estimateWordTimings(narration, 6.0);
  const chunks = chunkWordTimings(timings, 5, 32);

  assert.ok(chunks.length >= 3);
  for (const chunk of chunks) {
    assert.ok(chunk.words.length >= 1 && chunk.words.length <= 5);
    assert.ok(chunk.endSec >= chunk.startSec);
  }
  const reconstructed = chunks
    .flatMap((c) => c.words.map((w) => w.word))
    .join(" ");
  assert.equal(reconstructed, narration);
});

test("lintShortForRetention enforces smooth-flow thresholds and catches jargon, slow scenes, and long sentences", () => {
  const cleanShort = makePlainEnglishShort();
  const cleanLint = lintShortForRetention(cleanShort);
  assert.deepEqual(cleanLint.warnings, []);
  assert.ok(
    cleanLint.estimatedDurationSec >= 34 && cleanLint.estimatedDurationSec <= 58
  );

  // Verify 7 scenes, <= 7.8s duration, natural everyday English ("pros and cons", "buying power"),
  // and a 20-word conversational sentence pass cleanly
  const sevenSceneSmooth = makePlainEnglishShort();
  sevenSceneSmooth.scenes = sevenSceneSmooth.scenes.slice(0, 7);
  sevenSceneSmooth.scenes[0] = {
    id: "beat-1",
    type: "punch-beat",
    accent: "orange",
    canvas: "pop",
    sfx: "pop",
    durationSec: 7.4,
    narration:
      "Every option has pros and cons, yet your buying power quietly shrinks whenever extra dollars flood the economy every year.",
    visual: {
      icon: "flame",
      kicker: "UNPRINTABLE",
      headline: "Why Carts Cost More",
      highlightWord: "Cost",
      subtext: "Clear everyday buying power check.",
    },
  };
  const sevenLint = lintShortForRetention(sevenSceneSmooth);
  assert.deepEqual(sevenLint.warnings, []);

  // Build a script that violates jargon, scene-count (< 7), scene-duration (> 7.8s), and sentence-length (> 20 words)
  const jargonyShort = makeValidShort();
  jargonyShort.scenes = jargonyShort.scenes.slice(0, 6);
  jargonyShort.scenes[0] = {
    id: "s1-hook",
    type: "title-card",
    accent: "gold",
    durationSec: 8.2,
    narration:
      "When national GDP rises alongside fiat debasement and quiet purchasing power dilution, ordinary people rarely notice how fast their savings disappear every year.",
    visual: {
      kicker: "FISCAL POLICY",
      headline: "GDP vs Fiat Debasement",
      subtitle: "Understanding bearer asset rules.",
    },
  };

  const lint = lintShortForRetention(jargonyShort);
  const codes = new Set(lint.warnings.map((w) => w.code));
  assert.ok(codes.has("jargon"), "Expected jargon warnings");
  assert.ok(codes.has("scene-count"), "Expected scene-count warning (< 7 scenes)");
  assert.ok(codes.has("scene-duration"), "Expected scene-duration warning (> 7.8s)");
  assert.ok(
    codes.has("sentence-length"),
    "Expected sentence-length warning (> 20 words)"
  );

  const jargonMessages = lint.warnings
    .filter((w) => w.code === "jargon")
    .map((w) => w.message);
  assert.ok(jargonMessages.some((m) => m.includes('"GDP"')));
  assert.ok(jargonMessages.some((m) => m.includes('"fiat"')));
  assert.ok(jargonMessages.some((m) => m.includes('"purchasing power"')));
  assert.ok(jargonMessages.some((m) => m.includes('"debasement"')));
});

test("ensureSfxAssets generates valid non-empty RIFF/WAVE PCM files and respects cache/force", () => {
  const tmpPublic = fs.mkdtempSync(path.join(os.tmpdir(), "btc-edu-sfx-"));
  try {
    const first = ensureSfxAssets(tmpPublic);
    assert.equal(first.created.length, SFX_FILES.length);
    assert.equal(first.skipped.length, 0);

    const expectedRanges: Record<(typeof SFX_FILES)[number], [number, number]> = {
      "whoosh.wav": [0.22, 0.3],
      "pop.wav": [0.11, 0.18],
      "tick.wav": [0.05, 0.1],
      "chime.wav": [0.6, 0.72],
      "bed.wav": [15.5, 18.0],
    };

    for (const fileName of SFX_FILES) {
      const filePath = first.files[fileName];
      assert.ok(fs.existsSync(filePath), `Missing ${fileName}`);

      const buf = fs.readFileSync(filePath);
      assert.ok(buf.length > 44, `${fileName} must have PCM data`);
      assert.equal(buf.toString("ascii", 0, 4), "RIFF");
      assert.equal(buf.toString("ascii", 8, 12), "WAVE");
      assert.equal(buf.toString("ascii", 12, 16), "fmt ");
      assert.equal(buf.readUInt16LE(20), 1, `${fileName} must be PCM format`);
      assert.equal(buf.readUInt16LE(34), 16, `${fileName} must be 16-bit`);

      const duration = parseWavDurationSec(filePath);
      const [minSec, maxSec] = expectedRanges[fileName];
      assert.ok(
        duration !== null && duration >= minSec && duration <= maxSec,
        `${fileName} duration ${duration}s outside expected [${minSec}, ${maxSec}]`
      );

      // Verify clean non-silent audio with no hard digital clipping or large DC offset
      let peak = 0;
      let sum = 0;
      const sampleCount = (buf.length - 44) / 2;
      for (let i = 0; i < sampleCount; i++) {
        const s = buf.readInt16LE(44 + i * 2);
        const abs = Math.abs(s);
        if (abs > peak) peak = abs;
        sum += s;
      }
      const meanAbs = Math.abs(sum / Math.max(1, sampleCount));
      assert.ok(peak > 500, `${fileName} appears silent (peak=${peak})`);
      assert.ok(peak <= 32700, `${fileName} clipped (peak=${peak})`);
      assert.ok(meanAbs < 50, `${fileName} has DC offset (mean=${meanAbs})`);
    }

    // Second invocation reuses cached files
    const second = ensureSfxAssets(tmpPublic);
    assert.equal(second.created.length, 0);
    assert.equal(second.skipped.length, SFX_FILES.length);

    // Force flag regenerates all 5 files
    const forced = ensureSfxAssets(tmpPublic, { force: true });
    assert.equal(forced.created.length, SFX_FILES.length);
  } finally {
    fs.rmSync(tmpPublic, { recursive: true, force: true });
  }
});

test("assertPathInside blocks traversal, sibling-prefix, and symlink escapes", () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "btc-edu-path-"));
  const baseDir = path.join(tmpRoot, "workspace");
  const siblingDir = path.join(tmpRoot, "workspace-evil");
  const outsideFile = path.join(siblingDir, "secret.json");
  const symlinkPath = path.join(baseDir, "escape-link");

  try {
    fs.mkdirSync(baseDir, { recursive: true });
    fs.mkdirSync(siblingDir, { recursive: true });
    fs.writeFileSync(outsideFile, "{}", "utf-8");
    fs.symlinkSync(siblingDir, symlinkPath);

    const inside = assertPathInside(
      baseDir,
      path.join(baseDir, "content/ep01/short.json")
    );
    assert.ok(inside.endsWith(path.join("content", "ep01", "short.json")));

    // Absolute outside path
    assert.throws(() => assertPathInside(baseDir, "/etc/passwd"), /Unsafe path/);
    // Relative .. traversal
    assert.throws(
      () => assertPathInside(baseDir, path.join(baseDir, "../../outside.json")),
      /Unsafe path/
    );
    // Sibling prefix collision (`workspace-evil` vs `workspace`)
    assert.throws(
      () => assertPathInside(baseDir, outsideFile),
      /Unsafe path/
    );
    // Symlink escape pointing outside baseDir
    assert.throws(
      () => assertPathInside(baseDir, path.join(symlinkPath, "secret.json")),
      /Unsafe path/
    );
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }

  assert.equal(assertSafeSlug("ep01-money"), "ep01-money");
  assert.throws(() => assertSafeSlug("../evil"), /Invalid slug/);
  assert.throws(() => assertSafeSlug("bad;rm -rf /"), /Invalid slug/);
  assert.equal(sanitizeCompositionId("ep01/01_short.es"), "ep01-01-short-es");
});

test("resolveShortTarget resolves id, fileStem, <episode>/<id>, and direct .json paths", () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "btc-edu-resolve-"));
  const short = makeValidShort();
  const shortFile = path.join(
    tmpRoot,
    "content",
    "episodes",
    short.episode,
    "shorts",
    "01-enlightenment.json"
  );

  try {
    fs.mkdirSync(path.dirname(shortFile), { recursive: true });
    fs.writeFileSync(shortFile, JSON.stringify(short, null, 2), "utf-8");

    assert.equal(
      resolveShortTarget(short.id, tmpRoot).short.id,
      short.id
    );
    assert.equal(
      resolveShortTarget("01-enlightenment", tmpRoot).short.id,
      short.id
    );
    assert.equal(
      resolveShortTarget(`${short.episode}/${short.id}`, tmpRoot).short.id,
      short.id
    );
    assert.equal(
      resolveShortTarget(`${short.episode}/01-enlightenment`, tmpRoot).short.id,
      short.id
    );
    assert.equal(
      resolveShortTarget(
        `content/episodes/${short.episode}/shorts/01-enlightenment.json`,
        tmpRoot
      ).short.id,
      short.id
    );
    assert.throws(
      () => resolveShortTarget("../../etc/passwd.json", tmpRoot),
      /Unsafe path/
    );
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("parseCliArgs does not allow boolean flags to swallow positional args", () => {
  const parsed = parseCliArgs([
    "--all",
    "extra-positional",
    "--thumb",
    "--strict",
    "second-positional",
    "--no-music",
    "--no-sfx",
    "--format",
    "16:9",
    "--with-voice=false",
  ]);
  assert.equal(parsed.flags.all, true);
  assert.equal(parsed.flags.thumb, true);
  assert.equal(parsed.flags.strict, true);
  assert.equal(parsed.flags["no-music"], true);
  assert.equal(parsed.flags["no-sfx"], true);
  assert.equal(parsed.flags.format, "16:9");
  assert.equal(parsed.flags["with-voice"], false);
  assert.deepEqual(parsed.positional, ["extra-positional", "second-positional"]);
});

test("voice, provider, and rate validators reject invalid inputs", () => {
  assert.equal(assertValidVoiceName("Daniel"), "Daniel");
  assert.equal(assertValidVoiceName("Mónica"), "Mónica");
  assert.equal(assertValidVoiceName("Amélie"), "Amélie");
  assert.equal(
    assertValidVoiceName("en-US-BrianMultilingualNeural"),
    "en-US-BrianMultilingualNeural"
  );
  assert.equal(assertValidVoiceName("Reed (English (US))"), "Reed (English (US))");
  assert.throws(() => assertValidVoiceName("-v"), /Invalid voice name/);
  assert.throws(() => assertValidVoiceName("Daniel;rm -rf /"), /Invalid voice name/);

  assert.equal(parseRequestedProvider("auto"), "auto");
  assert.equal(parseRequestedProvider("EDGE-TTS"), "edge-tts");
  assert.equal(parseRequestedProvider("MACOS-SAY"), "macos-say");
  assert.throws(() => parseRequestedProvider("bogus"), /Invalid provider/);

  assert.equal(parseSynthesisMode("continuous"), "continuous");
  assert.equal(parseSynthesisMode("PER-SCENE"), "per-scene");
  assert.throws(() => parseSynthesisMode("invalid"), /Invalid --mode/);

  assert.equal(DEFAULT_SPEECH_RATE_WPM, 176);
  assert.equal(parseRateWpm("176", "DEFAULT_SPEECH_RATE"), 176);
  assert.throws(() => parseRateWpm("abc", "MACOS_RATE"), /Invalid MACOS_RATE/);
  assert.throws(() => parseRateWpm(500, "--rate"), /Invalid --rate/);
});

test("edge-tts WordBoundary voice defaults, rateWpmToEdgeDelta, pitch formatting, and timing alignment helpers", () => {
  const manifest = TimingManifestSchema.parse({
    shortId: "01-debt-snowball",
    provider: "edge-tts",
    voice: "en-US-ChristopherNeural",
    fps: 30,
    fullTrackAudioFile: "audio/ep01/01-debt-snowball/full-track.mp3",
    scenes: {
      hook: {
        startSec: 0,
        endSec: 5.2,
        durationSec: 5.2,
        wordTimings: [{ word: "Debt", startSec: 0, endSec: 0.35 }],
      },
    },
  });
  assert.equal(manifest.provider, "edge-tts");
  assert.equal(
    manifest.fullTrackAudioFile,
    "audio/ep01/01-debt-snowball/full-track.mp3"
  );

  const savedEnvVoice = process.env.EDGE_TTS_VOICE;
  delete process.env.EDGE_TTS_VOICE;
  try {
    assert.equal(resolveEdgeTtsVoice("en"), "en-US-ChristopherNeural");
    assert.equal(resolveEdgeTtsVoice("es"), "es-MX-JorgeNeural");
    assert.equal(resolveEdgeTtsVoice("pt"), "pt-BR-AntonioNeural");
    assert.equal(resolveEdgeTtsVoice("pt-BR"), "pt-BR-AntonioNeural");
    assert.equal(resolveEdgeTtsVoice("fr"), "fr-FR-HenriNeural");
    assert.equal(resolveEdgeTtsVoice("de"), "de-DE-ConradNeural");
    assert.equal(resolveEdgeTtsVoice("ja"), "en-US-ChristopherNeural");
    assert.equal(
      resolveEdgeTtsVoice("en", "en-GB-RyanNeural"),
      "en-GB-RyanNeural"
    );
  } finally {
    if (savedEnvVoice !== undefined) {
      process.env.EDGE_TTS_VOICE = savedEnvVoice;
    }
  }

  assert.equal(rateWpmToEdgeDelta(165), "+0%");
  assert.equal(rateWpmToEdgeDelta(150), "-9%");
  assert.equal(rateWpmToEdgeDelta(168), "+2%");
  assert.equal(rateWpmToEdgeDelta(170), "+3%");
  assert.equal(rateWpmToEdgeDelta(176), "+7%");
  assert.equal(rateWpmToEdgeDelta(176, 1), "+8%");
  assert.equal(rateWpmToEdgeDelta(176, -3), "+4%");
  assert.equal(rateWpmToEdgeDelta(182), "+10%");
  assert.equal(rateWpmToEdgeDelta(80), "-30%");
  assert.equal(rateWpmToEdgeDelta(300), "+40%");

  // deriveWordTimingsFromSentences distributes words cleanly inside real SentenceBoundary spans
  const derivedFromSentences = deriveWordTimingsFromSentences([
    { text: "Prices climbed fast.", startSec: 0.1, endSec: 1.3 },
    { text: "Twenty-one million stays fixed.", startSec: 1.7, endSec: 3.5 },
  ]);
  assert.equal(derivedFromSentences.length, 7);
  assert.equal(derivedFromSentences[0]?.word, "Prices");
  assert.equal(derivedFromSentences[0]?.startSec, 0.1);
  assert.equal(derivedFromSentences[2]?.word, "fast.");
  assert.ok((derivedFromSentences[2]?.endSec ?? 0) <= 1.3);
  assert.equal(derivedFromSentences[3]?.word, "Twenty-one");
  assert.equal(derivedFromSentences[3]?.startSec, 1.7);
  assert.equal(derivedFromSentences[6]?.word, "fixed.");
  assert.ok((derivedFromSentences[6]?.endSec ?? 0) <= 3.5);

  assert.equal(formatEdgePitchHz(0), "+0Hz");
  assert.equal(formatEdgePitchHz(1), "+1Hz");
  assert.equal(formatEdgePitchHz(-2), "-2Hz");
  assert.equal(formatEdgePitchHz(25), "+10Hz");

  // shiftWordTimings clamps cleanly after leading silence trim
  const shifted = shiftWordTimings(
    [
      { word: "Wait", startSec: 0.12, endSec: 0.42 },
      { word: "look", startSec: 0.48, endSec: 0.9 },
    ],
    0.15,
    0.72
  );
  assert.equal(shifted[0]?.startSec, 0);
  assert.equal(shifted[0]?.endSec, 0.27);
  assert.equal(shifted[1]?.startSec, 0.33);
  assert.equal(shifted[1]?.endSec, 0.72);

  // ElevenLabs character alignment -> word timings
  const words = alignmentToWordTimings({
    characters: ["H", "i", " ", "B", "T", "C", "!"],
    character_start_times_seconds: [0.05, 0.12, 0.2, 0.25, 0.32, 0.4, 0.48],
    character_end_times_seconds: [0.12, 0.19, 0.25, 0.32, 0.4, 0.48, 0.55],
  });
  assert.deepEqual(words, [
    { word: "Hi", startSec: 0.05, endSec: 0.19 },
    { word: "BTC!", startSec: 0.25, endSec: 0.55 },
  ]);

  // Guard real-sync word timings against sparse/partial WordBoundary captures
  const tenWordNarration = "One two three four five six seven eight nine ten.";
  assert.equal(
    hasSufficientWordTimings(tenWordNarration, [
      { word: "One", startSec: 0, endSec: 0.2 },
      { word: "two", startSec: 0.2, endSec: 0.4 },
    ]),
    false
  );
  assert.equal(
    hasSufficientWordTimings(
      tenWordNarration,
      Array.from({ length: 6 }, (_, i) => ({
        word: `w${i}`,
        startSec: i * 0.2,
        endSec: (i + 1) * 0.2,
      }))
    ),
    true
  );

  // Narration normalization ignores punctuation splits while catching script edits
  assert.equal(
    normalizeNarrationKey("$36.2 trillion — twenty-one million!"),
    normalizeNarrationKey("36 2 trillion twenty one million")
  );
  assert.notEqual(
    normalizeNarrationKey("Prices rose fast."),
    normalizeNarrationKey("Prices tripled fast.")
  );
});

test("buildLocalizedTemplate and enforceLocalizationInvariants lock structural fields including punch-beat/canvas/sfx", () => {
  const short = makeValidShort();
  short.scenes.push({
    id: "s8-punch",
    type: "punch-beat",
    accent: "orange",
    canvas: "pop",
    sfx: "pop",
    durationSec: 4.5,
    narration: "One rule never moves.",
    visual: {
      icon: "bitcoin",
      kicker: "PLAIN MONEY",
      headline: "Fixed Rules",
      highlightWord: "Fixed",
    },
  });

  assert.equal(normalizeLocaleCode("PT-BR"), "pt-br");
  assert.throws(() => normalizeLocaleCode("../../bad"), /Invalid locale/);

  const es = buildLocalizedTemplate(short, "es");
  assert.equal(es.locale, "es");
  assert.equal(es.id, `${short.id}-es`);
  assert.equal(es.scenes.length, short.scenes.length);

  // Mutate structural fields in a simulated LLM translation and ensure invariants restore them
  const tampered = structuredClone(es);
  tampered.scenes[0] = {
    ...tampered.scenes[0]!,
    id: "wrong-id",
    accent: "crimson",
    durationSec: 99,
  };
  const statScene = tampered.scenes[3]!;
  if (statScene.type === "stat-reveal" && statScene.visual.comparison) {
    statScene.visual.comparison.fromValue = 999;
    statScene.visual.comparison.toValue = 1;
  }
  const punchScene = tampered.scenes[7]!;
  if (punchScene.type === "punch-beat") {
    punchScene.canvas = "alert";
    punchScene.sfx = "none";
    punchScene.visual.icon = "globe";
  }

  const locked = enforceLocalizationInvariants(short, tampered, "es");
  assert.equal(locked.scenes[0]!.id, short.scenes[0]!.id);
  assert.equal(locked.scenes[0]!.accent, short.scenes[0]!.accent);
  assert.equal(locked.scenes[0]!.durationSec, short.scenes[0]!.durationSec);
  const lockedStat = locked.scenes[3]!;
  if (lockedStat.type === "stat-reveal") {
    assert.equal(lockedStat.visual.comparison?.fromValue, 0.7);
    assert.equal(lockedStat.visual.comparison?.toValue, 21.2);
  }
  const lockedPunch = locked.scenes[7]!;
  assert.equal(lockedPunch.canvas, "pop");
  assert.equal(lockedPunch.sfx, "pop");
  if (lockedPunch.type === "punch-beat") {
    assert.equal(lockedPunch.visual.icon, "bitcoin");
  }
});
