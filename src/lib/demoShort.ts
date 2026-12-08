import type { ShortScript } from "../schema/episode";

/**
 * Built-in fallback demo short so Remotion Studio works out-of-the-box even
 * before any episode JSON files are synced from `content/`.
 */
export const DEMO_SHORT: ShortScript = {
  id: "demo-second-enlightenment",
  episode: "ep00-preview",
  locale: "en",
  series: "THE SECOND ENLIGHTENMENT",
  title: "Why Separation of Money and State Matters",
  hook: "Three hundred years ago, we separated church and state. We forgot the money.",
  bridge: "history-philosophy",
  cta: {
    headline: "Understand the Monetary Shift",
    subline: "Follow for calm, first-principles Bitcoin history.",
  },
  social: {
    youtubeTitle: "Why We Must Separate Money and State | The Second Enlightenment",
    description:
      "The Enlightenment separated church and state to protect conscience. Bitcoin separates money and state to protect human time.",
    hashtags: ["#Bitcoin", "#MonetaryHistory", "#Enlightenment", "#Economics"],
  },
  scenes: [
    {
      id: "hook",
      type: "title-card",
      accent: "gold",
      durationSec: 6.2,
      narration:
        "Three hundred years ago, the Enlightenment separated church and state. Yet one monopoly survived untouched: money.",
      visual: {
        kicker: "FIRST PRINCIPLES",
        headline: "The Unfinished Enlightenment",
        subtitle: "Church and state separated. Money stayed centralized.",
      },
    },
    {
      id: "quote",
      type: "quote-moment",
      accent: "ivory",
      durationSec: 6.8,
      narration:
        "Friedrich Hayek warned we would never have good money again until we took it out of the hands of government.",
      visual: {
        quote:
          "I don't believe we shall ever have a good money again before we take the thing out of the hands of government.",
        author: "Friedrich Hayek",
        year: "1984",
        context: "Nobel Laureate in Economics",
      },
    },
    {
      id: "compare",
      type: "split-compare",
      accent: "crimson",
      durationSec: 7.5,
      narration:
        "Paper money runs on human discretion and unlimited issuance. Bitcoin runs on open verification and mathematical scarcity.",
      visual: {
        heading: "DISCRETION VS. MATHEMATICS",
        left: {
          label: "Fiat Currency",
          badge: "UNLIMITED",
          tone: "crimson",
          points: [
            "Supply expanded by decree",
            "Purchasing power quietly erodes",
            "Permissioned settlement rails",
          ],
        },
        right: {
          label: "Bitcoin Network",
          badge: "21M CAP",
          tone: "gold",
          points: [
            "Fixed monetary policy in code",
            "Verifiable by anyone on Earth",
            "Borderless peer-to-peer finality",
          ],
        },
      },
    },
    {
      id: "stat",
      type: "stat-reveal",
      accent: "gold",
      durationSec: 6.5,
      narration:
        "There will only ever be twenty-one million bitcoin. No committee, crisis, or election can print a single coin more.",
      visual: {
        kicker: "ABSOLUTE SCARCITY",
        value: "21,000,000",
        unit: "BTC MAX",
        label: "Hard-Capped Monetary Supply",
        sublabel: "Auditable every 10 minutes by anyone with a laptop",
        comparison: {
          fromLabel: "US M2 Money Supply (1971)",
          fromValue: 0.7,
          toLabel: "US M2 Money Supply (2024)",
          toValue: 21.2,
          unit: "T",
        },
      },
    },
    {
      id: "diagram",
      type: "diagram-flow",
      accent: "gold",
      durationSec: 6.5,
      narration:
        "Instead of trusting a central choke point that can freeze or inflate, every node independently enforces the same rules.",
      visual: {
        heading: "FROM MONOPOLY TO PROTOCOL",
        mode: "centralized-vs-p2p",
        caption: "No single point of failure. No privileged printer.",
      },
    },
    {
      id: "cta",
      type: "call-to-action",
      accent: "emerald",
      durationSec: 5.0,
      narration:
        "Money is stored human time. Follow the series to explore the second enlightenment from first principles.",
      visual: {
        headline: "Protect Your Time",
        subline: "Follow for Part 2 of The Second Enlightenment",
        thesisTag: "BITCOIN EDUCATION",
      },
    },
  ],
};
