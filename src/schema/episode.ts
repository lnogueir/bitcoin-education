import { z } from "zod";

export const SlugSchema = z
  .string()
  .min(1, "Slug cannot be empty")
  .max(120, "Slug too long")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Must be a lowercase kebab-case slug");

export const BridgeSchema = z.enum([
  "history-philosophy",
  "everyday-economics",
  "human-rights",
  "investor-thesis",
]);

export const AccentSchema = z.enum([
  "gold",
  "crimson",
  "emerald",
  "ivory",
  "orange",
  "cobalt",
]);

export const CanvasMoodSchema = z.enum([
  "auto",
  "light",
  "deep",
  "alert",
  "pop",
]);

export const SfxCueSchema = z.enum([
  "auto",
  "pop",
  "whoosh",
  "tick",
  "chime",
  "none",
]);

export const ToneSchema = z.enum(["muted", "crimson", "gold", "emerald"]);

export const CtaSchema = z.object({
  headline: z.string().min(1),
  subline: z.string().min(1),
});

export const SocialSchema = z.object({
  youtubeTitle: z.string().min(1).max(100),
  description: z.string().min(1),
  hashtags: z.array(z.string().min(1)).min(1),
});

const BaseSceneFields = {
  id: SlugSchema,
  narration: z.string().min(1, "Scene narration cannot be empty"),
  durationSec: z.number().positive("durationSec must be positive"),
  accent: AccentSchema.default("gold"),
  canvas: CanvasMoodSchema.optional(),
  sfx: SfxCueSchema.optional(),
};

export const TitleCardVisualSchema = z.object({
  kicker: z.string().min(1).optional(),
  headline: z.string().min(1),
  subtitle: z.string().min(1).optional(),
});

export const QuoteMomentVisualSchema = z.object({
  quote: z.string().min(1),
  author: z.string().min(1),
  year: z.string().min(1).optional(),
  context: z.string().min(1).optional(),
});

export const SplitCompareColumnSchema = z.object({
  label: z.string().min(1),
  badge: z.string().min(1).optional(),
  points: z.array(z.string().min(1)).min(1).max(6),
  tone: ToneSchema.optional(),
});

export const SplitCompareVisualSchema = z.object({
  heading: z.string().min(1).optional(),
  left: SplitCompareColumnSchema,
  right: SplitCompareColumnSchema,
});

export const StatComparisonSchema = z.object({
  fromLabel: z.string().min(1),
  fromValue: z.number(),
  toLabel: z.string().min(1),
  toValue: z.number(),
  unit: z.string().optional(),
});

export const StatRevealVisualSchema = z.object({
  kicker: z.string().min(1).optional(),
  value: z.string().min(1),
  unit: z.string().min(1).optional(),
  label: z.string().min(1),
  sublabel: z.string().min(1).optional(),
  comparison: StatComparisonSchema.optional(),
});

export const TimelineItemSchema = z.object({
  year: z.string().min(1),
  title: z.string().min(1),
  detail: z.string().min(1).optional(),
  highlight: z.boolean().optional(),
});

export const TimelineVisualSchema = z.object({
  heading: z.string().min(1).optional(),
  items: z.array(TimelineItemSchema).min(2).max(6),
});

export const DiagramModeSchema = z.enum([
  "centralized-vs-p2p",
  "debt-snowball",
  "scarcity-bottles",
  "asset-matrix",
]);

export const DiagramFlowVisualSchema = z.object({
  heading: z.string().min(1).optional(),
  mode: DiagramModeSchema,
  caption: z.string().min(1).optional(),
  nodes: z.array(z.string().min(1)).max(8).optional(),
});

export const CallToActionVisualSchema = z.object({
  headline: z.string().min(1),
  subline: z.string().min(1),
  thesisTag: z.string().min(1).optional(),
});

export const PunchBeatIconSchema = z.enum([
  "flame",
  "money",
  "snowball",
  "lock",
  "bottle",
  "scale",
  "bolt",
  "shield",
  "clock",
  "globe",
  "bitcoin",
]);

export const PunchBeatVisualSchema = z.object({
  icon: PunchBeatIconSchema.optional(),
  kicker: z.string().trim().min(1).max(60).optional(),
  headline: z.string().trim().min(1).max(110),
  highlightWord: z.string().trim().min(1).max(50).optional(),
  subtext: z.string().trim().min(1).max(160).optional(),
});

export const TitleCardSceneSchema = z.object({
  ...BaseSceneFields,
  type: z.literal("title-card"),
  visual: TitleCardVisualSchema,
});

export const QuoteMomentSceneSchema = z.object({
  ...BaseSceneFields,
  type: z.literal("quote-moment"),
  visual: QuoteMomentVisualSchema,
});

export const SplitCompareSceneSchema = z.object({
  ...BaseSceneFields,
  type: z.literal("split-compare"),
  visual: SplitCompareVisualSchema,
});

