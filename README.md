# UNPRINTABLE — *21M · Open Rules*

A faceless, code-driven educational publishing studio and short-form video engine built for the **`UNPRINTABLE`** channel (**Modern Press Pop** aesthetic)—crafting original, deeply researched 9:16 vertical mini-documentaries on money, national debt, monetary history, human rights, and Bitcoin.

Think **Johnny Harris × Vox × Kurzgesagt**: verified real-world data, vivid everyday stories, idiomatic spoken English flowing in one continuous breath (`en-US-ChristopherNeural` with real `WordBoundary` sync), bespoke animated diagrams, zero crypto-bro hype, and complete honesty on both pros and cons.

> **Creative Bible:** See [`docs/CHANNEL_STYLE_GUIDE.md`](docs/CHANNEL_STYLE_GUIDE.md) for the complete `UNPRINTABLE` brand guide, `21M · OPEN RULES` identity, calm cohesive canvas arc, bespoke v4 diagram sync specs, plain-English swap table, and sound design rules.

---

## Architecture & Content Library

Everything lives as clean, version-controlled Markdown and JSON—turning researched scripts directly into broadcast-grade vertical videos (1080×1920, Remotion + single-track continuous neural voiceover + `WordBoundary` captions + tactile SFX + bespoke diagrams).

```text
docs/
└── CHANNEL_STYLE_GUIDE.md                     # UNPRINTABLE creative bible & v4 storytelling spec

content/
└── episodes/
    ├── 01-separation-of-state-and-money/
    │   ├── pillar.md                          # Flagship essay (~1,400 words)
    │   ├── distribution.md                    # X/Twitter thread + calm comment bridges
    │   └── shorts/
    │       ├── 01-second-enlightenment.json   # Church, books & money — history's last royal monopoly
    │       ├── 02-printing-press-of-money.json# Gutenberg's press vs. 13+ years of 100% Bitcoin uptime
    │       ├── 03-silent-tax.json             # $25,200 homes in 1971 vs. $410k today & -88% dollar
    │       ├── 04-rome-to-1971.json           # Nixon interrupting Bonanza & Rome's 5% XXI silver coins
    │       └── 05-peaceful-exit.json          # 4.5B+ outside democracy & 1B+ facing runaway inflation
    └── 02-the-debt-snowball-and-bitcoin/
        ├── pillar.md                          # Researched investor thesis + honest pros & cons
        ├── distribution.md                    # X/Twitter thread + investing forum bridges
        └── shorts/
            ├── 01-debt-snowball.json          # $40T debt, $1.05T interest > defense & 100 water bottles
            ├── 02-seven-properties.json       # Beachfront home vs. tech stocks vs. Bitcoin's 7 traits
            └── 03-honest-cons.json            # 4 real cons (-50% swings, 17-yr age, policy, zero cash flow)
```

---

## Quickstart

### 1. Install dependencies
```bash
npm install
```

### 2. Generate tactile transition SFX (once per machine)
Synthesizes the subtle `UNPRINTABLE` editorial sound-design pack (`pop`, `whoosh`, `tick`, `chime`) into `public/sfx/`:
```bash
npm run generate-sfx
```

### 3. Validate, typecheck, and test
`npm run validate -- --strict` enforces schema integrity **plus** automated `UNPRINTABLE` storytelling and readability checks—zero banned jargon across narration and visuals, 8–9 flowing scenes, 4.0–6.5s scene pacing, `<= 18` words per spoken sentence, 42–50s runtime sweet spot, and clean publish-ready social metadata:
```bash
npm run validate -- --strict
npm run typecheck
npm test
```

### 4. Generate single-track continuous voiceover audio (`WordBoundary` synced)
By default, `edge-tts` synthesizes one continuous audio track using **`en-US-ChristopherNeural`** with real word-level timestamps so scene transitions and pop captions track natural speech seamlessly with zero splices:
```bash
# Single Short (uses auto provider priority)
npm run voice -- --short 01-debt-snowball

# All Shorts, or customize provider/voice/rate
npm run voice -- --all
npm run voice -- --short 01-debt-snowball --provider edge-tts --voice en-US-ChristopherNeural
npm run voice -- --short 01-debt-snowball --provider openai --voice onyx
npm run voice -- --short 01-debt-snowball --provider macos-say --voice Daniel --rate 170
```

### 5. Render the final MP4 (9:16 vertical or 16:9 widescreen)
```bash
# Default 9:16 vertical Short
npm run render -- --short 01-debt-snowball

# Generate voiceover + render + cover thumbnail in one pass
npm run render -- --short 01-debt-snowball --with-voice --thumb

# Render widescreen 16:9 or batch-render all Shorts
npm run render -- --short 01-debt-snowball --format 16:9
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

The voice pipeline supports **four providers** out of the box—including **free, studio-quality Microsoft neural voices via `edge-tts`** (zero cost, no API key required, native `WordBoundary` sync):

| Provider | Cost | Setup | Best For |
| --- | --- | --- | --- |
| **`edge-tts`** | Free ($0, no API key) | `pip install edge-tts` (optional `EDGE_TTS_VOICE`) | Continuous neural narration with real `WordBoundary` sync (`en-US-ChristopherNeural`, `es-MX-JorgeNeural`, `pt-BR-AntonioNeural`) |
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
EDGE_TTS_VOICE=en-US-ChristopherNeural npm run voice -- --short 01-debt-snowball --provider edge-tts

# OpenAI TTS
OPENAI_API_KEY=sk-... npm run voice -- --short 01-debt-snowball --provider openai --voice onyx

# ElevenLabs
ELEVENLABS_API_KEY=... npm run voice -- --short 01-debt-snowball --provider elevenlabs

# macOS say (offline) with custom voice & speaking rate
npm run voice -- --short 01-debt-snowball --provider macos-say --voice Samantha --rate 170
```

