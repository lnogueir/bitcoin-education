import type { ShortScript } from "../schema/episode";

/**
 * Built-in fallback demo short showcasing UNPRINTABLE's v4 studio motion graphics,
 * Modern Press Pop canvases, and the official tilted Bitcoin (₿) SVG emblem.
 */
export const DEMO_SHORT: ShortScript = {
  id: "demo-unprintable-rules",
  episode: "ep00-preview",
  locale: "en",
  series: "UNPRINTABLE",
  title: "Why Your Groceries Cost Double",
  hook: "Your paycheck didn't shrink. The ruler did.",
  bridge: "everyday-economics",
  cta: {
    headline: "See How Open Rules Work",
    subline: "Follow UNPRINTABLE for Part 2.",
  },
  social: {
    youtubeTitle: "Why Your Groceries Cost Double | UNPRINTABLE",
    description:
      "When the money supply grows faster than real goods, everyday prices quietly climb. Here is how fixed-rule money like Bitcoin changes the math.",
    hashtags: ["#Unprintable", "#Bitcoin", "#Inflation", "#Economics"],
  },
  scenes: [
    {
      id: "hook",
      type: "title-card",
      accent: "orange",
      canvas: "light",
      sfx: "pop",
      durationSec: 4.2,
      narration:
        "Ever notice groceries doubled even though the food on the shelf stayed the exact same?",
      visual: {
        kicker: "UNPRINTABLE",
        headline: "Why Groceries Cost Double",
        subtitle: "Your paycheck didn't shrink. The ruler did.",
      },
    },
    {
      id: "punch-ruler",
      type: "punch-beat",
      accent: "orange",
      canvas: "pop",
      sfx: "pop",
      durationSec: 4.5,
      narration:
        "If someone stretches a yardstick by adding extra inches, nothing in your house actually got taller.",
      visual: {
        icon: "money",
        kicker: "THE HIDDEN RULE",
        headline: "More Dollars Means Less Per Dollar",
        highlightWord: "Less Per Dollar",
      },
    },
    {
      id: "stat-m2",
      type: "stat-reveal",
      accent: "crimson",
      canvas: "alert",
      sfx: "tick",
      durationSec: 4.8,
      narration:
        "In just four years, trillions of new dollars flooded into the economy, chasing the same homes and groceries.",
      visual: {
        kicker: "MONEY SUPPLY",
        value: "+40%",
        unit: "MORE DOLLARS",
        label: "Created Since 2020",
        sublabel: "Chasing the same houses, eggs, and rent",
      },
    },
    {
      id: "bottles-diagram",
      type: "diagram-flow",
      accent: "orange",
      canvas: "light",
      sfx: "tick",
      durationSec: 5.2,
      narration:
        "Imagine one hundred rare water bottles worth a fortune. Now flood the desert with one hundred billion bottles — suddenly each bottle is worth pennies.",
      visual: {
        heading: "SCARCITY VS. FLOOD",
        mode: "scarcity-bottles",
        nodes: [
          "100 Rare Bottles",
          "100 Billion Bottles",
          "$$$ · HIGH VALUE",
          "¢ · WORTH PENNIES",
        ],
        caption: "When supply floods, each unit loses weight.",
      },
    },
    {
      id: "compare-systems",
      type: "split-compare",
      accent: "cobalt",
      canvas: "deep",
      sfx: "pop",
      durationSec: 5.6,
      narration:
        "One system lets insiders print new money during every crisis. Another locks the supply rule out in the open.",
      visual: {
        heading: "TWO WAYS TO RUN MONEY",
        left: {
          label: "Expandable Money",
          badge: "NO CAP",
          tone: "crimson",
          points: [
            "Supply grows in every crisis",
            "Savers quietly lose ground",
          ],
        },
        right: {
          label: "Fixed-Rule Money",
          badge: "FIXED",
          tone: "emerald",
          points: [
            "Rules stay open for anyone to check",
            "No one can quietly add extra supply",
          ],
        },
      },
    },
    {
      id: "bitcoin-payoff",
      type: "punch-beat",
      accent: "orange",
      canvas: "light",
      sfx: "chime",
      durationSec: 5.0,
      narration:
        "That is the core idea behind Bitcoin: twenty-one million coins, enforced by open math instead of promises.",
      visual: {
        icon: "bitcoin",
        kicker: "THE HARD CAP",
        headline: "21 Million Bitcoin. Not One More.",
        highlightWord: "21 Million",
        subtext: "Open math anyone can verify in seconds.",
      },
    },
    {
      id: "asset-matrix",
      type: "diagram-flow",
      accent: "cobalt",
      canvas: "deep",
      sfx: "tick",
      durationSec: 5.2,
      narration:
        "Compared side by side with cash, gold, and real estate, Bitcoin is the only one that is scarce, borderless, and open twenty-four seven.",
      visual: {
        heading: "HOW ASSETS STACK UP",
        mode: "asset-matrix",
        nodes: ["24/7", "Split It", "Fixed Cap", "No Bank"],
        caption: "Open rules, zero middlemen.",
      },
    },
    {
      id: "cta",
      type: "call-to-action",
      accent: "emerald",
      canvas: "deep",
      sfx: "chime",
      durationSec: 4.2,
      narration:
        "Next up: how an open ledger enforces a fixed cap without a single bank in charge.",
      visual: {
        headline: "How Can Money Have No Boss?",
        subline: "Follow UNPRINTABLE for Part 2.",
        thesisTag: "UNPRINTABLE",
      },
    },
  ],
};
