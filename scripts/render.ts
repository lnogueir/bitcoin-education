import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import {
  renderMedia,
  renderStill,
  selectComposition,
  type ChromiumOptions,
} from "@remotion/renderer";
import type { TimingManifest } from "../src/schema/episode";
import {
  PROJECT_ROOT,
  PUBLIC_DIR,
  assertPathInside,
  assertSafeSlug,
  loadAllShorts,
  loadShortFromFile,
  parseCliArgs,
  resolveShortTarget,
  type DiscoveredShort,
} from "./lib/content-loader";
import { loadDotEnv } from "./lib/env";
import { ensureSfxAssets } from "./generate-sfx";
import { generateVoiceForShort } from "./generate-voice";
import { syncShortsRegistry } from "./sync-registry";

type RenderFormat = "9:16" | "16:9";

const MACOS_SYSTEM_CHROME =
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

interface ResolvedBrowserConfig {
  browserExecutable: string | null;
  chromiumOptions?: ChromiumOptions;
  description: string;
}

function resolveBrowserConfig(
  flags: Record<string, string | boolean>
): ResolvedBrowserConfig {
  const cliPath =
    typeof flags["browser-executable"] === "string"
      ? flags["browser-executable"].trim()
      : undefined;
  const envPath = process.env.REMOTION_BROWSER_EXECUTABLE?.trim();
  const explicit = cliPath || envPath;

  let browserExecutable: string | null = null;
  let source = "Remotion bundled headless-shell";

  if (explicit) {
    if (explicit === "bundled" || explicit === "none") {
      browserExecutable = null;
      source = "Remotion bundled headless-shell (explicit override)";
    } else {
      if (!fs.existsSync(explicit)) {
        throw new Error(
          `Browser executable not found at "${explicit}". Set --browser-executable / REMOTION_BROWSER_EXECUTABLE to a valid Chrome binary path or "bundled".`
        );
      }
      browserExecutable = explicit;
      source = cliPath ? "--browser-executable" : "REMOTION_BROWSER_EXECUTABLE";
    }
  } else if (
    process.platform === "darwin" &&
    fs.existsSync(MACOS_SYSTEM_CHROME)
  ) {
    browserExecutable = MACOS_SYSTEM_CHROME;
    source = "macOS auto-detected Google Chrome";
  }

  // Remotion 4.0.242 passes `--headless=old` when `headless` is true (default),
  // which modern Google Chrome (132+) removed. Disable old-headless mode for
  // full Chrome binaries unless REMOTION_HEADLESS=true is explicitly requested.
  const forceHeadless = process.env.REMOTION_HEADLESS === "true";
  const isHeadlessShell =
    browserExecutable !== null &&
    path.basename(browserExecutable).toLowerCase().includes("headless-shell");

  const chromiumOptions: ChromiumOptions | undefined =
    browserExecutable !== null && !isHeadlessShell && !forceHeadless
      ? { headless: false }
      : undefined;

  const modeNote = chromiumOptions?.headless === false ? " [headless=false]" : "";
  const description = browserExecutable
    ? `${browserExecutable} (${source})${modeNote}`
    : source;

  return {
    browserExecutable,
    chromiumOptions,
    description,
  };
}

function hasAllReferencedAudio(target: DiscoveredShort): boolean {
  if (!target.timing) return false;
  if (target.timing.fullTrackAudioFile) {
    const absFull = assertPathInside(
      PUBLIC_DIR,
      path.join(PUBLIC_DIR, target.timing.fullTrackAudioFile)
    );
    if (!fs.existsSync(absFull)) return false;
    return target.short.scenes.every(
      (scene) => target.timing?.scenes[scene.id] !== undefined
    );
  }
  for (const scene of target.short.scenes) {
    const timingScene = target.timing.scenes[scene.id];
    if (!timingScene) return false;
    if (timingScene.audioFile) {
      const absAudio = assertPathInside(
        PUBLIC_DIR,
        path.join(PUBLIC_DIR, timingScene.audioFile)
      );
      if (!fs.existsSync(absAudio)) return false;
    }
  }
  return true;
}

