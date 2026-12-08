# PLAIN MONEY — Channel Style Guide

> **Modern Press Pop** — Smart, warm, plain-English explainers on money, history, debt, and Bitcoin for everyday people scrolling on their phones.

Think **Vox × Johnny Harris × Morning Brew**: crisp editorial design, vivid everyday analogies, rapid visual rhythm, zero crypto-bro hype, zero price predictions, and zero lecturing.

---

## 1. Brand Identity & Editorial Voice

- **Channel Name:** `PLAIN MONEY`
- **Series Field:** Keep `"series": "PLAIN MONEY"` consistent across every Short so viewers build instant visual and brand recognition in the first frame.
- **Target Reading Level:** **6th-to-8th grade everyday English.** If a smart 13-year-old or a busy parent scrolling after work has to pause and decode a finance word, rewrite it.
- **Core Thesis:** Money works best when it follows **open rules, not political rulers**—and every way of protecting savings (cash, homes, stocks, gold, Bitcoin) has honest pros and real risks.
- **Voice Principles:**
  1. **Curious, never preachy.** Explain *why* things happen using stories people already feel (groceries, paychecks, beach houses, water bottles).
  2. **Honest about tradeoffs.** Always name real risks (wild price swings, short 18-year track record, changing tax laws, zero rent or dividends).
  3. **Humane lens.** Remember that for over 4 billion people outside stable banking systems, open money is a lifeline—not a casino.
  4. **Short spoken rhythm.** Write for the ear, not a textbook. Every sentence must be **`<= 14 words`** (sweet spot: **6–11 words**).

---

## 2. Modern Press Pop: Color & Canvas Cadence

Every scene sets a `canvas` mood and an `accent` highlight color. Changing the canvas mood across cuts gives each Short editorial energy—even when watched on mute.

### Canvas Moods (`canvas`)

| Canvas | Visual Feel | Best Used For | Recommended Accents |
| --- | --- | --- | --- |
| **`light`** | Crisp warm newsprint / cream editorial page | Clear explanations, comparisons, timelines, everyday takeaways | `cobalt`, `crimson`, `emerald`, `orange` |
| **`deep`** | Rich editorial ink navy / charcoal | Historical gravitas, quotes, diagrams, calm authority, closings | `gold`, `emerald`, `orange`, `crimson`, `ivory` |
| **`alert`** | Bold press-crimson impact card | Scroll-stopping hooks, budget shocks, risk warnings, tension beats | `ivory`, `gold`, `crimson` |
| **`pop`** | Energetic warm Bitcoin-orange / press pop | Breakthrough pivots, `21M` cap reveals, "aha!" moments | `ivory`, `orange`, `gold` |
| **`auto`** | Engine default fallback | Only when letting the renderer infer a default | Any valid accent |

### Valid Accents (`accent`)
`gold` · `crimson` · `emerald` · `ivory` · `orange` · `cobalt`

### Rule of Visual Snap
**Never repeat the same `canvas` on two consecutive scenes.** Alternate moods purposefully across the arc so every 2.5–4.0 second cut registers cleanly:

```text
Example Arc:
alert (Hook) → light (Context) → deep (History) → pop (Breakthrough)
→ light (Compare) → alert (Tension) → deep (Quote) → pop (21M Reveal)
→ light (Diagram) → deep (Takeaway) → light (Punch) → deep (CTA)
```

---

## 3. Typography Roles & On-Screen Copy Discipline

Viewers watch on 9:16 mobile screens with captions active. Keep on-screen text scannable in under one second:

- **`kicker` (1–3 words, ALL CAPS):** Fast editorial context tag (e.g., `US BUDGET REALITY`, `TRAIT #4`, `BEFORE 1450`).
- **`headline` (2–5 words):** Bold visual anchor that reinforces—never duplicates verbatim—the spoken sentence (e.g., `100 Bottles = Priceless`, `Can't Sell 1% Sunday`).
- **`highlightWord` (`punch-beat`):** Single focal word or short phrase matching an exact substring of `headline` for instant eye-magnet emphasis.
- **`subtext` / `subtitle` (3–6 words):** Quick clarifier underneath the headline.
- **`split-compare` bullets:** Maximum **3 bullets per column**, **2–5 words per bullet**. Column `tone` must be one of `muted`, `crimson`, `gold`, `emerald`.
- **Captions:** Automatically chunked into crisp 2–4 word bursts inside mobile safe zones—never write long run-on narration lines that crowd the screen.
- **Metadata Hygiene:**
  - `social.youtubeTitle`: **`<= 95` characters**, scroll-stopping, zero jargon.
  - `social.description`: Clean, publish-ready copy with **zero placeholders** (never leave `[LINK_TO_ESSAY]`).
  - `social.hashtags`: Plain, searchable tags (`#PlainMoney`, `#MoneyExplained`, `#History`, `#Investing`, `#Bitcoin`)—never include banned jargon inside hashtags.

