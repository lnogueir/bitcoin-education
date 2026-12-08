import type { ShortScript } from "../schema/episode";

/**
 * Built-in fallback demo short showcasing PLAIN MONEY's Modern Press Pop
 * aesthetic, punch-beat visuals, and alternating canvas moods.
 */
export const DEMO_SHORT: ShortScript = {
  id: "demo-plain-money-rules",
  episode: "ep00-preview",
  locale: "en",
  series: "PLAIN MONEY",
  title: "Why Your Groceries Cost Double",
  hook: "Your paycheck didn't shrink. The ruler did.",
  bridge: "everyday-economics",
  cta: {
    headline: "See How Open Rules Work",
    subline: "Follow PLAIN MONEY for Part 2.",
  },
  social: {
    youtubeTitle: "Why Your Groceries Cost Double | PLAIN MONEY",
    description:
      "When the money supply grows faster than real goods, everyday prices quietly climb. Here is the math in 40 seconds.",
    hashtags: ["#PlainMoney", "#Inflation", "#Economics", "#PersonalFinance"],
  },
  scenes: [
    {
      id: "hook",
      type: "title-card",
      accent: "orange",
      canvas: "light",
      sfx: "pop",
      durationSec: 3.4,
      narration:
        "Ever notice groceries doubled even though the food stayed the same?",
      visual: {
        kicker: "PLAIN MONEY",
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
      durationSec: 3.2,
      narration:
        "If someone adds more inches to a yardstick, nothing actually gets taller.",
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
      durationSec: 3.8,
      narration:
        "In just four years, trillions of new dollars entered the economy.",
      visual: {
        kicker: "MONEY SUPPLY",
        value: "+40%",
        unit: "MORE DOLLARS",
        label: "Created Since 2020",
        sublabel: "Chasing the same houses, eggs, and rent",
      },
    },
    {
      id: "compare-systems",
      type: "split-compare",
      accent: "cobalt",
      canvas: "deep",
      sfx: "pop",
      durationSec: 4.5,
      narration:
        "One system lets insiders add new money anytime. Another locks the cap in open code.",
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
            "Rules stay open for everyone to check",
            "No one can quietly add extra supply",
          ],
        },
      },
    },
    {
      id: "bottles-diagram",
      type: "diagram-flow",
      accent: "orange",
      canvas: "light",
      sfx: "tick",
      durationSec: 4.2,
      narration:
        "When extra units pour into the pool, every dollar already inside buys less.",
      visual: {
        heading: "GROWING POOL VS. FIXED POOL",
        mode: "scarcity-bottles",
        nodes: [
          "Expanding Pool",
          "Fixed Pool",
          "Each unit buys less",
          "Each unit holds weight",
          "FIXED",
        ],
        caption: "When supply keeps growing, each dollar buys less.",
      },
    },
    {
      id: "cta",
      type: "call-to-action",
      accent: "emerald",
      canvas: "deep",
      sfx: "chime",
      durationSec: 3.2,
      narration:
        "Next up: how an open ledger enforces a fixed cap without a bank.",
      visual: {
        headline: "How Can Money Have No Boss?",
        subline: "Follow PLAIN MONEY for Part 2.",
        thesisTag: "OPEN RULES",
      },
    },
  ],
};