/**
 * Validates every referenced audio path (`fullTrackAudioFile` and per-scene `audioFile`)
 * stays strictly inside `PUBLIC_DIR`.
 * If any referenced audio files are missing on disk (e.g., timing manifest exists
 * without generated audio and `--with-voice` was omitted), logs a clear warning
 * and strips the missing references so Remotion renders cleanly instead of crashing.
 */
function sanitizeTimingForRender(
  target: DiscoveredShort
): TimingManifest | null {
  if (!target.timing) return null;

  const missingFiles: string[] = [];
  let sanitizedFullTrack: string | undefined = target.timing.fullTrackAudioFile;

  if (sanitizedFullTrack) {
    const absFull = assertPathInside(
      PUBLIC_DIR,
      path.join(PUBLIC_DIR, sanitizedFullTrack)
    );
    if (!fs.existsSync(absFull)) {
      missingFiles.push(sanitizedFullTrack);
      sanitizedFullTrack = undefined;
    }
  }

  const sanitizedScenes: TimingManifest["scenes"] = {};

  for (const [sceneId, sceneTiming] of Object.entries(target.timing.scenes)) {
    if (!sceneTiming.audioFile) {
      sanitizedScenes[sceneId] = sceneTiming;
      continue;
    }

    const absAudio = assertPathInside(
      PUBLIC_DIR,
      path.join(PUBLIC_DIR, sceneTiming.audioFile)
    );

    if (fs.existsSync(absAudio)) {
      sanitizedScenes[sceneId] = sceneTiming;
    } else {
      missingFiles.push(sceneTiming.audioFile);
      const { audioFile: _omitted, ...rest } = sceneTiming;
      sanitizedScenes[sceneId] = rest;
    }
  }

  if (missingFiles.length > 0) {
    console.warn(
      `  ⚠ Warning: ${missingFiles.length} audio file(s) referenced in ${path.relative(PROJECT_ROOT, target.timingPath)} are missing on disk.`
    );
    console.warn(
      `    Rendering silently for missing audio. Run with --with-voice (or \`npm run voice -- --short ${target.short.id}\`) to generate audio.`
    );
  }

  const { fullTrackAudioFile: _prevFull, ...restManifest } = target.timing;
  return {
    ...restManifest,
    ...(sanitizedFullTrack ? { fullTrackAudioFile: sanitizedFullTrack } : {}),
    scenes: sanitizedScenes,
  };
}