---

## 4. The 1.5-Second Scroll-Stopping Hook & Curiosity-Loop Ending

### Scene 1 Hook Formula (`2.2–3.0s`, `6–9 words`)
Drop viewers straight into a vivid tension point at `0.0s`. Zero throat-clearing, zero `"In this video..."`, zero textbook definitions.

- **Surprising Everyday Stat:** *"America pays more on debt interest than on schools."*
- **Relatable Contrast:** *"One paycheck bought a house fifty years ago."*
- **Historical Tension:** *"Raising taxes starts riots. Watering down cash doesn't."*
- **Honest Pattern Interrupt:** *"Before you buy Bitcoin, hear the 4 real risks."*
- **Vivid Concrete Scenario:** *"A beach house is scarce until a hurricane hits."*

### Final Scene Ending (`call-to-action`, `2.5–3.5s`, `7–10 words`)
Close on a crisp curiosity loop that pulls viewers into the next Short or leaves a memorable plain-English takeaway. **Never** use generic homework endings like `"read the full essay in the description."`

- Good: *"Part 2 next: beach houses vs tech stocks vs Bitcoin."*
- Good: *"Next: how Roman emperors started this exact trick in silver."*
- Good: *"Follow Plain Money for calm, honest lessons every week."*

---

## 5. The 6th-Grade Plain-English Swap Table

`npm run validate` enforces **zero banned jargon** across **both `narration` AND every visual/social text field** (headlines, kickers, quotes, badges, bullet points, titles, descriptions, and hashtags).

| Never Use (Banned Jargon) | Use Instead (Everyday Plain English) |
| --- | --- |
| `GDP` | `the economy` |
| `fiat` | `government money`, `cash` |
| `debasement` / `debased` | `watered down`, `shaved down`, `shrinking cash` |
| `dilution` / `diluted` / `dilute` | `watered down`, `printing extra cash` |
| `purchasing power` | `what your money buys`, `what a dollar buys`, `strength` |
| `equities` | `stocks` |
| `bearer asset` | `own it yourself`, `hold it yourself` |
| `permissionless` | `no permission needed`, `open to everyone` |
| `Lindy Effect` | `track record`, `time test`, `years of history` |
| `sovereign` / `self-sovereignty` | `own it yourself`, `portable savings`, `independent` |
| `fiscal` | `budget`, `spending` |
| `illiquid` | `hard to sell fast`, `takes months to sell` |
| `satoshi` | `tiny piece`, `tiny slice`, `Bitcoin's creator` |
| `by decree` | `by politicians`, `by vote`, `from the top` |
| `discretion` | `political choice`, `shifting rules` |
| `macro` | `big-picture economy`, `global economy` |
| `capital controls` | `border limits`, `cash blocked at borders` |
| `arbitrarily` | `unfairly`, `without warning`, `overnight` |
| `authoritarian` | `strict governments`, `unchecked governments`, `rulers` |
| `central committees` | `politicians`, `central bankers`, `leaders` |
| `intermediaries` | `banks`, `middlemen` |
| `issuer risk` | `company risk`, `CEO risk` |
| `drawdowns` | `wild swings`, `big drops`, `50 percent drops` |
| `store of value` | `protect your savings`, `hold value` |
| `unbacked` | `not tied to gold`, `no metal brake`, `backed by nothing` |
| `fungible` | `same value everywhere`, `interchangeable` |
| `asymmetric` | `still early`, `small today` |

---

## 6. Visual Beat Choreography & Pacing Rules

All 8 Shorts are engineered for high mobile retention and natural neural TTS delivery:

