import fs from "node:fs";
import path from "node:path";
import {
  BridgeSchema,
  ShortScriptSchema,
  type Bridge,
  type ShortScript,
} from "../src/schema/episode";
import {
  EPISODES_DIR,
  PROJECT_ROOT,
  assertPathInside,
  assertSafeSlug,
  parseCliArgs,
} from "./lib/content-loader";
import { syncShortsRegistry } from "./sync-registry";

function extractSnippetLines(rawText: string): string[] {
  return rawText
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-*#>\s]+/, "").trim())
    .filter((line) => line.length >= 12);
}

function buildStarterShort(params: {
  episode: string;
  id: string;
  title: string;
  bridge: Bridge;
  locale: string;
  sourceLines: string[];
}): ShortScript {
  const { episode, id, title, bridge, locale, sourceLines } = params;
  const hookLine =
    sourceLines[0] ??
    "Ever wonder why your paycheck buys less every single year?";
  const bodyLine =
    sourceLines[1] ??
    "Prices are not rising by accident. The money itself is shrinking.";
  const insightLine =
    sourceLines[2] ??
    "Thousands of computers check the math every ten minutes in plain sight.";

  const rawYoutubeTitle = `${title} | Plain Money`;
  const youtubeTitle =
    rawYoutubeTitle.length <= 100
      ? rawYoutubeTitle
      : `${rawYoutubeTitle.slice(0, 99).trimEnd()}…`;

  return ShortScriptSchema.parse({
    id,
    episode,
    locale,
    series: "PLAIN MONEY",
    title,
    hook: hookLine,
    bridge,
    cta: {
      headline: "Protect Your Time",
      subline: "Follow for clear, simple money breakdowns.",
    },
    social: {
      youtubeTitle,
      description: `${hookLine}\n\n${insightLine}\n\nPart of the Plain Money educational series.`,
      hashtags: ["#Bitcoin", "#Money", "#PersonalFinance", "#PlainMoney"],
    },
    scenes: [
      {
        id: "hook",
        type: "punch-beat",
        accent: "orange",
        canvas: "pop",
        sfx: "pop",
        durationSec: 3.5,
        narration: hookLine,
        visual: {
          icon: "flame",
          kicker: "PLAIN MONEY",
          headline: title.slice(0, 105),
          highlightWord: (title.split(/\s+/)[0] ?? "Money").slice(0, 50),
          subtext: "The quiet rule nobody explains in school.",
        },
      },
      {
        id: "setup",
        type: "punch-beat",
        accent: "cobalt",
        canvas: "light",
        sfx: "whoosh",
        durationSec: 3.8,
        narration: bodyLine,
        visual: {
          icon: "money",
          kicker: "THE HIDDEN SHIFT",
          headline: "Money Is Shrinking",
          highlightWord: "Shrinking",
          subtext: "Your bills look the same, yet buy less.",
        },
      },
      {
        id: "stat-hit",
        type: "stat-reveal",
        accent: "gold",
        canvas: "deep",
        sfx: "pop",
        durationSec: 4.2,
        narration:
          "Over the past few decades, trillions of brand-new dollars flooded the system.",
        visual: {
          kicker: "NEW SUPPLY",
          value: "$21.2T",
          unit: "TOTAL DOLLARS",
          label: "Money Supply Growth",
          comparison: {
            fromLabel: "1971",
            fromValue: 0.7,
            toLabel: "Today",
            toValue: 21.2,
            unit: "T",
          },
        },
      },
      {
        id: "everyday-cost",
        type: "punch-beat",
        accent: "crimson",
        canvas: "alert",
        sfx: "pop",
        durationSec: 3.8,
        narration:
          "When extra money gets printed, your saved hours quietly lose value.",
        visual: {
          icon: "clock",
          kicker: "THE REAL COST",
          headline: "Your Saved Hours Leak Away",
          highlightWord: "Hours",
          subtext: "Hard work deserves a sturdy container.",
        },
      },
      {
        id: "two-rules",
        type: "split-compare",
        accent: "crimson",
        canvas: "light",
        sfx: "tick",
        durationSec: 4.5,
        narration:
          "Paper bills have no limit. Bitcoin has one hard rule nobody can break.",
        visual: {
          heading: "TWO MONEY RULES",
          left: {
            label: "Paper Money",
            badge: "NO LIMIT",
            tone: "crimson",
            points: [
              "Supply grows every crisis",
              "Rules change behind closed doors",
              "Savings slowly shrink",
            ],
          },
          right: {
            label: "Bitcoin",
            badge: "21M CAP",
            tone: "gold",
            points: [
              "Hard limit of 21 million",
              "Open rules anyone can check",
              "No central print button",
            ],
          },
        },
      },
      {
        id: "cap-proof",
        type: "punch-beat",
        accent: "gold",
        canvas: "deep",
        sfx: "pop",
        durationSec: 3.8,
        narration:
          "Only twenty-one million bitcoin will ever exist. Not a single coin more.",
        visual: {
          icon: "lock",
          kicker: "LOCKED MATH",
          headline: "21 Million Forever",
          highlightWord: "21 Million",
          subtext: "Built into open code from day one.",
        },
      },
      {
        id: "open-check",
        type: "diagram-flow",
        accent: "cobalt",
        canvas: "light",
        sfx: "tick",
        durationSec: 4.2,
        narration: insightLine,
        visual: {
          heading: "OPEN CHECKS",
          mode: "centralized-vs-p2p",
          caption: "No single boss. No secret print button.",
        },
      },
      {
        id: "no-shortcut",
        type: "punch-beat",
        accent: "emerald",
        canvas: "deep",
        sfx: "whoosh",
        durationSec: 3.8,
        narration:
          "No bank, boss, or politician can print an extra batch overnight.",
        visual: {
          icon: "shield",
          kicker: "FAIR RULES",
          headline: "Same Rules For Everyone",
          highlightWord: "Everyone",
          subtext: "Verify it yourself from any laptop.",
        },
      },
      {
        id: "takeaway",
        type: "punch-beat",
        accent: "orange",
        canvas: "pop",
        sfx: "pop",
        durationSec: 3.6,
        narration:
          "Your savings represent your time. You deserve rules that never move.",
        visual: {
          icon: "bolt",
          kicker: "BOTTOM LINE",
          headline: "Guard Your Time",
          highlightWord: "Time",
          subtext: "Understand the rules before playing the game.",
        },
      },
      {
        id: "closing-cta",
        type: "call-to-action",
        accent: "emerald",
        canvas: "deep",
        sfx: "chime",
        durationSec: 3.8,
        narration:
          "Next up, see what happens when banks hit the print button.",
        visual: {
          headline: "Follow Plain Money",
          subline: "Clear money truths in under 45 seconds.",
          thesisTag: "PLAIN MONEY",
        },
      },
    ],
  });
}

