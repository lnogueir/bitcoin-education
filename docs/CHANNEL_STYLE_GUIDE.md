# PLAIN MONEY — Channel Style Guide

> **Modern Press Pop (v3 Smooth Flow)** — Smart, warm, plain-English explainers on money, history, national debt, and Bitcoin for everyday people scrolling on their phones.

Think **Vox × Johnny Harris × Morning Brew**: crisp editorial design, vivid everyday analogies, calm and confident spoken pacing, unmistakable Bitcoin storytelling, zero crypto-bro hype, zero price predictions, and zero lecturing.

---

## 1. Brand Identity & Editorial Voice

- **Channel Name:** `PLAIN MONEY`
- **Series Field:** Keep `"series": "PLAIN MONEY"` consistent across every Short so viewers build instant visual and brand recognition in the first frame.
- **Target Reading Level:** **6th-to-8th grade everyday English.** Write like a smart, warm friend explaining over coffee—never like a textbook and never in choppy bullet fragments.
- **Core Thesis:** Money works best when it follows **open rules, not political rulers**—and Bitcoin's fixed 21 million limit makes it a distinct, scarce tool worth understanding clearly alongside its honest tradeoffs.
- **Voice Principles:**
  1. **Smooth conversational breath.** Pair related thoughts in one natural 11–18 word beat (`3.5s–6.4s`) instead of frantic 7-word jump cuts.
  2. **Confident on Bitcoin, zero hype.** Never sound hesitant or apologetic (avoid weak phrases like *"or maybe Bitcoin"*). Explain clearly *why* Bitcoin was built for the problem, while staying calm and grounded.
  3. **Honest about tradeoffs.** Always acknowledge real downsides—wild price swings, an 18-year track record, changing tax laws, and zero rent or dividends.
  4. **Humane lens.** Remember that for over 4 billion people outside stable banking systems, open money is a peaceful exit—not a casino.
  5. **Breathable sentences.** Every spoken sentence stays **`<= 17 words`** (sweet spot: **7–14 words**).

---

## 2. Modern Press Pop: Calm, Cohesive Canvas Arc

Rapid random color flashing feels frantic. Every `PLAIN MONEY` Short follows a deliberate, cohesive editorial color arc across its 8–9 scenes:

### Canvas Moods (`canvas`)

| Canvas | Visual Feel | Role in the Editorial Arc | Recommended Accents |
| --- | --- | --- | --- |
| **`light`** | Warm Editorial Cream | Primary explanation canvas — comparisons, timelines, diagrams, calm takeaways | `cobalt`, `crimson`, `emerald`, `orange` |
| **`deep`** | Electric Cobalt / Deep Ink | Authority & depth — historical setups, quotes, diagrams, and every closing CTA | `gold`, `emerald`, `crimson`, `ivory` |
| **`alert`** | Press Crimson Impact | **Use ONLY ONCE per Short** for the single sharpest warning, hook, or shock stat | `ivory`, `gold` |
| **`pop`** | Vibrant Bitcoin Orange | **Signature Bitcoin Payoff beat** — paired with `icon: "bitcoin"` for unmistakable brand recall | `ivory`, `gold` |
| **`auto`** | Engine default fallback | Only when letting the renderer infer a default | Any valid accent |

### Valid Accents (`accent`)
`gold` · `crimson` · `emerald` · `ivory` · `orange` · `cobalt`

### The Canonical Smooth Arc
**Hook (`alert` or `deep`) → Main Story alternating calmly between `light` (Warm Cream) and `deep` (Electric Cobalt) → Bitcoin Payoff (`pop` Orange with `icon: "bitcoin"`) → Reflection (`light`) → End Card (`deep`).**

- **Never** repeat the exact same `canvas` on two consecutive scenes.
- **Never** use `alert` more than once in a Short.

```text
Standard 8-Scene Arc:
alert (Hook) → light (Setup) → deep (Tension) → light (Analogy)
→ deep (Contrast) → pop (Bitcoin Payoff + icon: "bitcoin") → light (Takeaway) → deep (CTA)
```

---

## 3. Bitcoin Payoff & Official Logo Guidelines (`icon: "bitcoin"`)

Our channel exists to help everyday people clearly understand why Bitcoin matters—without hype, jargon, or hesitation.

- **Mandatory Payoff Beat:** Every single Short MUST include at least one `punch-beat` scene with **`"icon": "bitcoin"`** right when Bitcoin enters as the clear, confident payoff.
- **Visual Pairing:** Showcase `"icon": "bitcoin"` on the **`pop` (Orange)** or **`deep` (Cobalt)** canvas with crisp `ivory` or `gold` accents so the animated Bitcoin logo pops cleanly above the punchline.
- **Copy Discipline:** Keep the Bitcoin payoff headline bold and specific (`"Only 21 Million. Ever."`, `"Rules, Not Rulers"`, `"The Printing Press of Money"`, `"A Peaceful Exit"`, `"12 Words in Your Head"`, `"Scarce Tool. Real Risks."`).

