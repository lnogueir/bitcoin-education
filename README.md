# PLAIN MONEY — *Bitcoin & Money Explained in Plain English*

A faceless, code-driven educational publishing studio and short-form video engine built for the **`PLAIN MONEY`** channel (**Modern Press Pop** aesthetic)—exploring money, history, national debt, and Bitcoin through a calm, historically grounded thesis: **open rules, not political rulers**.

Zero crypto-bro hype. Zero price targets. Zero finance jargon. Every 9:16 vertical Short is crafted at a **6th-to-8th grade everyday English** reading level (think **Vox × Johnny Harris × Morning Brew**) to meet curious everyday people where they already live—groceries, paychecks, history, human rights, and honest tradeoffs.

> **Creative Bible:** See [`docs/CHANNEL_STYLE_GUIDE.md`](docs/CHANNEL_STYLE_GUIDE.md) for the complete `PLAIN MONEY` brand spec, Modern Press Pop color/canvas cadence, 1.5-second hook formula, plain-English jargon swap table, visual beat choreography, and sound design guidelines.

---

## Architecture & Content Library

Everything lives as clean, version-controlled Markdown and JSON—turning structured scripts directly into broadcast-grade vertical videos (1080×1920, Remotion + neural TTS voiceover + tactile SFX + synchronized visual beats).

```text
docs/
└── CHANNEL_STYLE_GUIDE.md                     # PLAIN MONEY creative bible & plain-English rules

content/
└── episodes/
    ├── 01-separation-of-state-and-money/
    │   ├── pillar.md                          # Flagship essay (~1,400 words)
    │   ├── distribution.md                    # X/Twitter thread + calm comment bridges
    │   └── shorts/
    │       ├── 01-second-enlightenment.json   # Church, books & money — history's last monopoly
    │       ├── 02-printing-press-of-money.json# How Bitcoin mirrors the 1450 printing press
    │       ├── 03-silent-tax.json             # Why working harder still feels like falling behind
    │       ├── 04-rome-to-1971.json           # From shaved Roman silver coins to 1971
    │       └── 05-peaceful-exit.json          # Why 4B+ people need a peaceful exit
    └── 02-the-debt-snowball-and-bitcoin/
        ├── pillar.md                          # Plain-English investor thesis + pros & cons
        ├── distribution.md                    # X/Twitter thread + investing forum bridges
        └── shorts/
            ├── 01-debt-snowball.json          # Interest > schools & 100 vs 100B water bottles
            ├── 02-seven-properties.json       # Beach house vs tech stock vs Bitcoin (7 traits)
            └── 03-honest-cons.json            # 4 real risks (swings, 18-yr age, laws, zero payout)
```

---

## Quickstart

### 1. Install dependencies
```bash
npm install
```

### 2. Generate tactile transition SFX (once per machine)
Synthesizes the subtle `PLAIN MONEY` editorial sound-design pack (`pop`, `whoosh`, `tick`, `chime`) into `public/sfx/`:
```bash
npm run generate-sfx
```

### 3. Validate, typecheck, and test
`npm run validate` enforces schema integrity **plus** automated `PLAIN MONEY` retention and readability checks—zero banned jargon across narration and visuals, 10–14 rapid visual scenes, 2.2–4.5s scene pacing, `<= 14` words per spoken sentence, total 35–46s runtime, dynamic canvas alternation, and clean social metadata:
```bash
npm run validate
npm run typecheck
npm test
```

### 4. Generate voiceover audio for a Short (or all Shorts)
```bash
# Single Short (uses auto provider priority)
npm run voice -- --short 01-second-enlightenment

# All Shorts, or customize provider/voice/rate
npm run voice -- --all
npm run voice -- --short 01-second-enlightenment --provider edge-tts --voice en-US-AndrewNeural
npm run voice -- --short 01-second-enlightenment --provider openai --voice onyx
npm run voice -- --short 01-second-enlightenment --provider macos-say --voice Daniel --rate 178
```

### 5. Render the final MP4 (9:16 vertical or 16:9 widescreen)
```bash
# Default 9:16 vertical Short
npm run render -- --short 01-second-enlightenment

# Generate voiceover + render + cover thumbnail in one pass
npm run render -- --short 01-second-enlightenment --with-voice --thumb

# Render widescreen 16:9 or batch-render all Shorts
npm run render -- --short 01-second-enlightenment --format 16:9
npm run render -- --all --with-voice
```

### 6. Sync registry & preview live in Remotion Studio
```bash
npm run sync
npm run studio
```

