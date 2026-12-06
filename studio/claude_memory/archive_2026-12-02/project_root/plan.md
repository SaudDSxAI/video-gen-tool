# Build Plan — Video Gen Playground

Internal build plan for Claude. Written 2026-09-16. Status: **waiting for the user's go-ahead before building.**

## 1. Goal

A private web platform around the user's business-video work. It brings OpenAI image generation and OpenAI text-to-speech into one place, organized per client, with a minimal, sophisticated, attractive UI.

## 2. Approved features

The user approved sections 1–6 of the proposed list, plus the multi-part voiceover feature (section 2B). Section 7 from the original list (hooking into the existing video setup) was **not** approved yet — keep it as a future idea only.

### 1. Image generation (OpenAI image model)
- Prompt box that feels like ChatGPT's input.
- Size buttons (square, portrait, landscape + any sizes the model supports).
- Quality setting.
- Number of images per run.
- Background (transparent / opaque) and file type (png / jpg / webp).
- Gallery/history: view, download, delete.
- "Regenerate with same prompt" button.
- Download one or many (zip).

### 2A. Text-to-speech (OpenAI TTS)
- Every available OpenAI voice listed and selectable, with a play-sample button.
- Text box for the script.
- Voice tuning panel: tone, emotion, pace, accent, delivery style, plus a free-text "how should it speak" box. These become the TTS model's `instructions`.
- Preview before saving; download as mp3/wav.
- Saved tuning presets per voice (e.g. "Calm Narrator", "Energetic Ad Read").
- Audio history/library.

### 2B. Multi-part voiceover (added by user)
- A voiceover is made of **parts**; the user can add as many parts as they want.
- Each part has its own text, its own voice, and its own tuning.
- Generate, play, and regenerate each part on its own.
- Reorder parts (drag), duplicate, delete.
- "Merge & download" joins all parts, in order, into one single audio file.
- Optional small gap between parts (default short, adjustable).
- Show each part's length and the total length.

### 3. Account & access
- Simple login (the user; optionally team members later).
- One OpenAI API key for the whole app, set as an environment variable on the server (`OPENAI_API_KEY`) — not pasted or stored per user. Simpler than per-user keys since it's just the user running their own business, not a multi-tenant product.

### 4. Organization
- Client/project folders holding that client's images, voiceovers, and notes.
- Prompt/script library for reusable prompts and scripts.
- Brand kit per client: logo, colors, notes.

### 5. Usage & cost tracking
- Counts of images and audio generated.
- Estimated OpenAI cost per generation and totals (per client and overall).

### 6. General platform
- Home dashboard with recent activity.
- Export/download center for grabbing many assets at once.
- Dark/light mode.

## 3. Design direction (user requirement)

Minimal, sophisticated, attractive.
- Lots of whitespace, one calm neutral palette with a single accent color.
- One refined typeface (e.g. Inter or Geist), clear size hierarchy, no clutter.
- Left sidebar navigation: Home, Images, Voice, Clients, Library, Usage, Settings.
- Soft borders and subtle shadows, smooth small animations, no loud gradients.
- Dark mode designed with the same care as light mode.
- Mobile-friendly layout.

## 4. Technical approach

Verify model names, sizes, voices and prices against OpenAI docs at build time — these change.

**Hosting: Railway** (user decision, 2026-09-16). **Frontend: Next.js. Backend: FastAPI** (user decision). Everything else chosen by Claude to suit Railway.

### Repo layout (monorepo, one Railway project, separate services)
```
/frontend   Next.js app        → Railway service "web"
/backend    FastAPI app        → Railway service "api" (Dockerfile, includes ffmpeg)
/plan.md  /context.md  /instruction.md
```

### Frontend (`/frontend`)
- Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui components (Radix-based) for the minimal, refined look.
- TanStack Query for data fetching/caching; dnd-kit for dragging voice parts; Framer Motion for subtle animations; next-themes for dark/light.
- Talks only to the FastAPI backend (`NEXT_PUBLIC_API_URL`). No OpenAI calls from the browser.
- Standalone Next.js output for Railway.

