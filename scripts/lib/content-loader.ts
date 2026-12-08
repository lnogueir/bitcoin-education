import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  ShortScriptSchema,
  TimingManifestSchema,
  type ShortScript,
  type TimingManifest,
} from "../../src/schema/episode";

const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));
export const PROJECT_ROOT = path.resolve(THIS_DIR, "../..");
export const CONTENT_DIR = path.join(PROJECT_ROOT, "content");
export const EPISODES_DIR = path.join(CONTENT_DIR, "episodes");
export const PUBLIC_DIR = path.join(PROJECT_ROOT, "public");

const BOOLEAN_FLAGS = new Set([
  "all",
  "thumb",
  "with-voice",
  "force",
  "strict",
  "no-music",
  "no-sfx",
]);

export interface DiscoveredShort {
  /** Absolute path to the short JSON file */
  filePath: string;
  /** Relative path from project root */
  relativePath: string;
  /** Basename without `.json` (e.g. `01-money-and-state` or `01-money-and-state.es`) */
  fileStem: string;
  /** Sibling timing manifest path (`<fileStem>.timing.json`) */
  timingPath: string;
  /** Parsed & validated short script */
  short: ShortScript;
  /** Parsed sibling timing manifest, if present and valid */
  timing: TimingManifest | null;
}

/**
 * Resolves symlinks for an existing path, or for the nearest existing ancestor
 * directory when the target itself does not yet exist.
 */
function resolveRealPathWithFallback(targetPath: string): string {
  const abs = path.resolve(targetPath);
  if (fs.existsSync(abs)) {
    return fs.realpathSync(abs);
  }

  const tailSegments: string[] = [];
  let cursor = abs;
  while (true) {
    const parent = path.dirname(cursor);
    if (parent === cursor) {
      return abs;
    }
    tailSegments.unshift(path.basename(cursor));
    cursor = parent;
    if (fs.existsSync(cursor)) {
      return path.join(fs.realpathSync(cursor), ...tailSegments);
    }
  }
}

/**
 * Ensures a resolved target path stays strictly inside `baseDir`, checking
 * both lexical traversal (`..`) and symlinks via `fs.realpathSync`.
 */
export function assertPathInside(baseDir: string, targetPath: string): string {
  const resolvedBase = resolveRealPathWithFallback(baseDir);
  const resolvedTarget = resolveRealPathWithFallback(targetPath);
  const rel = path.relative(resolvedBase, resolvedTarget);
  if (
    rel === ".." ||
    rel.startsWith(`..${path.sep}`) ||
    path.isAbsolute(rel)
  ) {
    throw new Error(
      `Unsafe path "${targetPath}": resolves outside "${resolvedBase}"`
    );
  }
  return resolvedTarget;
}

/**
 * Validates a slug segment used in filenames or audio paths.
 */
export function assertSafeSlug(value: string, label = "slug"): string {
  if (!/^[a-z0-9]+(?:[._-][a-z0-9]+)*$/i.test(value) || value.includes("..")) {
    throw new Error(`Invalid ${label}: "${value}"`);
  }
  return value;
}

export function getTimingPathForShortFile(shortFilePath: string): string {
  return shortFilePath.replace(/\.json$/i, ".timing.json");
}