### 7. Scaffold a new Short script
```bash
npm run new-short -- --episode 02-the-debt-snowball-and-bitcoin --id 04-self-custody-basics --title "How 12 Backup Words Work" --bridge investor-thesis

# Or seed directly from a Reddit/YouTube comment text file
npm run new-short -- --episode 02-the-debt-snowball-and-bitcoin --id 04-reader-question --title "Why Not Just Buy Gold?" --from-text comment.txt
```

---

## Switching Voiceover (TTS) Providers

The voice pipeline supports **four providers** out of the box—including **free, studio-quality Microsoft neural voices via `edge-tts`** (zero cost, no API key required):

| Provider | Cost | Setup | Best For |
| --- | --- | --- | --- |
| **`edge-tts`** | Free ($0, no API key) | `pip install edge-tts` (optional `EDGE_TTS_VOICE`) | Free neural narration (`en-US-AndrewNeural`, `es-MX-JorgeNeural`, `pt-BR-AntonioNeural`) locally or on Linux CI |
| **`macos-say`** | Free / Offline | Built into macOS (no API key required) | Offline prototyping, timing checks, zero-setup drafts on macOS |
| **`openai`** | Pay-per-character | Set `OPENAI_API_KEY` in `.env` (or shell) | Crisp, calm editorial narration (`onyx`, `alloy`, `echo`, `sage`) |
| **`elevenlabs`** | Pay-per-character | Set `ELEVENLABS_API_KEY` (and optional `ELEVENLABS_VOICE_ID`) | Documentary-grade flagship voice consistency |

### Automatic Provider Priority (`--provider auto`)
When `--provider` is omitted (or set to `auto`), the CLI automatically picks the best available voice engine in this order:

1. **`elevenlabs`** — if `ELEVENLABS_API_KEY` is set
2. **`openai`** — if `OPENAI_API_KEY` is set
3. **`edge-tts`** — if `edge-tts` is installed on `PATH`
4. **`macos-say`** — fallback on macOS

Examples using explicit `--provider`, `--voice`, `--rate`, or environment variables:
```bash
# Free Microsoft Neural TTS (install once: pip install edge-tts)
EDGE_TTS_VOICE=en-US-AndrewNeural npm run voice -- --short 01-second-enlightenment --provider edge-tts

# OpenAI TTS
OPENAI_API_KEY=sk-... npm run voice -- --short 01-second-enlightenment --provider openai --voice onyx

# ElevenLabs
ELEVENLABS_API_KEY=... npm run voice -- --short 01-second-enlightenment --provider elevenlabs

# macOS say (offline) with custom voice & speaking rate
npm run voice -- --short 01-second-enlightenment --provider macos-say --voice Samantha --rate 178
```

> **Tip:** Commit your `.json` scripts, style guide, and essays to Git, while keeping `.env`, generated renders (`out/`), synthesized audio (`public/audio/`), generated SFX (`public/sfx/`), and `*.timing.json` files gitignored.

---

## Cloud Rendering for $0 via GitHub Actions

Don't want to burn laptop CPU—or want to render on the go from your phone? The included **`.github/workflows/render.yml`** workflow builds SFX, synthesizes neural voiceovers (via free `edge-tts` by default), and renders full MP4 Shorts + PNG cover thumbnails right in GitHub's cloud:

1. **Initialize Git & push to GitHub**
   ```bash
   git init && git add . && git commit -m "Initial Plain Money studio"
   git remote add origin https://github.com/<your-username>/bitcoin-education.git
   git push -u origin main
   ```
   - **Public repository:** Unlimited free GitHub Actions minutes ($0).
   - **Private repository:** 2,000 free Linux minutes/month included on GitHub Free ($0).
2. **Trigger a cloud render**
   Open your repository on GitHub → click the **Actions** tab → select **Render Shorts** in the left sidebar → click **Run workflow**.
3. **Choose your render options**
   - **`short`**: `all` to render every Short, or a specific Short ID such as `01-debt-snowball`.
   - **`format`**: `9:16` (YouTube Shorts / Reels / TikTok) or `16:9` (widescreen YouTube).
   - **`provider`**: `auto`, `edge-tts` (free neural voice), `openai`, or `elevenlabs`.
   - **`voice`** *(optional)*: Override the voice name (e.g., `en-US-AndrewNeural`, `es-MX-JorgeNeural`, `pt-BR-AntonioNeural`, or `onyx`).
   - **`include_thumbnails`**: Check to also export high-resolution `.png` cover thumbnails.
4. **Download your finished videos**
   Once the workflow completes, scroll to the **Artifacts** section at the bottom of the workflow run page to download the `.mp4` videos and `.png` thumbnails.