### Backend (`/backend`)
- Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2 (async) + Alembic migrations, Uvicorn.
- Official `openai` Python SDK.
- Auth: email + password (argon2 hashing), JWT in an httpOnly secure cookie; CORS locked to the web service domain.
- API key: read directly from the `OPENAI_API_KEY` environment variable on the backend. No database storage, no encryption -- just set it once in Railway's Variables tab.
- Audio merging: ffmpeg installed in the backend Docker image; parts generated as wav, merged with ffmpeg, exported as mp3 or wav (with optional gap between parts).
- Zip downloads: Python `zipfile`, streamed.
- Cost estimates: price table in config, applied to each generation.

### Railway-specific choices
- **Database:** Railway PostgreSQL add-on (not SQLite — Railway containers are rebuilt on each deploy).
- **File storage:** Railway's filesystem is wiped on redeploy, so files go to S3-compatible storage (Railway Storage Bucket if available, otherwise Cloudflare R2/AWS S3) via `boto3`. Downloads served with short-lived signed links. For local dev, fall back to a local folder.
- **Config via env vars:** `DATABASE_URL`, `OPENAI_API_KEY`, `JWT_SECRET`, `S3_*`, `FRONTEND_URL`, `NEXT_PUBLIC_API_URL`.
- Health check endpoint `/health`; migrations run on deploy start.
- Long tasks: single image/TTS calls run inside the request with generous timeouts; merging is fast enough to run in-request at first. If needed later, add a background worker.

### Models (verify at build time)
- **Image model:** `gpt-image-2.5-sunburst` (OpenAI's most capable image model as of Sep 2026; `gpt-image-2.5-flare` is the faster/cheaper option) via the Images API; support its size/quality/background/format options.
- **TTS model:** `gpt-4o-mini-tts` (supports `instructions` for tuning). Voices to confirm: alloy, ash, ballad, coral, echo, fable, nova, onyx, sage, shimmer, verse, marin, cedar.

### Data model (first draft)
(Stored in PostgreSQL; files referenced by storage keys, not local paths.)
- `User` — login.
- `Client` — name, brand colors, logo, notes.
- `ImageGeneration` — prompt, options, file paths, client, cost, date.
- `Voiceover` — title, client, gap setting, merged file path.
- `VoicePart` — voiceover, order, text, voice, tuning fields, instructions text, audio path, duration, cost.
- `VoicePreset` — name, voice, tuning fields.
- `LibraryItem` — type (prompt/script), title, content, client.

## 5. Build phases

1. **Foundation** — monorepo setup (Next.js + FastAPI), database + migrations, file storage, Railway config (Dockerfile, env vars, health check), design system (colors, type, components), layout with sidebar, dark/light mode, login, settings + API key storage.
2. **Image studio** — prompt box, options, generation, gallery, regenerate, downloads.
3. **Voice studio** — voice list with samples, tuning panel, single generation, presets.
4. **Multi-part voiceover** — parts editor, per-part voice/tuning, reorder, generate per part, merge & download.
5. **Clients & library** — client folders, brand kit, prompt/script library, assign assets to clients.
6. **Usage & dashboard** — cost tracking, home dashboard, export center.
7. **Polish & check** — test every flow end-to-end, error messages in plain language, mobile check, final design pass, update `context.md`.
8. **Deploy to Railway** — step-by-step guide in plain language for the user: create project, add Postgres + storage, set env vars, connect the two services, first deploy.

After each phase: update `context.md`, tell the user in plain language what's done, and let them check it.

## 6. Open questions for later (ask in plain language when needed)
- ~~Where the site will run~~ → answered: Railway.
- Does the user already have a Railway account/project, and a custom domain?
- Will team members need their own logins?
- Preferred accent color or brand name for the platform?
