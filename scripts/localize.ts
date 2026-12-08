import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  ShortScriptSchema,
  type Scene,
  type ShortScript,
} from "../src/schema/episode";
import {
  PROJECT_ROOT,
  assertPathInside,
  parseCliArgs,
  resolveShortTarget,
} from "./lib/content-loader";
import { loadDotEnv } from "./lib/env";
import { syncShortsRegistry } from "./sync-registry";

const LOCALE_NAMES: Record<string, string> = {
  es: "Spanish",
  pt: "Portuguese",
  "pt-br": "Brazilian Portuguese",
  fr: "French",
  de: "German",
  it: "Italian",
  ja: "Japanese",
  ko: "Korean",
  zh: "Simplified Chinese",
  hi: "Hindi",
  ar: "Arabic",
  tr: "Turkish",
  nl: "Dutch",
  pl: "Polish",
};

export function normalizeLocaleCode(raw: string): string {
  const cleaned = raw.trim().toLowerCase();
  if (!/^[a-z]{2,3}(?:-[a-z0-9]{2,4})?$/.test(cleaned)) {
    throw new Error(
      `Invalid locale "${raw}". Use BCP-47 short codes like "es", "pt", "pt-br", "fr", "de".`
    );
  }
  return cleaned;
}

export function buildLocalizedTemplate(
  source: ShortScript,
  locale: string
): ShortScript {
  const normLocale = normalizeLocaleCode(locale);
  const baseId = source.id.replace(new RegExp(`-${normLocale}$`), "");
  const localizedId = `${baseId}-${normLocale}`;

  return ShortScriptSchema.parse({
    ...source,
    id: localizedId,
    locale: normLocale,
  });
}

export function enforceLocalizationInvariants(
  source: ShortScript,
  translated: ShortScript,
  locale: string
): ShortScript {
  const normLocale = normalizeLocaleCode(locale);
  const template = buildLocalizedTemplate(source, normLocale);

  if (translated.scenes.length !== source.scenes.length) {
    throw new Error(
      `Localized scene count mismatch: expected ${source.scenes.length}, got ${translated.scenes.length}`
    );
  }

  const mergedScenes: Scene[] = source.scenes.map((srcScene, idx) => {
    const trScene = translated.scenes[idx];
    if (!trScene || trScene.type !== srcScene.type) {
      throw new Error(
        `Localized scene[${idx}] type mismatch: expected "${srcScene.type}", got "${trScene?.type ?? "missing"}"`
      );
    }

    const baseLocked = {
      id: srcScene.id,
      accent: srcScene.accent,
      durationSec: srcScene.durationSec,
      ...(srcScene.canvas !== undefined ? { canvas: srcScene.canvas } : {}),
      ...(srcScene.sfx !== undefined ? { sfx: srcScene.sfx } : {}),
      narration: trScene.narration,
    };

    switch (srcScene.type) {
      case "title-card":
        return {
          ...baseLocked,
          type: "title-card",
          visual: (trScene as Extract<Scene, { type: "title-card" }>).visual,
        };
      case "punch-beat": {
        const trVis = (trScene as Extract<Scene, { type: "punch-beat" }>).visual;
        return {
          ...baseLocked,
          type: "punch-beat",
          visual: {
            ...trVis,
            ...(srcScene.visual.icon !== undefined
              ? { icon: srcScene.visual.icon }
              : {}),
          },
        };
      }
      case "quote-moment":
        return {
          ...baseLocked,
          type: "quote-moment",
          visual: (trScene as Extract<Scene, { type: "quote-moment" }>).visual,
        };
      case "split-compare": {
        const trVis = (trScene as Extract<Scene, { type: "split-compare" }>).visual;
        return {
          ...baseLocked,
          type: "split-compare",
          visual: {
            ...trVis,
            left: { ...trVis.left, tone: srcScene.visual.left.tone },
            right: { ...trVis.right, tone: srcScene.visual.right.tone },
          },
        };
      }
      case "stat-reveal": {
        const trVis = (trScene as Extract<Scene, { type: "stat-reveal" }>).visual;
        return {
          ...baseLocked,
          type: "stat-reveal",
          visual: {
            ...trVis,
            comparison: srcScene.visual.comparison
              ? {
                  ...(trVis.comparison ?? srcScene.visual.comparison),
                  fromValue: srcScene.visual.comparison.fromValue,
                  toValue: srcScene.visual.comparison.toValue,
                }
              : undefined,
          },
        };
      }
      case "timeline": {
        const trVis = (trScene as Extract<Scene, { type: "timeline" }>).visual;
        return {
          ...baseLocked,
          type: "timeline",
          visual: {
            ...trVis,
            items: srcScene.visual.items.map((srcItem, itemIdx) => {
              const trItem = trVis.items[itemIdx] ?? srcItem;
              return {
                ...trItem,
                highlight: srcItem.highlight,
              };
            }),
          },
        };
      }
      case "diagram-flow": {
        const trVis = (trScene as Extract<Scene, { type: "diagram-flow" }>).visual;
        return {
          ...baseLocked,
          type: "diagram-flow",
          visual: {
            ...trVis,
            mode: srcScene.visual.mode,
          },
        };
      }
      case "call-to-action":
        return {
          ...baseLocked,
          type: "call-to-action",
          visual: (trScene as Extract<Scene, { type: "call-to-action" }>).visual,
        };
    }
  });

  return ShortScriptSchema.parse({
    ...translated,
    id: template.id,
    episode: source.episode,
    locale: normLocale,
    bridge: source.bridge,
    scenes: mergedScenes,
  });
}

