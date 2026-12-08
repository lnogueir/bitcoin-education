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
    "Most people never question the rules of the money they work for every day.";
  const bodyLine =
    sourceLines[1] ??
    "When a currency can be expanded without limit, your savings silently carry the cost.";
  const insightLine =
    sourceLines[2] ??
    "Bitcoin replaces trust in committees with open, auditable mathematical scarcity.";

  const rawYoutubeTitle = `${title} | The Second Enlightenment`;
  const youtubeTitle =
    rawYoutubeTitle.length <= 100
      ? rawYoutubeTitle
      : `${rawYoutubeTitle.slice(0, 99).trimEnd()}…`;

  return ShortScriptSchema.parse({
    id,
    episode,
    locale,
    series: "THE SECOND ENLIGHTENMENT",
    title,
    hook: hookLine,
    bridge,
    cta: {
      headline: "Question the Monetary Default",
      subline: "Follow for first-principles Bitcoin education.",
    },
    social: {
      youtubeTitle,
      description: `${hookLine}\n\n${insightLine}\n\nPart of The Second Enlightenment educational series.`,
      hashtags: ["#Bitcoin", "#Economics", "#MonetaryHistory", "#Education"],
    },
    scenes: [
      {
        id: "hook",
        type: "title-card",
        accent: "gold",
        durationSec: 6.0,
        narration: hookLine,
        visual: {
          kicker: "FIRST PRINCIPLES",
          headline: title,
          subtitle: hookLine,
        },
      },
      {
        id: "core-contrast",
        type: "split-compare",
        accent: "crimson",
        durationSec: 8.0,
        narration: bodyLine,
        visual: {
          heading: "TWO MONETARY MODELS",
          left: {
            label: "Discretionary Fiat",
            badge: "EXPANDABLE",
            tone: "crimson",
            points: [
              "Supply expands during crises",
              "Purchasing power erodes quietly",
              "Rules set behind closed doors",
            ],
          },
          right: {
            label: "Bitcoin Protocol",
            badge: "21M CAP",
            tone: "gold",
            points: [
              "Hard-capped 21 million supply",
              "Auditable by anyone globally",
              "Open, neutral settlement network",
            ],
          },
        },
      },
      {
        id: "mechanism",
        type: "diagram-flow",
        accent: "gold",
        durationSec: 7.5,
        narration: insightLine,
        visual: {
          heading: "OPEN VERIFICATION",
          mode: "centralized-vs-p2p",
          caption: "No central printer. No single point of failure.",
        },
      },
      {
        id: "closing-cta",
        type: "call-to-action",
        accent: "emerald",
        durationSec: 5.5,
        narration:
          "Money stores human time. Follow for the next chapter of The Second Enlightenment.",
        visual: {
          headline: "Protect Your Time",
          subline: "Follow for calm, first-principles Bitcoin education.",
          thesisTag: "THE SECOND ENLIGHTENMENT",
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
