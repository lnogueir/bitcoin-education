import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ZodError } from "zod";
import {
  ShortScriptSchema,
  TimingManifestSchema,
  type ShortScript,
} from "../src/schema/episode";
import {
  countWords,
  estimateSpeakingDurationSec,
} from "../src/lib/timing";
import {
  PROJECT_ROOT,
  discoverShortFiles,
  getTimingPathForShortFile,
  parseCliArgs,
} from "./lib/content-loader";

export interface RetentionIssue {
  code:
    | "jargon"
    | "scene-count"
    | "scene-duration"
    | "sentence-length"
    | "total-runtime";
  sceneId?: string;
  message: string;
}

export interface RetentionLintResult {
  warnings: RetentionIssue[];
  totalWords: number;
  estimatedDurationSec: number;
}

interface JargonRule {
  term: string;
  pattern: RegExp;
  plainEnglishHint: string;
}

const JARGON_RULES: JargonRule[] = [
  {
    term: "GDP",
    pattern: /\bgdp\b/i,
    plainEnglishHint: "everything a country makes in a year",
  },
  {
    term: "fiat",
    pattern: /\bfiat\b/i,
    plainEnglishHint: "government money or paper money",
  },
  {
    term: "debasement",
    pattern: /\bdebasement\b/i,
    plainEnglishHint: "quietly shrinking your savings",
  },
  {
    term: "debased",
    pattern: /\bdebased\b/i,
    plainEnglishHint: "watered down or shrunk",
  },
  {
    term: "dilution",
    pattern: /\bdilution\b/i,
    plainEnglishHint: "watering down",
  },
  {
    term: "diluted",
    pattern: /\bdiluted\b/i,
    plainEnglishHint: "watered down",
  },
  {
    term: "dilute",
    pattern: /\bdilute\b/i,
    plainEnglishHint: "water down",
  },
  {
    term: "purchasing power",
    pattern: /\bpurchasing\s+power\b/i,
    plainEnglishHint: "what your paycheck can buy",
  },
  {
    term: "equities",
    pattern: /\bequities\b/i,
    plainEnglishHint: "stocks",
  },
  {
    term: "bearer asset",
    pattern: /\bbearer\s+asset\b/i,
    plainEnglishHint: "something you truly hold yourself",
  },
  {
    term: "permissionless",
    pattern: /\bpermissionless\b/i,
    plainEnglishHint: "open to anyone with no approval needed",
  },
  {
    term: "Lindy Effect",
    pattern: /\blindy\s+effect\b/i,
    plainEnglishHint: "the longer something survives, the longer it lasts",
  },
  {
    term: "self-sovereignty",
    pattern: /\bself-sovereignty\b/i,
    plainEnglishHint: "controlling your own savings",
  },
  {
    term: "sovereign",
    pattern: /\bsovereign\b/i,
    plainEnglishHint: "independent or in your own hands",
  },
  {
    term: "fiscal",
    pattern: /\bfiscal\b/i,
    plainEnglishHint: "government spending",
  },
  {
    term: "illiquid",
    pattern: /\billiquid\b/i,
    plainEnglishHint: "hard to sell fast",
  },
  {
    term: "satoshi",
    pattern: /\bsatoshi\b/i,
    plainEnglishHint: "a tiny fraction of a bitcoin",
  },
  {
    term: "by decree",
    pattern: /\bby\s+decree\b/i,
    plainEnglishHint: "by rule or with a stroke of a pen",
  },
  {
    term: "discretion",
    pattern: /\bdiscretion\b/i,
    plainEnglishHint: "choice or whenever they decide",
  },
  {
    term: "capital controls",
    pattern: /\bcapital\s+controls\b/i,
    plainEnglishHint: "limits on moving your own money",
  },
  {
    term: "arbitrarily",
    pattern: /\barbitrarily\b/i,
    plainEnglishHint: "without warning or whenever they want",
  },
  {
    term: "authoritarian",
    pattern: /\bauthoritarian\b/i,
    plainEnglishHint: "strict or controlling",
  },
  {
    term: "central committees",
    pattern: /\bcentral\s+committees\b/i,
    plainEnglishHint: "a small room of decision-makers",
  },
  {
    term: "intermediaries",
    pattern: /\bintermediaries\b/i,
    plainEnglishHint: "middlemen",
  },
  {
    term: "issuer risk",
    pattern: /\bissuer\s+risk\b/i,
    plainEnglishHint: "risk that someone breaks their promise",
  },
  {
    term: "drawdowns",
    pattern: /\bdrawdowns\b/i,
    plainEnglishHint: "big drops",
  },
  {
    term: "store of value",
    pattern: /\bstore\s+of\s+value\b/i,
    plainEnglishHint: "way to save your hard work",
  },
  {
    term: "unbacked",
    pattern: /\bunbacked\b/i,
    plainEnglishHint: "backed by nothing physical",
  },
  {
    term: "fungible",
    pattern: /\bfungible\b/i,
    plainEnglishHint: "interchangeable",
  },
  {
    term: "asymmetric",
    pattern: /\basymmetric\b/i,
    plainEnglishHint: "small risk, big upside",
  },
];