async function translateShortWithOpenAi(
  source: ShortScript,
  locale: string
): Promise<ShortScript> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not set");
  }

  const normLocale = normalizeLocaleCode(locale);
  const languageName = LOCALE_NAMES[normLocale] ?? normLocale;
  const model = process.env.OPENAI_TRANSLATE_MODEL ?? "gpt-4o-mini";
  const template = buildLocalizedTemplate(source, normLocale);

  const systemPrompt = [
    `You are an expert editorial translator specializing in monetary history, philosophy, and Bitcoin education.`,
    `Translate the provided JSON short-video script into natural, idiomatic, concise ${languageName} (locale: "${normLocale}") suited for spoken narration and crisp kinetic typography.`,
    `STRICT RULES:`,
    `1. Return ONLY valid JSON matching the exact input schema.`,
    `2. NEVER change: id, episode, locale, bridge, scenes[].id, scenes[].type, scenes[].accent, scenes[].canvas, scenes[].sfx, scenes[].durationSec, visual.icon, visual.mode, visual.left.tone, visual.right.tone, visual.comparison.fromValue, visual.comparison.toValue, visual.items[].highlight.`,
    `3. Translate all human-readable copy: series, title, hook, cta, social (youtubeTitle, description, hashtags), scenes[].narration, and all human-readable visual strings.`,
    `4. Keep narration concise so spoken timing remains roughly equivalent to the original.`,
  ].join("\n");

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    signal: AbortSignal.timeout(60_000),
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0.25,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: JSON.stringify(template, null, 2) },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(
      `OpenAI translation failed (${response.status}): ${errText.slice(0, 300)}`
    );
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("OpenAI returned an empty translation response");
  }

  const parsed: unknown = JSON.parse(content);
  const validated = ShortScriptSchema.parse(parsed);

  // Enforce all structural invariants regardless of model output
  return enforceLocalizationInvariants(source, validated, normLocale);
}

async function main(): Promise<void> {
  loadDotEnv(PROJECT_ROOT);
  const { flags } = parseCliArgs(process.argv.slice(2));

  const shortArg = typeof flags.short === "string" ? flags.short : "";
  const localeArg = typeof flags.locale === "string" ? flags.locale : "";
  const force = Boolean(flags.force);

  if (!shortArg || !localeArg) {
    console.error(
      "Usage: npm run localize -- --short <id-or-path> --locale <es|pt|fr|de|...> [--force]"
    );
    process.exit(1);
  }

  const locale = normalizeLocaleCode(localeArg);
  const target = resolveShortTarget(shortArg);
  const dir = path.dirname(target.filePath);
  const baseStem = target.fileStem.replace(/\.[a-z]{2,3}(?:-[a-z0-9]{2,4})?$/i, "");
  const outputPath = assertPathInside(
    dir,
    path.join(dir, `${baseStem}.${locale}.json`)
  );

  if (fs.existsSync(outputPath) && !force) {
    throw new Error(
      `Localized file already exists: ${path.relative(PROJECT_ROOT, outputPath)}. Pass --force to overwrite.`
    );
  }

  let localized: ShortScript;
  let mode: "openai" | "template";

  if (process.env.OPENAI_API_KEY) {
    console.log(
      `Translating "${target.short.id}" -> "${locale}" via OpenAI...`
    );
    localized = await translateShortWithOpenAi(target.short, locale);
    mode = "openai";
  } else {
    localized = buildLocalizedTemplate(target.short, locale);
    mode = "template";
  }

  fs.writeFileSync(
    outputPath,
    `${JSON.stringify(localized, null, 2)}\n`,
    "utf-8"
  );

  const relOut = path.relative(PROJECT_ROOT, outputPath);
  if (mode === "openai") {
    console.log(`✓ Translated short written to ${relOut}`);
  } else {
    console.log(`✓ Localized template written to ${relOut}`);
    console.log(
      `  (OPENAI_API_KEY not set — translate the strings manually or with any LLM, then run: npm run voice -- --short ${relOut})`
    );
  }

  syncShortsRegistry();
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}