> **Tip:** Commit your `.json` scripts, style guide, and essays to Git, while keeping `.env`, generated renders (`out/`), synthesized audio (`public/audio/`), generated SFX (`public/sfx/`), and `*.timing.json` files gitignored.

---

## Cloud Rendering for $0 via GitHub Actions

Don't want to burn laptop CPU—or want to render on the go from your phone? The included **`.github/workflows/render.yml`** workflow builds SFX, synthesizes continuous neural voiceovers (via free `edge-tts` by default), and renders full MP4 Shorts + PNG cover thumbnails right in GitHub's cloud:

1. **Initialize Git & push to GitHub**
   ```bash
   git init && git add . && git commit -m "Initial Unprintable studio"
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
   - **`voice`** *(optional)*: Override the voice name (e.g., `en-US-ChristopherNeural`, `es-MX-JorgeNeural`, `pt-BR-AntonioNeural`, or `onyx`).
   - **`include_thumbnails`**: Check to also export high-resolution `.png` cover thumbnails.
4. **Download your finished videos**
   Once the workflow completes, scroll to the **Artifacts** section at the bottom of the workflow run page to download the `.mp4` videos and `.png` thumbnails.

**Optional paid TTS in GitHub Actions:** If you prefer OpenAI or ElevenLabs in the cloud, add `OPENAI_API_KEY` or `ELEVENLABS_API_KEY` under **Settings → Secrets and variables → Actions → New repository secret**.

**Continuous Integration (`.github/workflows/ci.yml`):** Every push and pull request automatically runs strict script validation & jargon/pacing linting (`npm run validate -- --strict`), TypeScript typechecking (`npm run typecheck`), and the test suite (`npm test`) so broken JSON or pacing regressions never slip into `main`.

---

## The Weekly Comment-to-Shorts Content Flywheel

Great educational channels rarely invent topics in a vacuum—they listen to the real questions, objections, and analogies that spark thoughtful conversations online.

1. **Publish 1 Pillar Essay (Monthly or Bi-Weekly)**
   Write a calm, linkable deep-dive (`pillar.md`) anchored in verified history, real-world economics, or honest investor pros and cons.
2. **Distribute via Bridges (`distribution.md`)**
   Share the core thread on X/Twitter and use the non-preachy comment templates when relevant discussions arise on Reddit, YouTube, or Hacker News.
3. **Harvest Top Questions & Pushback (Weekly)**
   Every thoughtful objection ("What about 50% crashes?", "Why doesn't it pay rent or dividends?", "Isn't gold already scarce?") becomes the seed for next week's Short.
4. **Script -> Validate -> Voice -> Render (30 Minutes per Short)**
   - Run `npm run new-short -- --episode <slug> --id <short-id> --title "Your Title" [--bridge investor-thesis] [--from-text comment.txt]` to scaffold the JSON.
   - Follow [`docs/CHANNEL_STYLE_GUIDE.md`](docs/CHANNEL_STYLE_GUIDE.md): **115–135 words** across **8–9 flowing scenes** (**42–50 seconds**), **4.0–6.5s per beat**, **`<= 18` words per sentence**, calm `light`/`deep` canvas arc with a signature `pop` Orange `icon: "bitcoin"` spotlight, verified facts, and **zero banned jargon**.
   - Run `npm run validate -- --strict`, `npm run sync`, `npm run generate-sfx`, and `npm run render -- --short <id> --with-voice --thumb` (or push and trigger **Render Shorts** in GitHub Actions).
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
   Languages like Portuguese and Spanish run ~10–15% longer than English. Keep headlines, badges, and bullet points crisp so every frame remains effortless to read on a phone screen, and keep total spoken narration around **115–135 words** (**42–50 seconds**) across **8–9 scenes**.
4. **Validate, sync, voice, and render**:
   - Run `npm run validate -- --strict` and `npm run sync` to confirm schema integrity and register the localized composition.
   - Generate localized narration and render (`edge-tts` offers free neural voices such as `es-MX-JorgeNeural` and `pt-BR-AntonioNeural`; OpenAI and ElevenLabs handle Spanish and Portuguese natively; on macOS `say`, pass `--provider macos-say --voice Luciana` or `--voice Monica`):
     ```bash
     npm run render -- --short <localized-id> --with-voice --thumb
     ```

---

## Editorial Principles

1. **Verified history over hype:** Anchor Bitcoin in real, documented turning points—Gutenberg's press, John Locke (1689), Rome's 5% `XXI` silver coins, Nixon cutting gold on live TV in 1971, and the $40T U.S. debt milestone.
2. **Idiomatic plain English over jargon:** Tell vivid, human stories using natural everyday phrases (*pros and cons*, *buying power*, *100 rare bottles vs. 100 billion*) that anyone can follow on a phone.
3. **Honesty over tribalism:** Always weigh both sides clearly—from 13+ years of 100% uptime and 20M of 21M mined to brutal 50% crashes, a 17-year track record, policy risk, and zero cash flow.
4. **Humane lens:** Remember that for over 4.5 billion people living outside full democracies, unprintable money is a peaceful exit—not a speculative trade.