const IGNORED_VISUAL_KEYS = new Set(["mode", "tone", "icon"]);

function collectVisibleStrings(value: unknown, out: string[]): void {
  if (typeof value === "string") {
    if (value.trim().length > 0) {
      out.push(value);
    }
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      collectVisibleStrings(item, out);
    }
    return;
  }
  if (value && typeof value === "object") {
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (IGNORED_VISUAL_KEYS.has(key)) continue;
      collectVisibleStrings(val, out);
    }
  }
}

function splitSpokenSentences(narration: string): string[] {
  const normalized = narration.trim().replace(/\s+/g, " ");
  if (!normalized) return [];
  return normalized
    .split(/(?<=[.!?]["'”’]?)\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Checks a validated `ShortScript` against mass-appeal plain-English & viral
 * Shorts pacing heuristics (jargon ban list, scene count, per-beat pacing,
 * sentence breathability, and total runtime sweet spot).
 */
export function lintShortForRetention(short: ShortScript): RetentionLintResult {
  const warnings: RetentionIssue[] = [];

  // 1. Scan top-level visible strings for banned jargon
  const topLevelText = [
    short.title,
    short.hook,
    short.cta.headline,
    short.cta.subline,
    short.social.youtubeTitle,
    short.social.description,
  ].join("\n");

  const reportedTopTerms = new Set<string>();
  for (const rule of JARGON_RULES) {
    if (rule.pattern.test(topLevelText) && !reportedTopTerms.has(rule.term)) {
      reportedTopTerms.add(rule.term);
      warnings.push({
        code: "jargon",
        message: `Jargon "${rule.term}" in top-level copy -> try "${rule.plainEnglishHint}"`,
      });
    }
  }

  // 2. Visual pacing: total scene count
  if (short.scenes.length < 7) {
    warnings.push({
      code: "scene-count",
      message: `Only ${short.scenes.length} scene(s) (< 7 recommended visual beats for smooth narrative flow)`,
    });
  }

  let totalWords = 0;
  let sumEstSpeechSec = 0;

  for (const scene of short.scenes) {
    totalWords += countWords(scene.narration);
    const estSpeechSec = estimateSpeakingDurationSec(scene.narration);
    sumEstSpeechSec += estSpeechSec;

    // 3. Per-scene jargon scan (narration + all visible visual strings)
    const sceneStrings: string[] = [scene.narration];
    collectVisibleStrings(scene.visual, sceneStrings);
    const sceneText = sceneStrings.join("\n");

    const reportedSceneTerms = new Set<string>();
    for (const rule of JARGON_RULES) {
      if (rule.pattern.test(sceneText) && !reportedSceneTerms.has(rule.term)) {
        reportedSceneTerms.add(rule.term);
        warnings.push({
          code: "jargon",
          sceneId: scene.id,
          message: `Scene "${scene.id}" uses jargon "${rule.term}" -> try "${rule.plainEnglishHint}"`,
        });
      }
    }

    // 4. Visual pacing: per-scene duration ceiling
    if (scene.durationSec > 7.2 || estSpeechSec > 7.4) {
      warnings.push({
        code: "scene-duration",
        sceneId: scene.id,
        message: `Scene "${scene.id}" feels slow (durationSec=${scene.durationSec}s, est speech ~${estSpeechSec}s; keep beats <= 7.2s)`,
      });
    }

    // 5. Sentence breathability: max 18 words per spoken sentence
    const sentences = splitSpokenSentences(scene.narration);
    for (const sentence of sentences) {
      const words = countWords(sentence);
      if (words > 18) {
        const preview =
          sentence.length > 56 ? `${sentence.slice(0, 53).trimEnd()}...` : sentence;
        warnings.push({
          code: "sentence-length",
          sceneId: scene.id,
          message: `Scene "${scene.id}" has a ${words}-word sentence (> 18 words max): "${preview}"`,
        });
      }
    }
  }

  // 6. Total runtime sweet spot (non-first scenes absorb transition overlap so total equals sum of spoken beats)
  const estimatedDurationSec = Number(Math.max(0, sumEstSpeechSec).toFixed(1));

  if (estimatedDurationSec < 34) {
    warnings.push({
      code: "total-runtime",
      message: `Estimated runtime ~${estimatedDurationSec}s (< 34s sweet-spot floor)`,
    });
  } else if (estimatedDurationSec > 56) {
    warnings.push({
      code: "total-runtime",
      message: `Estimated runtime ~${estimatedDurationSec}s (> 56s sweet-spot ceiling)`,
    });
  }

  return {
    warnings,
    totalWords,
    estimatedDurationSec,
  };
}

interface ValidationRow {
  file: string;
  id: string;
  locale: string;
  scenes: number;
  words: number;
  estSec: number;
  status: "OK" | "WARN" | "FAIL";
  notes: string[];
}

function formatZodError(err: ZodError): string[] {
  return err.issues.map((issue) => {
    const loc = issue.path.length > 0 ? issue.path.join(".") : "(root)";
    return `${loc}: ${issue.message}`;
  });
}

function main(): void {
  const { flags } = parseCliArgs(process.argv.slice(2));
  const strictMode = Boolean(flags.strict);
  const files = discoverShortFiles();

  if (files.length === 0) {
    console.log(
      "No short scripts found under content/episodes/**/shorts/*.json."
    );
    return;
  }

  const rows: ValidationRow[] = [];
  let hasErrors = false;

  for (const filePath of files) {
    const rel = path.relative(PROJECT_ROOT, filePath);
    const notes: string[] = [];
    let schemaFailed = false;

    let rawJson: unknown;
    try {
      rawJson = JSON.parse(fs.readFileSync(filePath, "utf-8"));
    } catch (err) {
      hasErrors = true;
      rows.push({
        file: rel,
        id: "—",
        locale: "—",
        scenes: 0,
        words: 0,
        estSec: 0,
        status: "FAIL",
        notes: [
          `Invalid JSON: ${err instanceof Error ? err.message : String(err)}`,
        ],
      });
      continue;
    }

    const parsed = ShortScriptSchema.safeParse(rawJson);
    if (!parsed.success) {
      hasErrors = true;
      rows.push({
        file: rel,
        id: "—",
        locale: "—",
        scenes: 0,
        words: 0,
        estSec: 0,
        status: "FAIL",
        notes: formatZodError(parsed.error),
      });
      continue;
    }

    const short = parsed.data;
    const lint = lintShortForRetention(short);

    for (const issue of lint.warnings) {
      notes.push(`[${issue.code}] ${issue.message}`);
    }

    // Validate sibling timing manifest if it exists
    const timingPath = getTimingPathForShortFile(filePath);
    if (fs.existsSync(timingPath)) {
      try {
        const timingRaw: unknown = JSON.parse(
          fs.readFileSync(timingPath, "utf-8")
        );
        const parsedTiming = TimingManifestSchema.safeParse(timingRaw);
        if (!parsedTiming.success) {
          hasErrors = true;
          schemaFailed = true;
          notes.push(
            ...formatZodError(parsedTiming.error).map(
              (m) => `timing.json ${m}`
            )
          );
        }
      } catch (err) {
        hasErrors = true;
        schemaFailed = true;
        notes.push(
          `Invalid timing.json: ${err instanceof Error ? err.message : String(err)}`
        );
      }
    }

    const hasWarnings = lint.warnings.length > 0;
    if (strictMode && hasWarnings) {
      hasErrors = true;
    }

    const rowFailed = schemaFailed || (strictMode && hasWarnings);
    rows.push({
      file: rel,
      id: short.id,
      locale: short.locale,
      scenes: short.scenes.length,
      words: lint.totalWords,
      estSec: lint.estimatedDurationSec,
      status: rowFailed ? "FAIL" : hasWarnings ? "WARN" : "OK",
      notes,
    });
  }

  console.log("");
  console.log(
    `CONTENT VALIDATION SUMMARY${strictMode ? " (STRICT MODE)" : ""}`
  );
  console.log("=".repeat(96));
  console.log(
    `${"STATUS".padEnd(7)} ${"ID".padEnd(30)} ${"LOC".padEnd(5)} ${"SCENES".padEnd(7)} ${"WORDS".padEnd(6)} ${"EST.SEC".padEnd(8)} FILE`
  );
  console.log("-".repeat(96));

  for (const row of rows) {
    console.log(
      `${row.status.padEnd(7)} ${row.id.slice(0, 29).padEnd(30)} ${row.locale.padEnd(5)} ${String(row.scenes).padEnd(7)} ${String(row.words).padEnd(6)} ${`${row.estSec}s`.padEnd(8)} ${row.file}`
    );
    for (const note of row.notes) {
      console.log(`        -> ${note}`);
    }
  }
  console.log("=".repeat(96));

  const failCount = rows.filter((r) => r.status === "FAIL").length;
  const warnCount = rows.filter((r) => r.status === "WARN").length;
  console.log(
    `Checked ${rows.length} short(s): ${rows.length - failCount} valid (${warnCount} with warnings), ${failCount} failed.`
  );

  if (hasErrors) {
    process.exit(1);
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main();
}