| Metric | Target Range | Hard Guardrail |
| --- | --- | --- |
| **Scenes per Short** | **10 – 14 scenes** (sweet spot: 12) | Schema allows 3 – 18 |
| **Total Duration** | **35s – 46s** (sweet spot: 39–42s) | Never < 35s or > 48s |
| **Total Spoken Words** | **95 – 125 words** (sweet spot: 110–120) | Matches ~178 WPM lively editorial pace |
| **Duration per Scene** | **2.2s – 4.5s** (sweet spot: 2.8–3.8s) | Never > 4.8s; est. speech at 178 WPM + 0.1s pad `<= 5.0s` |
| **Words per Scene** | **6 – 13 words** (sweet spot: 8–11) | Hard ceiling: 14 words |
| **Max Sentence Length** | **<= 12 words** | Hard ceiling: **14 words** per sentence |
| **Hook Scene (Scene 1)** | **2.2s – 3.0s** (`6 – 9 words`) | Instant tension at `0.0s` |
| **Ending Scene (CTA)** | **2.5s – 3.5s** (`7 – 10 words`) | Curiosity loop, no link homework |

### The 8 Scene Types

1. **`punch-beat`** *(Workhorse — 5 to 7 per Short)*
   Fast 2.5–3.5s visual hit with a bold icon, kicker, punchline headline, `highlightWord`, and short subtext.
   - Valid `icon` values: `flame`, `money`, `snowball`, `lock`, `bottle`, `scale`, `bolt`, `shield`, `clock`, `globe`.
2. **`stat-reveal`**
   Hero number or comparison (`-85%`, `21M`, `4B+`, `±50%`, `Interest > Schools`) with optional animated before/after bar.
3. **`title-card`**
   Clean chapter pivot or bold thesis reset (`Total Royal Control`, `The Printing Press`, `Your Money Is Shrinking`).
4. **`split-compare`**
   Two-column contrast with short badges and 2–3 crisp bullets per side.
5. **`timeline`**
   2–4 historical milestones showing how patterns repeat across centuries.
6. **`diagram-flow`**
   Bespoke animated visual metaphors with exact `nodes` formats:
   - `centralized-vs-p2p`: 2 short titles (`["Closed Control", "Open Network"]`)
   - `scarcity-bottles`: 2 short labels (`["100 Billion Bottles", "100 Rare Bottles"]`)
   - `debt-snowball`: 3–5 short 1–2 word step labels (`<= 14` chars each, e.g., `["More Debt", "High Interest", "Bigger Bill", "Print Cash"]`)
   - `asset-matrix`: 4 short column headers (`["24/7", "Split It", "Fixed Cap", "No Bank"]`)
7. **`quote-moment`**
   Short, memorable historical anchor (14–18 words max on screen, zero banned jargon).
8. **`call-to-action`**
   Clean 2.5–3.5s closing card with `headline`, `subline`, and `thesisTag` (`PLAIN MONEY · PART N`).

---

## 7. Sound Design Specification (`sfx`)

Subtle, editorial sound cues reinforce visual cuts without ever fighting the narrator's voice. Run `npm run generate-sfx` to synthesize the local transition audio pack into `public/sfx/`.

| `sfx` Value | Sonic Character | Where to Use |
| --- | --- | --- |
| **`pop`** | Crisp, warm tactile pop | Scene 1 scroll-stop hook, `punch-beat` hits, `21M` stat reveals |
| **`tick`** | Clean mechanical press tick | Facts, timelines, numbered traits, secondary punch beats |
| **`whoosh`** | Soft air-page sweep | `title-card` pivots, `split-compare` cards, `diagram-flow` reveals |
| **`chime`** | Warm subtle editorial bell | `quote-moment` anchors and final `call-to-action` closes |
| **`auto`** | Engine-selected default by scene type | Convenient fallback for quick drafts |
| **`none`** | Silent transition | Intentional dramatic beat where voice carries alone |

### Mixing Rule
Voiceover always sits front and center. Sound effects act like crisp paper turns and light punctuation—never loud cartoon zings.

---

## 8. Pre-Publish Quality Gate

Before voicing or rendering any new Short, run:

```bash
npm run validate
```

Every `PLAIN MONEY` Short must pass with **0 errors and 0 warnings**:
- Valid JSON & `ShortScriptSchema` compliance
- Zero banned jargon across narration, visuals, and social metadata
- Every scene between `2.2s` and `4.5s` (no sluggish >4.8s static cards)
- Every spoken sentence `<= 14 words`
- Total pacing cleanly inside **35–46s** (**95–125 words**) across **10–14 scenes**
- Dynamic `canvas` alternation with zero consecutive repeats
- Clean, publish-ready `social` titles (`<= 95` chars) and descriptions