function main(): void {
  const { flags } = parseCliArgs(process.argv.slice(2));

  const episode = typeof flags.episode === "string" ? flags.episode.trim() : "";
  const id = typeof flags.id === "string" ? flags.id.trim() : "";
  const title = typeof flags.title === "string" ? flags.title.trim() : "";
  const bridgeRaw =
    typeof flags.bridge === "string" ? flags.bridge.trim() : "everyday-economics";
  const locale = typeof flags.locale === "string" ? flags.locale.trim() : "en";
  const fromText =
    typeof flags["from-text"] === "string" ? flags["from-text"].trim() : undefined;
  const force = Boolean(flags.force);

  if (!episode || !id || !title) {
    console.error(
      'Usage: npm run new-short -- --episode <slug> --id <short-id> --title "Title" [--bridge history-philosophy|everyday-economics|human-rights|investor-thesis] [--locale en] [--from-text notes.txt] [--force]'
    );
    process.exit(1);
  }

  const safeEpisode = assertSafeSlug(episode, "episode");
  const safeId = assertSafeSlug(id, "id");
  const bridge = BridgeSchema.parse(bridgeRaw);

  let sourceLines: string[] = [];
  if (fromText) {
    const resolvedInput = assertPathInside(
      PROJECT_ROOT,
      path.isAbsolute(fromText) ? fromText : path.resolve(PROJECT_ROOT, fromText)
    );
    if (!fs.existsSync(resolvedInput)) {
      throw new Error(`--from-text file not found: ${resolvedInput}`);
    }
    sourceLines = extractSnippetLines(fs.readFileSync(resolvedInput, "utf-8"));
  }

  const targetDir = assertPathInside(
    EPISODES_DIR,
    path.join(EPISODES_DIR, safeEpisode, "shorts")
  );
  const targetFile = assertPathInside(targetDir, path.join(targetDir, `${safeId}.json`));

  if (fs.existsSync(targetFile) && !force) {
    throw new Error(
      `Short already exists at ${path.relative(PROJECT_ROOT, targetFile)}. Pass --force to overwrite.`
    );
  }

  const draft = buildStarterShort({
    episode: safeEpisode,
    id: safeId,
    title,
    bridge,
    locale,
    sourceLines,
  });

  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(targetFile, `${JSON.stringify(draft, null, 2)}\n`, "utf-8");

  console.log(
    `Created new short draft: ${path.relative(PROJECT_ROOT, targetFile)}`
  );
  syncShortsRegistry();
}

main();
