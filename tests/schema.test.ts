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
  chunkWordTimings,
  countWords,
  estimateSpeakingDurationSec,
  estimateWordTimings,
  getTotalDurationFrames,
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
  rateWpmToEdgeDelta,
} from "../scripts/lib/audio-utils";
import {
  parseRateWpm,
  parseRequestedProvider,
  resolveEdgeTtsVoice,
} from "../scripts/generate-voice";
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

test("ShortScriptSchema accepts all 7 scene types and enforces 100-char youtubeTitle max", () => {
  const short = makeValidShort();
  const parsed = ShortScriptSchema.parse(short);
  assert.equal(parsed.id, short.id);
  assert.equal(parsed.scenes.length, 7);
  assert.equal(parsed.locale, "en");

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

test("ShortScriptSchema enforces min 3 and max 12 scenes", () => {
  const tooShort = makeValidShort();
  tooShort.scenes = tooShort.scenes.slice(0, 2);
  assert.equal(ShortScriptSchema.safeParse(tooShort).success, false);

  const tooLong = makeValidShort();
  const extra = Array.from({ length: 13 }, (_, i) => ({
    id: `scene-${i}`,
    type: "title-card" as const,
    accent: "gold" as const,
    durationSec: 4,
    narration: "Test narration.",
    visual: { headline: `Headline ${i}` },
  }));
  tooLong.scenes = extra;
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

test("TimingManifestSchema validates safe relative audioFile paths and computes total frames", () => {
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
  const frames = getTotalDurationFrames(short, manifest, 30);
  assert.equal(frames, 1320);

  // Reject unsafe audioFile paths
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
  }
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

test("chunkWordTimings preserves all words in compact 4-6 word chunks", () => {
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
    "--format",
    "16:9",
    "--with-voice=false",
  ]);
  assert.equal(parsed.flags.all, true);
  assert.equal(parsed.flags.thumb, true);
  assert.equal(parsed.flags.format, "16:9");
  assert.equal(parsed.flags["with-voice"], false);
  assert.deepEqual(parsed.positional, ["extra-positional"]);
});

test("voice, provider, and rate validators reject invalid inputs", () => {
  assert.equal(assertValidVoiceName("Daniel"), "Daniel");
  assert.equal(assertValidVoiceName("Mónica"), "Mónica");
  assert.equal(assertValidVoiceName("Amélie"), "Amélie");
  assert.equal(assertValidVoiceName("en-US-AndrewNeural"), "en-US-AndrewNeural");
  assert.equal(assertValidVoiceName("Reed (English (US))"), "Reed (English (US))");
  assert.throws(() => assertValidVoiceName("-v"), /Invalid voice name/);
  assert.throws(() => assertValidVoiceName("Daniel;rm -rf /"), /Invalid voice name/);

  assert.equal(parseRequestedProvider("auto"), "auto");
  assert.equal(parseRequestedProvider("EDGE-TTS"), "edge-tts");
  assert.equal(parseRequestedProvider("MACOS-SAY"), "macos-say");
  assert.throws(() => parseRequestedProvider("bogus"), /Invalid provider/);

  assert.equal(parseRateWpm("165", "MACOS_RATE"), 165);
  assert.throws(() => parseRateWpm("abc", "MACOS_RATE"), /Invalid MACOS_RATE/);
  assert.throws(() => parseRateWpm(500, "--rate"), /Invalid --rate/);
});

test("edge-tts provider manifest, locale voice defaults, and rateWpmToEdgeDelta conversion", () => {
  const manifest = TimingManifestSchema.parse({
    shortId: "01-debt-snowball",
    provider: "edge-tts",
    voice: "en-US-AndrewNeural",
    fps: 30,
    scenes: {
      hook: {
        audioFile: "audio/ep01/01-debt-snowball/hook.mp3",
        durationSec: 5.2,
        wordTimings: [{ word: "Debt", startSec: 0, endSec: 0.35 }],
      },
    },
  });
  assert.equal(manifest.provider, "edge-tts");

  const savedEnvVoice = process.env.EDGE_TTS_VOICE;
  delete process.env.EDGE_TTS_VOICE;
  try {
    assert.equal(resolveEdgeTtsVoice("en"), "en-US-AndrewNeural");
    assert.equal(resolveEdgeTtsVoice("es"), "es-MX-JorgeNeural");
    assert.equal(resolveEdgeTtsVoice("pt"), "pt-BR-AntonioNeural");
    assert.equal(resolveEdgeTtsVoice("pt-BR"), "pt-BR-AntonioNeural");
    assert.equal(resolveEdgeTtsVoice("fr"), "fr-FR-HenriNeural");
    assert.equal(resolveEdgeTtsVoice("de"), "de-DE-ConradNeural");
    assert.equal(resolveEdgeTtsVoice("ja"), "en-US-AndrewNeural");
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
  assert.equal(rateWpmToEdgeDelta(182), "+10%");
  assert.equal(rateWpmToEdgeDelta(80), "-30%");
  assert.equal(rateWpmToEdgeDelta(300), "+40%");
});

test("buildLocalizedTemplate and enforceLocalizationInvariants lock structural fields", () => {
  const short = makeValidShort();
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

  const locked = enforceLocalizationInvariants(short, tampered, "es");
  assert.equal(locked.scenes[0]!.id, short.scenes[0]!.id);
  assert.equal(locked.scenes[0]!.accent, short.scenes[0]!.accent);
  assert.equal(locked.scenes[0]!.durationSec, short.scenes[0]!.durationSec);
  const lockedStat = locked.scenes[3]!;
  if (lockedStat.type === "stat-reveal") {
    assert.equal(lockedStat.visual.comparison?.fromValue, 0.7);
    assert.equal(lockedStat.visual.comparison?.toValue, 21.2);
  }
});