---

## 4. Typography Roles & On-Screen Copy Discipline

Viewers watch on 9:16 mobile screens with captions active. Keep on-screen text scannable in under one second:

- **`kicker` (1–3 words, ALL CAPS):** Fast editorial context tag (e.g., `US BUDGET REALITY`, `BUILT FOR SCARCITY`, `BEFORE 1450`).
- **`headline` (2–5 words):** Bold visual anchor that reinforces—never duplicates verbatim—the spoken narration.
- **`highlightWord` (`punch-beat`):** Single focal word or short phrase matching an exact substring of `headline`.
- **`subtext` / `subtitle` (3–7 words):** Crisp clarifier underneath the headline.
- **`split-compare` bullets:** Maximum **3 bullets per column**, **2–5 words per bullet**. Column `tone` must be one of `muted`, `crimson`, `gold`, `emerald`.
- **Captions:** Chunked into crisp 2–3 word bursts inside mobile safe zones—avoid unspaced em-dashes (`word—word`) inside narration so captions split naturally on spaces.
- **Metadata Hygiene:**
  - `social.youtubeTitle`: **`<= 95` characters**, scroll-stopping, zero jargon.
  - `social.description`: Clean, publish-ready copy with **zero placeholders** (never leave `[LINK_TO_ESSAY]`).
  - `social.hashtags`: Plain, searchable tags (`#PlainMoney`, `#MoneyExplained`, `#History`, `#Investing`, `#Bitcoin`)—never include banned jargon inside hashtags.

---

## 5. Hook & Curiosity-Loop Ending Formula

### Scene 1 Hook (`4.5s–6.1s`, `14–17 words`)
Drop viewers straight into a surprising stat, vivid everyday contrast, or honest pattern interrupt at `0.0s`, finishing the complete opening thought in one smooth spoken beat:

- **Surprising Everyday Stat:** *"America spends more on debt interest than on schools. And that bill keeps speeding up."*
- **Relatable Contrast:** *"Fifty years ago, one paycheck bought a house. Today, two full incomes barely cover rent and groceries."*
- **Historical Tension:** *"Raising taxes starts riots. Watering down money is quiet. Empires used that trick for 2,000 years."*
- **Honest Pattern Interrupt:** *"Before you buy Bitcoin, hear the four real risks. Anyone promising zero risk is selling something."*

### Final Scene Ending (`call-to-action`, `4.3s–5.0s`, `12–14 words`)
Close calmly on a curiosity loop teasing the next Short or reinforcing the weekly habit. **Never** use generic homework endings like `"read the full essay in the description."`

- Good: *"In Part 2, we compare beach houses, tech stocks, and Bitcoin. Follow Plain Money."*
- Good: *"Follow Plain Money for calm, honest lessons on money and Bitcoin every week."*

---

## 6. The 6th-Grade Plain-English Swap Table

`npm run validate -- --strict` enforces **zero banned jargon** across **both `narration` AND every visual/social text field** (headlines, kickers, quotes, badges, bullet points, titles, descriptions, and hashtags).

| Never Use (Banned Jargon) | Use Instead (Everyday Plain English) |
| --- | --- |
| `GDP` | `the economy` |
| `fiat` | `government money`, `cash` |
| `debasement` / `debased` | `watered down`, `shaved down`, `shrinking cash` |
| `dilution` / `diluted` / `dilute` | `watered down`, `printing extra cash` |
| `purchasing power` | `what your money buys`, `what a dollar buys` |
| `equities` | `stocks` |
| `bearer asset` | `own it yourself`, `hold it yourself` |
| `permissionless` | `no permission needed`, `open to everyone` |
| `Lindy Effect` | `track record`, `years of history` |
| `sovereign` / `self-sovereignty` | `own it yourself`, `portable savings`, `independent` |
| `fiscal` | `budget`, `spending` |
| `illiquid` | `hard to sell fast`, `slow sales` |
| `satoshi` | `tiny slice`, `tiny piece`, `Bitcoin's creator` |
| `by decree` | `by politicians`, `from the top` |
| `discretion` | `political choice`, `shifting rules` |
| `macro` | `big-picture economy`, `global economy` |
| `capital controls` | `border limits`, `borders block cash` |
| `arbitrarily` | `unfairly`, `without warning`, `overnight` |
| `authoritarian` | `unchecked governments`, `strict rulers` |
| `central committees` | `politicians`, `central bankers` |
| `intermediaries` | `banks`, `middlemen` |
| `issuer risk` | `company risk`, `CEO risk` |
| `drawdowns` | `wild price swings`, `50 percent drops` |
| `store of value` | `protect your savings`, `hold value` |
| `unbacked` | `not tied to gold`, `no metal brake` |
| `fungible` | `same value everywhere`, `interchangeable` |
| `asymmetric` | `still early`, `small today` |

