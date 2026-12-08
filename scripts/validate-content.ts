import fs from "node:fs";
import path from "node:path";
import { ZodError } from "zod";
import { ShortScriptSchema, TimingManifestSchema } from "../src/schema/episode";
import { countWords, estimateSpeakingDurationSec } from "../src/lib/timing";
import {
  PROJECT_ROOT,
  discoverShortFiles,
  getTimingPathForShortFile,
} from "./lib/content-loader";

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
    const totalWords = short.scenes.reduce(
      (sum, scene) => sum + countWords(scene.narration),
      0
    );
    const totalEstSec = Number(
      short.scenes
        .reduce((sum, scene) => sum + estimateSpeakingDurationSec(scene.narration), 0)
        .toFixed(1)
    );

    if (totalEstSec < 35) {
      notes.push(`Short speaking duration (~${totalEstSec}s < 35s target)`);
    } else if (totalEstSec > 70) {
      notes.push(`Long speaking duration (~${totalEstSec}s > 70s Shorts limit)`);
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
          notes.push(
            ...formatZodError(parsedTiming.error).map(
              (m) => `timing.json ${m}`
            )
          );
        }
      } catch (err) {
        hasErrors = true;
        notes.push(
          `Invalid timing.json: ${err instanceof Error ? err.message : String(err)}`
        );
      }
    }

    const rowFailed = notes.some((n) => n.startsWith("timing.json") || n.startsWith("Invalid timing.json"));
    rows.push({
      file: rel,
      id: short.id,
      locale: short.locale,
      scenes: short.scenes.length,
      words: totalWords,
      estSec: totalEstSec,
      status: rowFailed ? "FAIL" : notes.length > 0 ? "WARN" : "OK",
      notes,
    });
  }

  console.log("");
  console.log("CONTENT VALIDATION SUMMARY");
  console.log("=".repeat(96));
  console.log(
    `${"STATUS".padEnd(7)} ${"ID".padEnd(30)} ${"LOC".padEnd(5)} ${"SCENES".padEnd(7)} ${"WORDS".padEnd(6)} ${"EST.SEC".padEnd(8)} FILE`
  );
  console.log("-".repeat(96));

  for (const row of rows) {
    console.log(
      `${row.status.padEnd(7)} ${row.id.slice(0, 29).padEnd(30)} ${row.locale.padEnd(5)} ${String(row.scenes).padEnd(7)} ${String(row.words).padEnd(6)} ${(`${row.estSec}s`).padEnd(8)} ${row.file}`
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

main();