export const StatRevealSceneSchema = z.object({
  ...BaseSceneFields,
  type: z.literal("stat-reveal"),
  visual: StatRevealVisualSchema,
});

export const TimelineSceneSchema = z.object({
  ...BaseSceneFields,
  type: z.literal("timeline"),
  visual: TimelineVisualSchema,
});

export const DiagramFlowSceneSchema = z.object({
  ...BaseSceneFields,
  type: z.literal("diagram-flow"),
  visual: DiagramFlowVisualSchema,
});

export const CallToActionSceneSchema = z.object({
  ...BaseSceneFields,
  type: z.literal("call-to-action"),
  visual: CallToActionVisualSchema,
});

export const PunchBeatSceneSchema = z.object({
  ...BaseSceneFields,
  type: z.literal("punch-beat"),
  visual: PunchBeatVisualSchema,
});

export const SceneSchema = z.discriminatedUnion("type", [
  TitleCardSceneSchema,
  QuoteMomentSceneSchema,
  SplitCompareSceneSchema,
  StatRevealSceneSchema,
  TimelineSceneSchema,
  DiagramFlowSceneSchema,
  CallToActionSceneSchema,
  PunchBeatSceneSchema,
]);

export const ShortScriptSchema = z
  .object({
    id: SlugSchema,
    episode: SlugSchema,
    locale: z.string().min(2).max(15).default("en"),
    series: z.string().min(1),
    title: z.string().min(1),
    hook: z.string().min(1),
    bridge: BridgeSchema,
    cta: CtaSchema,
    social: SocialSchema,
    scenes: z.array(SceneSchema).min(3).max(18),
  })
  .superRefine((data, ctx) => {
    const seen = new Set<string>();
    data.scenes.forEach((scene, index) => {
      if (seen.has(scene.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate scene id "${scene.id}"`,
          path: ["scenes", index, "id"],
        });
      }
      seen.add(scene.id);
    });
  });

export const TimingProviderSchema = z.enum([
  "macos-say",
  "edge-tts",
  "elevenlabs",
  "openai",
  "estimated",
]);

export const WordTimingSchema = z.object({
  word: z.string().min(1),
  startSec: z.number().nonnegative(),
  endSec: z.number().nonnegative(),
});

export const SafeRelativeAudioPathSchema = z
  .string()
  .min(1)
  .refine(
    (val) =>
      !val.startsWith("/") &&
      !val.includes("\\") &&
      !val.includes("\0") &&
      !val.split("/").some((seg) => seg === "" || seg === "." || seg === ".."),
    "audioFile must be a safe relative POSIX path without leading '/' or '..' segments"
  );

export const SceneTimingSchema = z.object({
  audioFile: SafeRelativeAudioPathSchema.optional(),
  startSec: z.number().nonnegative().optional(),
  endSec: z.number().positive().optional(),
  durationSec: z.number().positive(),
  wordTimings: z.array(WordTimingSchema),
});

export const TimingManifestSchema = z.object({
  shortId: z.string().min(1),
  provider: TimingProviderSchema,
  voice: z.string().min(1),
  fps: z.number().int().positive().default(30),
  fullTrackAudioFile: SafeRelativeAudioPathSchema.optional(),
  scenes: z.record(z.string(), SceneTimingSchema),
});

export type Bridge = z.infer<typeof BridgeSchema>;
export type Accent = z.infer<typeof AccentSchema>;
export type CanvasMood = z.infer<typeof CanvasMoodSchema>;
export type SfxCue = z.infer<typeof SfxCueSchema>;
export type Tone = z.infer<typeof ToneSchema>;
export type DiagramMode = z.infer<typeof DiagramModeSchema>;
export type PunchBeatIcon = z.infer<typeof PunchBeatIconSchema>;
export type TitleCardScene = z.infer<typeof TitleCardSceneSchema>;
export type QuoteMomentScene = z.infer<typeof QuoteMomentSceneSchema>;
export type SplitCompareScene = z.infer<typeof SplitCompareSceneSchema>;
export type StatRevealScene = z.infer<typeof StatRevealSceneSchema>;
export type TimelineScene = z.infer<typeof TimelineSceneSchema>;
export type DiagramFlowScene = z.infer<typeof DiagramFlowSceneSchema>;
export type CallToActionScene = z.infer<typeof CallToActionSceneSchema>;
export type PunchBeatScene = z.infer<typeof PunchBeatSceneSchema>;
export type Scene = z.infer<typeof SceneSchema>;
export type ShortScript = z.infer<typeof ShortScriptSchema>;
export type TimingProvider = z.infer<typeof TimingProviderSchema>;
export type VoiceProvider = TimingProvider;
export type WordTiming = z.infer<typeof WordTimingSchema>;
export type SceneTiming = z.infer<typeof SceneTimingSchema>;
export type TimingManifest = z.infer<typeof TimingManifestSchema>;