---

## 7. Smooth-Flow Pacing & Visual Beat Choreography (v3)

All 8 Shorts are tuned for warm, conversational neural TTS (~170 WPM) and effortless visual comprehension:

| Metric | Target Range (v3) | Hard Guardrail |
| --- | --- | --- |
| **Scenes per Short** | **8 – 9 scenes** | Never < 8 (keeps energy) or > 10 (avoids frantic whiplash) |
| **Total Duration** | **40s – 50s** (sweet spot: 42–46s) | Clean vertical Short sweet spot |
| **Total Spoken Words** | **110 – 130 words** (sweet spot: 118–127) | Natural conversational delivery at ~170 WPM |
| **Duration per Scene** | **3.5s – 6.4s** (sweet spot: 4.4–6.1s) | **NEVER > 7.0s** |
| **Words per Scene** | **11 – 18 words** (sweet spot: 13–17) | Pairs complete thoughts in one natural breath |
| **Max Sentence Length** | **<= 16 words** | Hard ceiling: **17 words** per spoken sentence |
| **Bitcoin Payoff Beat** | **1+ `punch-beat` with `icon: "bitcoin"`** | Confident, clear payoff on `pop` or `deep` canvas |

### The 8 Scene Types

1. **`punch-beat`** *(Workhorse — 3 to 5 per Short)*
   Bold icon, kicker, punchline headline, `highlightWord`, and short subtext.
   - Valid `icon` values: **`bitcoin`**, `flame`, `money`, `snowball`, `lock`, `bottle`, `scale`, `bolt`, `shield`, `clock`, `globe`.
2. **`stat-reveal`**
   Hero stat or contrast (`-85%`, `21M`, `4B+`, `±50%`, `Interest > Schools`) with optional animated before/after bar.
3. **`title-card`**
   Clean chapter pivot or bold thesis reset (`Politicians Kept Money`, `The Printing Press`).
4. **`split-compare`**
   Two-column contrast with short badges and 2–3 crisp bullets per side.
5. **`timeline`**
   3–4 historical milestones showing how patterns repeat across centuries.
6. **`diagram-flow`**
   Bespoke animated visual metaphors with exact `nodes` constraints:
   - `centralized-vs-p2p`: exactly 2 crisp titles (`["Closed Control", "Open Network"]`)
   - `scarcity-bottles`: exactly 2 crisp labels (`["100 Billion Bottles", "100 Rare Bottles"]`)
   - `debt-snowball`: 3–5 short labels **`<= 13` chars each** (`["More Debt", "High Interest", "Bigger Bill", "Print Cash"]`)
   - `asset-matrix`: 4 short column headers (`["24/7", "Split It", "Fixed Cap", "No Bank"]`)
7. **`quote-moment`**
   Short, memorable historical anchor (14–18 words max on screen, zero banned jargon).
8. **`call-to-action`**
   Warm 4.3–5.0s closing card on the `deep` canvas with `headline`, `subline`, and `thesisTag` (`PLAIN MONEY · PART N`).

---

## 8. Sound Design Specification (`sfx`)

Subtle, editorial sound cues reinforce visual transitions without competing with the narrator. Run `npm run generate-sfx` to build local audio assets into `public/sfx/`.

| `sfx` Value | Sonic Character | Where to Use |
| --- | --- | --- |
| **`pop`** | Crisp, warm tactile pop | Scene 1 hook, `bitcoin` payoff beat, `21M` stat reveals |
| **`tick`** | Clean mechanical press tick | Stats, timelines, numbered traits, honest reflection beats |
| **`whoosh`** | Soft air-page sweep | `title-card` pivots, `split-compare` cards, `diagram-flow` reveals |
| **`chime`** | Warm subtle editorial bell | `quote-moment` anchors and final `call-to-action` closes |
| **`auto`** | Engine-selected default by scene type | Fallback for quick drafts |
| **`none`** | Silent transition | Intentional dramatic pause where voice leads alone |

---

## 9. Pre-Publish Quality Gate

Before voicing or rendering any Short, run:

```bash
npm run validate -- --strict
```

Every `PLAIN MONEY` Short must pass with **0 errors and 0 warnings**:
- Valid JSON & `ShortScriptSchema` compliance
- Zero banned jargon across narration, visuals, and social metadata
- 8–9 smooth visual scenes, every scene `3.5s–6.4s` (never `> 7.0s`)
- Every spoken sentence `<= 17 words`
- Total runtime cleanly inside **40–50s** (**110–130 words**)
- Cohesive canvas arc (max one `alert`, zero consecutive duplicate canvases, `pop` or `deep` Bitcoin payoff with `icon: "bitcoin"`, `deep` end card)
- Clean, publish-ready `social` titles (`<= 95` chars) and descriptions