export function discoverShortFiles(episodesDir = EPISODES_DIR): string[] {
  if (!fs.existsSync(episodesDir)) {
    return [];
  }

  const results: string[] = [];
  const episodeEntries = fs
    .readdirSync(episodesDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .sort((a, b) => a.name.localeCompare(b.name));

  for (const epDir of episodeEntries) {
    const shortsDir = path.join(episodesDir, epDir.name, "shorts");
    if (!fs.existsSync(shortsDir)) continue;

    const files = fs
      .readdirSync(shortsDir, { withFileTypes: true })
      .filter(
        (f) =>
          f.isFile() &&
          f.name.endsWith(".json") &&
          !f.name.endsWith(".timing.json")
      )
      .sort((a, b) => a.name.localeCompare(b.name));

    for (const file of files) {
      results.push(path.join(shortsDir, file.name));
    }
  }

  return results;
}

export function loadShortFromFile(filePath: string): DiscoveredShort {
  const absPath = path.resolve(filePath);
  const raw = fs.readFileSync(absPath, "utf-8");
  const json: unknown = JSON.parse(raw);
  const short = ShortScriptSchema.parse(json);

  const timingPath = getTimingPathForShortFile(absPath);
  let timing: TimingManifest | null = null;
  if (fs.existsSync(timingPath)) {
    const rawTiming = fs.readFileSync(timingPath, "utf-8");
    timing = TimingManifestSchema.parse(JSON.parse(rawTiming));
  }

  const fileStem = path.basename(absPath, ".json");
  return {
    filePath: absPath,
    relativePath: path.relative(PROJECT_ROOT, absPath),
    fileStem,
    timingPath,
    short,
    timing,
  };
}

export function loadAllShorts(episodesDir = EPISODES_DIR): DiscoveredShort[] {
  return discoverShortFiles(episodesDir).map(loadShortFromFile);
}

/**
 * Resolves a `--short <id-or-path>` CLI argument against discovered shorts
 * (matching `id`, `fileStem`, `<episode>/<id>`, or `<episode>/<fileStem>`) or a
 * direct JSON path safely inside `projectRoot`.
 */
export function resolveShortTarget(
  selector: string,
  projectRoot = PROJECT_ROOT
): DiscoveredShort {
  const trimmed = selector.trim();
  if (!trimmed) {
    throw new Error("--short argument cannot be empty");
  }

  // First check direct filesystem JSON paths when explicitly pointing to a .json file
  if (trimmed.endsWith(".json")) {
    const candidate = path.isAbsolute(trimmed)
      ? trimmed
      : path.resolve(projectRoot, trimmed);
    const safePath = assertPathInside(projectRoot, candidate);
    if (!fs.existsSync(safePath)) {
      throw new Error(`Short file not found: ${safePath}`);
    }
    return loadShortFromFile(safePath);
  }

  // Next match discovered shorts by id, fileStem, <episode>/<id>, or <episode>/<fileStem>
  const normalizedSelector = trimmed.replace(/\\/g, "/");
  const all = loadAllShorts(path.join(projectRoot, "content", "episodes"));
  const exactMatches = all.filter(
    (entry) =>
      entry.short.id === normalizedSelector ||
      entry.fileStem === normalizedSelector ||
      `${entry.short.episode}/${entry.short.id}` === normalizedSelector ||
      `${entry.short.episode}/${entry.fileStem}` === normalizedSelector
  );

  if (exactMatches.length === 1 && exactMatches[0]) {
    return exactMatches[0];
  }
  if (exactMatches.length > 1) {
    const paths = exactMatches.map((m) => m.relativePath).join(", ");
    throw new Error(
      `Ambiguous short selector "${trimmed}". Matches: ${paths}. Pass a file path or "<episode>/<id>".`
    );
  }

  // Fallback: if selector looks like an existing file path without .json suffix
  if (trimmed.includes("/") || trimmed.includes("\\")) {
    const candidate = path.isAbsolute(trimmed)
      ? trimmed
      : path.resolve(projectRoot, trimmed);
    const safePath = assertPathInside(projectRoot, candidate);
    if (fs.existsSync(safePath) && fs.statSync(safePath).isFile()) {
      return loadShortFromFile(safePath);
    }
  }

  const available = all
    .map((s) => `${s.short.episode}/${s.short.id} (${s.relativePath})`)
    .join("\n  ");
  throw new Error(
    `No short found matching "${trimmed}".` +
      (available
        ? `\nAvailable shorts:\n  ${available}`
        : "\nNo shorts found under content/episodes/.")
  );
}

export function parseCliArgs(argv: string[]): {
  flags: Record<string, string | boolean>;
  positional: string[];
} {
  const flags: Record<string, string | boolean> = {};
  const positional: string[] = [];

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (!token) continue;
    if (token.startsWith("--")) {
      const stripped = token.slice(2);
      const eqIdx = stripped.indexOf("=");
      if (eqIdx !== -1) {
        const key = stripped.slice(0, eqIdx);
        const val = stripped.slice(eqIdx + 1);
        flags[key] = BOOLEAN_FLAGS.has(key) ? val !== "false" && val !== "0" : val;
      } else if (BOOLEAN_FLAGS.has(stripped)) {
        flags[stripped] = true;
      } else {
        const next = argv[i + 1];
        if (next !== undefined && !next.startsWith("--")) {
          flags[stripped] = next;
          i++;
        } else {
          flags[stripped] = true;
        }
      }
    } else {
      positional.push(token);
    }
  }

  return { flags, positional };
}