**Optional paid TTS in GitHub Actions:** If you prefer OpenAI or ElevenLabs in the cloud, add `OPENAI_API_KEY` or `ELEVENLABS_API_KEY` under **Settings → Secrets and variables → Actions → New repository secret**.

**Continuous Integration (`.github/workflows/ci.yml`):** Every push and pull request automatically runs script validation & jargon/retention linting (`npm run validate`), TypeScript typechecking (`npm run typecheck`), and the test suite (`npm test`) so broken JSON or pacing regressions never slip into `main`.

---

## The Weekly Comment-to-Shorts Content Flywheel

Great educational channels rarely invent topics in a vacuum—they listen to the real questions, objections, and analogies that spark thoughtful conversations online.

1. **Publish 1 Pillar Essay (Monthly or Bi-Weekly)**
   Write a calm, linkable deep-dive (`pillar.md`) anchored in history, everyday economics, or honest investor tradeoffs.
2. **Distribute via Bridges (`distribution.md`)**
   Share the core thread on X/Twitter and use the non-preachy comment templates when relevant discussions arise on Reddit, YouTube, or Hacker News.
3. **Harvest Top Questions & Pushback (Weekly)**
   Every thoughtful objection ("What about wild price swings?", "Why doesn't it pay rent or dividends?", "Isn't gold already scarce?") becomes the seed for next week's Short.
4. **Script -> Validate -> Voice -> Render (30 Minutes per Short)**
   - Run `npm run new-short -- --episode <slug> --id <short-id> --title "Your Title" [--bridge investor-thesis] [--from-text comment.txt]` to scaffold the JSON.
   - Follow [`docs/CHANNEL_STYLE_GUIDE.md`](docs/CHANNEL_STYLE_GUIDE.md): keep total narration between **95 and 125 words** across **10–14 fast visual beats** (**35–46 seconds**), **2.2–4.5s per scene**, **`<= 14` words per sentence**, alternating `canvas` moods, and **zero banned jargon**.
   - Run `npm run validate`, `npm run sync`, `npm run generate-sfx`, and `npm run render -- --short <id> --with-voice --thumb` (or push and trigger **Render Shorts** in GitHub Actions).
5. **Cross-Post & Close the Loop**
   Upload the vertical MP4 to YouTube Shorts, Instagram Reels, TikTok, and X Video using the clean, publish-ready `social` metadata in each JSON.

---

## Localizing Shorts Into Other Languages (Portuguese, Spanish, etc.)

Because every Short is pure structured JSON with separated narration and concise on-screen visual text, translating an entire episode into Spanish (`es`), Portuguese (`pt-br`), or any other language takes minutes without touching video code:

1. **Scaffold a localized Short using the CLI** (use lowercase locale codes such as `es` or `pt-br`):
   ```bash
   npm run localize -- --short 01-debt-snowball --locale es
   npm run localize -- --short 01-debt-snowball --locale pt-br
   ```
2. **Translate the generated JSON**:
   When `OPENAI_API_KEY` is set, `npm run localize` automatically translates narration, on-screen visual text, and social metadata while preserving the scene structure; without an API key, it scaffolds a clean template JSON ready for manual translation (keeping the schema and lowercase `"locale"` code intact).
3. **Keep mobile typography tight**:
   Languages like Portuguese and Spanish run ~10–15% longer than English. Keep headlines, badges, and bullet points crisp so every frame remains effortless to read on a phone screen, and keep total spoken narration around **95–125 words** (**35–46 seconds**) across **10–14 scenes**.
4. **Validate, sync, voice, and render**:
   - Run `npm run validate` and `npm run sync` to confirm schema integrity and register the localized composition.
   - Generate localized narration and render (`edge-tts` offers free neural voices such as `es-MX-JorgeNeural` and `pt-BR-AntonioNeural`; OpenAI and ElevenLabs handle Spanish and Portuguese natively; on macOS `say`, pass `--provider macos-say --voice Luciana` or `--voice Monica`):
     ```bash
     npm run render -- --short <localized-id> --with-voice --thumb
     ```

---

## Editorial Principles

1. **History over hype:** Frame Bitcoin alongside the printing press, church-and-state limits, and 2,000 years of empires watering down money.
2. **Plain English over jargon:** Replace textbook finance buzzwords with vivid everyday analogies (like 100 vs. 100 billion bottles of water, beach houses, and shrinking rulers).
3. **Honesty over tribalism:** Always acknowledge real tradeoffs—wild price swings, a short 18-year track record, changing government rules, and zero rent or dividends.
4. **Humane lens:** Remember that for billions of people outside stable banking systems, open money is a peaceful exit—not a speculative trade.
