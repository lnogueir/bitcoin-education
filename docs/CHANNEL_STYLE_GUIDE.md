# UNPRINTABLE — Channel Style Guide

> **21M · OPEN RULES (v5 Continuous Living Canvas)** — Original, deeply researched, plain-English mini-documentaries on money, history, national debt, and Bitcoin for everyday viewers on YouTube Shorts, TikTok, and Reels.

Think **Johnny Harris × Vox × Kurzgesagt**: verified real-world data, vivid concrete hooks, idiomatic spoken storytelling flowing in one continuous breath, unmistakable Bitcoin design, zero crypto-bro hype, zero price targets, and zero lecturing.

---

## 1. Brand Identity & Editorial Voice

- **Channel Name:** **`UNPRINTABLE`**
- **Series Field:** Keep `"series": "UNPRINTABLE"` consistent across every Short for instant visual recognition.
- **Tagline (`thesisTag`):** **`21M · OPEN RULES`**
- **Flagship Hashtag:** **`#Unprintable`**
- **Core Story Arc:** **Problem** (debt snowball & shrinking buying power) → **Context** (every asset has real trade-offs) → **Solution** (Bitcoin's specific pros and cons, told honestly).
- **Voice & Idiomatic Storytelling Principles:**
  1. **Original, researched scripts—never stiff paraphrases.** Ground every Short in surprising, verified facts (e.g., $40T U.S. debt & $1.05T annual interest beating defense and 13× federal education; Nixon interrupting *Bonanza* on August 15, 1971; $25,200 vs. $410,000 homes; Rome's `XXI` <5% silver coins; March 2026's 20M-mined Bitcoin milestone; 13+ years of 100% network uptime).
  2. **Natural, idiomatic everyday English.** Say **"pros and cons"**, **"trade-offs"**, **"buying power"**, and **"no free lunch"**—never awkward euphemisms like *"pros and downsides"* or robotic bullet lists.
  3. **Written for one continuous spoken breath.** Voiceovers synthesize as a single continuous track (`en-US-ChristopherNeural` via `edge-tts` with real `WordBoundary` sync), so every scene flows seamlessly into the next with zero stitched pauses.
  4. **Confident on Bitcoin, honest on cons.** Explain clearly *why* Bitcoin's unprintable 21M cap exists without hesitation, while candidly naming its four real cons (50% crashes, 17-year track record, shifting tax/bank policy, zero cash flow).
  5. **Breathable sentences.** Every spoken sentence stays **`<= 18 words`** (sweet spot: **7–15 words**).

---

## 2. Continuous Living Canvas: Seamless Cream ↔ Cobalt Rhythm (v5)

Instead of jarring slide-deck wipes, segmented slide bars, slide counters, or full-screen orange flashes, every `UNPRINTABLE` Short flows on a **single continuous living canvas** that smoothly color-morphs between beats like *Vox* and *Kurzgesagt*:

### Canvas Moods (`canvas`)

| Canvas | Visual Feel | Role in the Editorial Arc | Recommended Accents |
| --- | --- | --- | --- |
| **`light`** | Warm Editorial Cream | Primary story canvas — comparisons, timelines, diagrams, calm takeaways | `cobalt`, `crimson`, `emerald`, `orange` |
| **`deep`** | Deep Electric Cobalt (`#0E1A38`) | Authority, depth, **signature `"icon": "bitcoin"` spotlight**, and every closing CTA | `orange`, `gold`, `emerald`, `crimson`, `ivory` |
| **`alert`** | Press Crimson Impact | **Use strictly on Scene 1 Hook (at most once per Short)** for the single sharpest shock stat | `ivory`, `gold` |
| **`pop`** | Legacy Signal Orange | **Avoid in v5** — use `deep` Electric Cobalt with `accent: "orange"` so the pure `#F7931A` Bitcoin coin glows cleanly with zero dark medallion behind it | — |
| **`auto`** | Engine default fallback | Only when letting the renderer infer a default | Any valid accent |

### Valid Accents (`accent`)
`gold` · `crimson` · `emerald` · `ivory` · `orange` · `cobalt`

### Canonical 8-Scene & 9-Scene Editorial Arcs
```text
8-Scene Arc (with Scene 1 shock hook):
alert (1: Hook) → deep (2: Data/Diagram) → light (3: Context/Trap)
→ deep (4: Analogy/Contrast) → light (5: Comparison/Quote)
→ deep (6: Bitcoin Spotlight + icon: "bitcoin", accent: "orange")
→ light (7: Honest Takeaway) → deep (8: CTA · "21M · OPEN RULES")

9-Scene Arc (e.g., 02-seven-properties):
alert (1) → light (2) → deep (3) → light (4) → deep (5) → light (6)
→ deep (7: Bitcoin Spotlight + icon: "bitcoin", accent: "orange")
→ light (8) → deep (9: CTA)
```

- **Never** repeat the same `canvas` across two consecutive scenes.
- **Never** use `alert` after Scene 1 (at most once per Short).
- **Never** use slide counters or segmented progress bars—let the continuous backdrop color-morph carry pacing smoothly.

---

## 3. Bitcoin Spotlight & Official Logo (`icon: "bitcoin"`)

- Every Short MUST feature a dedicated `punch-beat` scene with **`"icon": "bitcoin"`** on **`"canvas": "deep"`** (Deep Electric Cobalt `#0E1A38`) paired with **`"accent": "orange"`**.
- On `deep` Cobalt, the pure vibrant Bitcoin Orange (`#F7931A`) coin glows with a soft ambient amber halo and **zero dark/black medallion circle** behind it, while the highlighted punchline word pops cleanly in matching Bitcoin Orange.
- Pair `"icon": "bitcoin"` with crisp kickers (`MARCH 2026 MILESTONE`, `13+ YEARS · 100% UPTIME`, `TRAIT #7 · UNSEIZABLE`) and specific punchlines (`"20M Mined. 21M Max."`, `"Rules, Not Rulers"`, `"The Printing Press of Money"`, `"Unprintable. Not Risk-Free."`).

---

## 4. Typography, Captions & Continuous Audio Sync

- **Single-Track Continuous Voiceover:** Default neural voice is **`en-US-ChristopherNeural`** (via free `edge-tts`) with exact `WordBoundary` timestamps synced directly to scene transitions and captions—zero robotic between-scene splices.
- **No Unspaced Em-Dashes in Narration:** Avoid glued tokens like `Earth—each` in spoken `narration` so word-level captions break naturally on clean word boundaries.
- **On-Screen Scannability:**
  - `kicker` (1–3 words, ALL CAPS): fast editorial context tag.
  - `headline` (2–5 words): punchy visual focal point reinforcing the narration.
  - `highlightWord` (`punch-beat`): exact verbatim substring of `headline`.
  - `subtext` / `subtitle` (3–8 words): crisp factual clarifier.
  - `split-compare` columns: max **3 bullets per side**, **2–5 words per bullet** (`tone`: `muted | crimson | gold | emerald`).
- **Social Metadata Hygiene:**
  - `social.youtubeTitle`: **`<= 95` characters**, concrete, scroll-stopping, zero jargon.
  - `social.description`: Clean, publish-ready copy with zero placeholders (no `[LINK_TO_ESSAY]`).
  - `social.hashtags`: Always lead with `#Unprintable` alongside clean topic tags (`#Bitcoin`, `#History`, `#NationalDebt`, `#Investing`, `#MoneyExplained`).

---

## 5. Bespoke v4 Diagram Narrative-to-Visual Sync

Each `diagram-flow` mode animates in lockstep with spoken narration:

1. **`scarcity-bottles` (CRITICAL ORDERING):**
   - `nodes[0]` animates **FIRST** (Left/Top = **Rare / 100 Bottles**, `$$$`).
   - `nodes[1]` animates **SECOND** (Right/Bottom = **Flood / 100 Billion Bottles**, `¢`).
   - Always set `nodes: ["100 Rare Bottles", "100 Billion Bottles"]` AND narrate 100 rare bottles **first**, then 100 billion **second**!
2. **`debt-snowball`:**
   - 3–5 short step labels **`<= 13` characters each** to avoid truncation (e.g., `["More Debt", "High Interest", "Bigger Bill", "Print Cash"]`).
3. **`asset-matrix`:**
   - Exactly 4 short column headers (`["24/7", "Split It", "Fixed Cap", "No Bank"]`).
4. **`centralized-vs-p2p`:**
   - Exactly 2 crisp contrast titles (e.g., `["Closed Control", "Open Network"]`, `["Closed Banks", "Open Public List"]`).

---

## 6. Plain-English Swap Table (Zero Banned Jargon)

`npm run validate -- --strict` enforces **0 banned jargon terms** across `narration`, all visible `visual` fields, and top-level/social copy:

| Never Use (Banned Jargon) | Use Instead (Natural Everyday English) |
| --- | --- |
| `GDP` | `the economy` |
| `fiat` | `state money`, `government money`, `cash` |
| `debasement` / `debased` | `watering down`, `shaving silver`, `shrinking cash` |
| `dilution` / `diluted` / `dilute` | `watering down`, `expanding supply`, `shrinking cash` |
| `purchasing power` | `buying power`, `what your dollars buy` |
| `equities` | `stocks` |
| `bearer asset` | `hold it directly`, `own it yourself` |
| `permissionless` | `open to anyone`, `no bank gatekeeper` |
| `Lindy Effect` | `track record`, `staying power` |
| `sovereign` / `self-sovereignty` | `direct control`, `portable savings` |
| `fiscal` | `budget`, `federal spending` |
| `illiquid` | `slow sales`, `takes months to sell` |
| `satoshi` | `100 million pieces`, `Bitcoin's creator` |
| `by decree` | `by politicians`, `from the top` |
| `discretion` | `political choice`, `shifting rules` |
| `capital controls` | `border limits`, `cash stopped at borders` |
| `arbitrarily` | `without warning`, `overnight` |
| `authoritarian` | `outside full democracies`, `unchecked governments` |
| `central committees` | `politicians`, `central banks` |
| `intermediaries` | `banks`, `middlemen` |
| `issuer risk` | `CEO & company scandals`, `corporate risk` |
| `drawdowns` | `50 percent crashes`, `wild swings` |
| `store of value` | `protect your time`, `scarce savings` |
| `unbacked` | `no gold brake`, `no physical ceiling` |
| `fungible` | `same value everywhere`, `interchangeable` |
| `asymmetric` | `still early`, `young next to gold` |

---

## 7. Smooth-Flow Pacing & Quality Guardrails (v5)

| Metric | v5 Target | Linter Hard Guardrail (`validate --strict`) |
| --- | --- | --- |
| **Scenes per Short** | **8 – 9 scenes** | `>= 7` scenes (schema max 18) |
| **Duration per Scene** | **4.5s – 6.2s** | `durationSec <= 7.2s` & est. speech `<= 7.4s` |
| **Total Runtime** | **42s – 50s** (sweet spot: 45–48s) | `34s – 56s` at 170 WPM + 0.22s pad |
| **Total Spoken Words** | **115 – 135 words** (sweet spot: 124–131) | Smooth single-breath documentary pace |
| **Max Sentence Length** | **<= 16 words** | Hard ceiling: `<= 18 words` per sentence |
| **Bitcoin Payoff Beat** | **1 `punch-beat` with `icon: "bitcoin"`** | Glowing Bitcoin coin on `deep` Electric Cobalt (`accent: "orange"`) |

---

## 8. Sound Design Specification (`sfx`)

Run `npm run generate-sfx` to synthesize the subtle editorial transition pack into `public/sfx/`:

- **`pop`**: Opening hook, Bitcoin spotlight (`deep` + `orange`), `21M` stat reveal.
- **`tick`**: Data reveals, timelines, factual beats, clear-eyed takeaways.
- **`whoosh`**: `title-card` pivots, `split-compare` reveals, `diagram-flow` transitions.
- **`chime`**: `quote-moment` historical anchors and `call-to-action` closes.
- **`none` / `auto`**: Optional overrides.

---

## 9. Pre-Publish Quality Gate

```bash
npm run validate -- --strict
```

Every `UNPRINTABLE` Short must pass with **0 errors and 0 warnings** before voice synthesis and rendering.