async function main(): Promise<void> {
  loadDotEnv(PROJECT_ROOT);
  const { flags } = parseCliArgs(process.argv.slice(2));

  const formatRaw = typeof flags.format === "string" ? flags.format : "9:16";
  if (formatRaw !== "9:16" && formatRaw !== "16:9") {
    throw new Error(`Invalid --format "${formatRaw}". Use "9:16" or "16:9".`);
  }
  const format: RenderFormat = formatRaw;
  const compositionId = format === "16:9" ? "ShortLandscape" : "ShortVertical";
  const formatSlug = format === "16:9" ? "16x9" : "9x16";

  const withVoice = Boolean(flags["with-voice"]);
  const withThumb = Boolean(flags.thumb);
  const noMusic = Boolean(flags["no-music"]);
  const noSfx = Boolean(flags["no-sfx"]);
  const outDirArg = typeof flags["out-dir"] === "string" ? flags["out-dir"] : "out";
  const outRoot = assertPathInside(
    PROJECT_ROOT,
    path.isAbsolute(outDirArg) ? outDirArg : path.resolve(PROJECT_ROOT, outDirArg)
  );

  let targets: DiscoveredShort[];
  if (flags.all) {
    targets = loadAllShorts();
    if (targets.length === 0) {
      console.log("No shorts found under content/episodes/**/shorts/*.json.");
      return;
    }
  } else if (typeof flags.short === "string") {
    targets = [resolveShortTarget(flags.short)];
  } else {
    console.error(
      "Usage: npm run render -- --short <id-or-path> | --all [--format 9:16|16:9] [--thumb] [--with-voice] [--no-music] [--no-sfx] [--out-dir out] [--browser-executable <path>]"
    );
    process.exit(1);
  }

  const browserConfig = resolveBrowserConfig(flags);
  console.log(`Browser: ${browserConfig.description}`);

  // Generate voiceover first if requested and timing/audio is missing
  if (withVoice) {
    for (let i = 0; i < targets.length; i++) {
      const target = targets[i];
      if (!target) continue;
      if (!hasAllReferencedAudio(target)) {
        await generateVoiceForShort(target);
        targets[i] = loadShortFromFile(target.filePath);
      }
    }
  }

  // Keep studio registry synced
  syncShortsRegistry();

  // Ensure public dir and programmatic SFX/ambient bed assets exist before bundling
  fs.mkdirSync(PUBLIC_DIR, { recursive: true });
  const sfxResult = ensureSfxAssets(PUBLIC_DIR);
  if (sfxResult.created.length > 0) {
    console.log(
      `Generated ${sfxResult.created.length} SFX asset(s) in public/audio-fx/`
    );
  }

  const customMusicPath = assertPathInside(
    PUBLIC_DIR,
    path.join(PUBLIC_DIR, "music", "bed.mp3")
  );
  const resolvedBedFile = fs.existsSync(customMusicPath)
    ? "music/bed.mp3"
    : "audio-fx/bed.wav";

  const audioFx: {
    sfxEnabled: boolean;
    musicEnabled: boolean;
    musicBedFile?: string;
  } = {
    sfxEnabled: !noSfx,
    musicEnabled: !noMusic,
    musicBedFile: noMusic ? undefined : resolvedBedFile,
  };

  console.log(
    `Audio FX: sfx=${audioFx.sfxEnabled ? "on" : "off"}, music=${audioFx.musicEnabled ? resolvedBedFile : "off"}`
  );

  console.log(`\nBundling Remotion project...`);
  const entryPoint = path.join(PROJECT_ROOT, "src", "index.ts");
  const serveUrl = await bundle({
    entryPoint,
    publicDir: PUBLIC_DIR,
  });

  for (const target of targets) {
    const safeEpisode = assertSafeSlug(target.short.episode, "episode");
    const safeStem = assertSafeSlug(target.fileStem, "shortId");
    const episodeOutDir = assertPathInside(
      outRoot,
      path.join(outRoot, safeEpisode)
    );
    fs.mkdirSync(episodeOutDir, { recursive: true });

    const outputVideoPath = path.join(
      episodeOutDir,
      `${safeStem}-${formatSlug}.mp4`
    );

    const safeTiming = sanitizeTimingForRender(target);
    const inputProps = {
      short: target.short,
      timing: safeTiming,
      audioFx,
    };

    const composition = await selectComposition({
      serveUrl,
      id: compositionId,
      inputProps,
      browserExecutable: browserConfig.browserExecutable,
      chromiumOptions: browserConfig.chromiumOptions,
    });

    console.log(
      `\nRendering "${target.short.id}" [${format}, ${composition.durationInFrames} frames @ ${composition.fps}fps]`
    );

    let lastLoggedPct = -10;
    await renderMedia({
      composition,
      serveUrl,
      codec: "h264",
      outputLocation: outputVideoPath,
      inputProps,
      browserExecutable: browserConfig.browserExecutable,
      chromiumOptions: browserConfig.chromiumOptions,
      onProgress: ({ progress }) => {
        const pct = Math.floor(progress * 100);
        if (pct >= lastLoggedPct + 20 || pct === 100) {
          lastLoggedPct = pct;
          process.stdout.write(`  progress: ${pct}%\r`);
        }
      },
    });
    console.log(
      `  ✓ Video written: ${path.relative(PROJECT_ROOT, outputVideoPath)}        `
    );

    if (withThumb) {
      const thumbComp = await selectComposition({
        serveUrl,
        id: "ThumbnailStill",
        inputProps: { short: target.short },
        browserExecutable: browserConfig.browserExecutable,
        chromiumOptions: browserConfig.chromiumOptions,
      });
      const outputThumbPath = path.join(
        episodeOutDir,
        `${safeStem}-thumb.png`
      );
      await renderStill({
        composition: thumbComp,
        serveUrl,
        output: outputThumbPath,
        inputProps: { short: target.short },
        browserExecutable: browserConfig.browserExecutable,
        chromiumOptions: browserConfig.chromiumOptions,
      });
      console.log(
        `  ✓ Thumbnail written: ${path.relative(PROJECT_ROOT, outputThumbPath)}`
      );
    }
  }

  console.log("\nRender pipeline complete.");
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
