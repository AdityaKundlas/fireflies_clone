# Fireflies.ai Clone — Post-Meeting Notes & Transcription Workspace

A fullstack clone of the **Fireflies.ai** post-meeting workspace built for the **Arcfront Software Development Engineer Fullstack Assignment**. The application recreates Fireflies' post-meeting notebook experience—combining a searchable meetings library, two-panel Meeting Notepad, millisecond-accurate bidirectional transcript playback synchronization, timestamp-linked action items and chapters, SQLite FTS5 global search, and a Gemini-powered AskFred assistant with database-resolved citations and deterministic fallback.

> **Live Application:** [https://fireflies-clone-six-phi.vercel.app](https://fireflies-clone-six-phi.vercel.app)  
> **Backend API & Swagger Docs:** [https://firefliesclone-production-f0fbfc6f.up.railway.app/docs](https://firefliesclone-production-f0fbfc6f.up.railway.app/docs) (`GET /health` -> `ok`)

---

## Application Preview

| Home Workspace & AskFred Assistant | Meetings Library (`1440x900`) |
| :---: | :---: |
| ![Home Workspace](docs/screenshots/home-workspace.png) | ![Meetings Library](docs/screenshots/meetings-library.png) |

| Two-Panel Meeting Notepad & Synced Audio Player | Meeting-Specific AskFred with Timestamp Citations |
| :---: | :---: |
| ![Meeting Notepad](docs/screenshots/meeting-notepad.png) | ![AskFred Citations](docs/screenshots/askfred-citations.png) |

<details>
<summary>Mobile Layout Preview (390x844)</summary>

![Mobile Meetings Library](docs/screenshots/mobile-library.png)

</details>

---

## Features

### Mandatory Assignment Features
- **Meetings Library:** Date-grouped meeting rows with host initials, timestamps, durations, participant counts, open/completed task counts, quick-details preview pane, and context menus.
- **Server-Side Search, Filtering & Sorting:** Debounced title search, participant name filter, timezone-safe local calendar date-range presets, source filter (`seeded`, `imported`, `manual`), recency/duration/title sorting, and URL-synced pagination.
- **Meeting & Transcript CRUD:** Create manual meetings, edit titles/timestamps/participants, paste or upload `.txt` / `.json` / exported Fireflies transcripts with preview and atomic rollback, edit individual transcript segments inline, and delete meetings with confirmation.
- **Interactive Meeting Notepad:** Document-style overview, key points, decisions, timestamped chapters, assignee-grouped action items (create, edit, complete/reopen, delete with optimistic UI updates), and an independently scrolling speaker transcript.
- **Bidirectional Playback Synchronization:** Authoritative `PlaybackProvider` clock supporting real static audio (`sprint-planning-sample.wav`) and a clearly badged simulated playback mode when no media file is attached. Includes play/pause, timeline scrubbing, `-15s` / `+15s` skip, `0.75x`–`2x` speed control, `Space` keyboard shortcut (guarded when typing or focused on buttons), segment click-to-seek, URL `?t=<ms>` deep links, and auto-scroll with manual-scroll pause (`Follow Playback`).
- **Transcript Search:** Case-insensitive in-meeting search with safe React `<mark>` highlighting, match count (`current / total`), and next/previous navigation.
- **Persistent SQLite Storage & Seed Data:** Relational SQLite schema managed with Alembic migrations and 8 idempotently seeded realistic technology-company meetings.
- **Workspace Shell & Placeholders:** Fireflies-inspired navigation rail, Channels sidebar (`My Meetings`, `All Meetings`, `Voice Agent Meetings`, `Uploads`), Profile popover, Settings, Integrations, and Capture menu with out-of-scope live-bot/calendar/CRM items clearly badged as coming soon.

### Implemented Official Bonus Features & Enhancements
- **Global FTS5 Transcript Search (`Ctrl+K` & `/search`):** Cross-meeting search backed by SQLite FTS5 (`BM25` ranking + `unicode61` tokenizer) with parameterized `LIKE` fallback and direct timestamp deep-linking.
- **AskFred AI Q&A (Gemini + Deterministic Fallback):**
  - **Meeting-specific AskFred** (`POST /api/v1/meetings/{id}/ask`): Grounded in the selected meeting's summary, chapters, action items, and transcript turns, returning clickable timestamp citations validated against SQLite rows.
  - **Home & Library Assistant** (`POST /api/v1/ask`): Queries summaries, action items, and FTS5-matched transcript segments across recent workspace meetings with cross-meeting clickable citations.
  - **Zero-Key Fallback:** Automatically degrades to clearly labeled deterministic search/summary responses (`Meeting Data Fallback` / `Transcript Search Fallback`) when no API key is set or when the provider fails/times out or returns invalid citations.
- **Timestamp Bookmarks:** Create, jump to, and delete segment-linked bookmarks (enforcing one bookmark per `(meeting_id, segment_id)`).
- **Markdown & Plain-Text Exports:** Download formatted `.md` and `.txt` meeting reports (`GET /api/v1/meetings/{id}/export`) that round-trip cleanly back through the transcript importer.

> **Intentionally Not Implemented (Out of Scope):** Real-time speech-to-text, live meeting bots, calendar/CRM/Slack OAuth connectors, multi-user authentication, PDF export, inline transcript comments/highlights/soundbites, and dark mode.

---

## Technology Stack

| Layer | Technologies Used |
| :--- | :--- |
| **Frontend** | Next.js 15 (`App Router`), React 19, TypeScript (strict), Tailwind CSS, TanStack Query v5, Radix UI (`dialog`, `dropdown-menu`, `tabs`, `tooltip`), Lucide React, `@fontsource/inter` |
| **Backend** | Python 3, FastAPI, Uvicorn, SQLAlchemy 2.0, Pydantic v2, `pydantic-settings`, Alembic, `httpx`, `python-multipart` |
| **Database** | SQLite with enforced `PRAGMA foreign_keys=ON`, `WAL` mode, `busy_timeout=5000`, and SQLite FTS5 (`transcript_segments_fts`) |
| **AI Integration** | Google Gemini via OpenAI-compatible Chat Completions HTTP API (`gemini-3.5-flash-lite` default) |
| **Testing** | `pytest`, Vitest, Playwright, TypeScript (`tsc --noEmit`), ESLint (`next lint`) |
| **Deployment** | Vercel Hobby (Frontend), Railway Free with persistent `/data` Volume (Backend + SQLite) |

---

## System Architecture

The backend is structured as a **modular monolith** (`routers -> Pydantic schemas -> services -> SQLAlchemy ORM -> SQLite`) without external caches, queues, or vector databases. On the frontend, playback state lives in `PlaybackProvider`, server queries and optimistic updates are managed by TanStack Query, and AskFred session threads are isolated by target (`"home"`, `"library"`, or numeric `meetingId`).

```mermaid
flowchart LR
    User["User Browser"] --> NextUI["Next.js App Router UI<br/>(Home, Meetings, Notepad, Search)"]
    NextUI --> Playback["PlaybackProvider<br/>(Audio Element / Simulated Clock)"]
    NextUI --> Query["TanStack Query + Session AskFred Map"]
    Query -->|"HTTPS REST / JSON (/api/v1)"| FastAPI["FastAPI Routers & Middleware<br/>(CORS, Request Size Caps, Error Handlers)"]

    FastAPI --> Valid["Pydantic v2 Validation<br/>& In-Memory Rate Limiter"]
    Valid --> Services["Service Layer<br/>(Meetings, Import, Transcript, Summary,<br/>Chapters, Tasks, Bookmarks, Export)"]
    Valid --> SearchSvc["Search Service"]
    Valid --> AskSvc["AskFred Service<br/>(Meeting Q&A + Home Workspace Q&A)"]

    Services --> ORM["SQLAlchemy 2.0 ORM"]
    SearchSvc --> ORM
    AskSvc --> ORM

    ORM --> SQLite["SQLite Database<br/>(WAL, FK=ON, Busy Timeout)"]
    SQLite --- FTS5["SQLite FTS5 Index<br/>(transcript_segments_fts + Triggers)"]

    AskSvc -->|"Configured LLM_API_KEY"| LLM["llm_client.py (httpx)"]
    LLM -->|"Chat Completions JSON"| Gemini["Google Gemini API<br/>(OpenAI-Compatible Endpoint)"]
    AskSvc -->|"Missing Key / Error / Invalid Citations"| Fallback["Deterministic Meeting & FTS5 Fallback"]
```

---

## Database Schema & SQLite FTS5 Design

All persistent workspace records live in SQLite (`PRAGMA foreign_keys=ON`, `PRAGMA journal_mode=WAL`, `PRAGMA busy_timeout=5000`). Although 8 demo meetings are seeded via `seeds/seed.py`, runtime creates, edits, imports, tasks, bookmarks, and deletes mutate real SQLite tables across restarts. Seeded rows carry a `seed_key` so `seed_database()` skips existing `seed_key` entries without overwriting user edits. In production startup, `python -m seeds.seed --if-empty` skips seeding whenever `COUNT(meetings) > 0` so deleted demo meetings are not recreated on restart; however, if *every* meeting in the database is deleted (`COUNT(meetings) == 0`), restarting with `--if-empty` will re-insert the 8 demo meetings.

```mermaid
erDiagram
    MEETINGS ||--o{ PARTICIPANTS : "owns"
    MEETINGS ||--o{ TRANSCRIPT_SEGMENTS : "contains"
    MEETINGS ||--o| SUMMARIES : "has (0..1 in DB; auto-created)"
    MEETINGS ||--o{ ACTION_ITEMS : "tracks"
    MEETINGS ||--o{ CHAPTERS : "outlines"
    MEETINGS ||--o{ BOOKMARKS : "owns"
    PARTICIPANTS ||--o{ TRANSCRIPT_SEGMENTS : "speaks"
    PARTICIPANTS o|--o{ ACTION_ITEMS : "assigned_to"
    TRANSCRIPT_SEGMENTS o|--o{ ACTION_ITEMS : "source_segment"
    TRANSCRIPT_SEGMENTS ||--o{ BOOKMARKS : "referenced_by"

    MEETINGS {
        int id PK
        string title
        datetime meeting_date
        int duration_ms
        string media_url "nullable"
        string source_type "seeded | imported | manual"
        string language "nullable"
        string seed_key UK "nullable"
        datetime created_at
        datetime updated_at
    }

    PARTICIPANTS {
        int id PK
        int meeting_id FK
        string name
        string email "nullable"
        string avatar_color "nullable"
        string role "nullable"
    }

    TRANSCRIPT_SEGMENTS {
        int id PK
        int meeting_id FK
        int participant_id FK
        int start_ms
        int end_ms
        int sequence_number "UK(meeting_id, sequence_number)"
        text text
    }

    SUMMARIES {
        int id PK
        int meeting_id FK "unique"
        text overview
        json key_points
        json decisions
        string generation_method "seeded | mock | manual | LLM"
        datetime updated_at
    }

    ACTION_ITEMS {
        int id PK
        int meeting_id FK
        int assignee_id FK "nullable, SET NULL"
        int source_segment_id FK "nullable, SET NULL"
        text description
        string status "pending | completed"
        date due_date "nullable"
        datetime completed_at "nullable"
        datetime created_at
        datetime updated_at
    }

    CHAPTERS {
        int id PK
        int meeting_id FK
        string title
        text description "nullable"
        int start_ms
        int end_ms
    }

    BOOKMARKS {
        int id PK
        int meeting_id FK
        int segment_id FK
        text note "nullable"
        datetime created_at
    }
```

### Integrity Rules & FTS5 Synchronization
- **Constraints & Cascades:** Parent-owned tables cascade on delete (`ON DELETE CASCADE`), while optional `action_items.assignee_id` and `action_items.source_segment_id` use `ON DELETE SET NULL`. `CHECK` constraints enforce non-negative durations, `end_ms > start_ms`, positive sequence numbers, valid enum statuses, and `UNIQUE (meeting_id, segment_id)` on bookmarks. Deleting transcript segments also cleans stale `source_segment_id` pointers inside `summaries.key_points` and `summaries.decisions` in the same transaction.
- **SQLite FTS5 Virtual Table (`transcript_segments_fts`):** Created in `0001_initial_schema.py` as an external-content FTS5 table (`content='transcript_segments'`, `content_rowid='id'`, `tokenize='unicode61'`) rather than an FK-constrained table. SQLite triggers (`AFTER INSERT`, `AFTER UPDATE OF text`, `AFTER DELETE`) keep the index synchronized during segment mutations, and `meeting_service.delete_meeting` explicitly deletes child `transcript_segments` before deleting the parent meeting so `AFTER DELETE` triggers fire reliably without enabling recursive triggers. Querying joins `transcript_segments_fts` against `transcript_segments`, `meetings`, and `participants` with `bm25()` ordering (falling back to parameterized `ILIKE` if FTS5 is unavailable) so global search results jump straight to `/meetings/{id}?t={start_ms}`.

For complete column specifications, composite indexes, and rationale, see [docs/database.md](docs/database.md).

---

## Playback State & Synchronization Lifecycle

Playback positions are stored as integer milliseconds (`currentTimeMs`, `durationMs`) to minimize floating-point rounding drift across `<audio>.currentTime` second conversions. **Actual stored React state** inside `PlaybackProvider` consists of `currentTimeMs`, `isPlaying`, `playbackRate` (`0.75 | 1 | 1.25 | 1.5 | 2`), and `audioError` (alongside `mode = mediaUrl && !audioError ? "audio" : "simulated"`). The diagram below maps those state values and event handlers into conceptual lifecycle states:

- When `mediaUrl` exists and loads cleanly, the `<audio>` element acts as the authoritative clock via `timeupdate`; on `error` or blocked playback, `audioError` switches playback to a single `100ms` `setInterval` using `performance.now()` deltas (cleaned up on pause, unmount, or meeting switch).
- Calling `seekTo(ms)` clamps to `[0, durationMs]`: if `clamped >= durationMs` while playing, playback stops cleanly; if `clamped < durationMs` while playing, active playback continues from the new position.
- Active segment lookup matches `currentTimeMs >= start_ms && currentTimeMs < end_ms`, scrolling smoothly unless the user scrolls manually away (restorable via **Follow Playback**).

```mermaid
stateDiagram-v2
    [*] --> Ready : Mount or meetingId / ?t=ms change (resets isPlaying=false, audioError=false)

    Ready --> AudioPlaying : play() with mediaUrl and !audioError
    Ready --> SimulatedPlaying : play() without mediaUrl or after audioError

    AudioPlaying --> Paused : pause() / Space shortcut
    SimulatedPlaying --> Paused : pause() / Space shortcut

    AudioPlaying --> SimulatedPlaying : audio error or play() rejected (audioError=true)
    AudioPlaying --> Completed : ended event / time >= durationMs
    SimulatedPlaying --> Completed : nextMs >= durationMs

    Paused --> AudioPlaying : play() with audio
    Paused --> SimulatedPlaying : play() without audio
    Completed --> AudioPlaying : play() resets currentTimeMs to 0
    Completed --> SimulatedPlaying : play() resets currentTimeMs to 0

    state "Seeking (seekTo / skipBy / timestamp / chapter / citation)" as Seeking
    Ready --> Seeking
    Paused --> Seeking
    AudioPlaying --> Seeking
    SimulatedPlaying --> Seeking
    Completed --> Seeking

    Seeking --> AudioPlaying : playing and clamped < durationMs (hasAudio)
    Seeking --> SimulatedPlaying : playing and clamped < durationMs (!hasAudio)
    Seeking --> Paused : stopped and clamped < durationMs
    Seeking --> Completed : clamped >= durationMs (sets isPlaying=false)
```

---

## AskFred AI Request Flow

Both the meeting-specific assistant (`POST /api/v1/meetings/{meeting_id}/ask`) and the Home/Library assistant (`POST /api/v1/ask`) share bounded JSON parsing (`16 KB`), `AskRequest` validation (`2–1000` trimmed chars, max 6 `user`/`assistant` turns), sliding-window per-client/global rate limiting, concurrency slots, `ASKFRED_SYSTEM_PROMPT` untrusted-data framing, and strict database citation resolution.

```mermaid
flowchart TD
    Q["User Submits Question (Meeting Notepad or Home / Library)"] --> Post["Frontend Calls POST /api/v1/meetings/{id}/ask or POST /api/v1/ask"]
    Post --> Bound["read_bounded_body (16 KB max) + Pydantic AskRequest Validation"]
    Bound -->|"Oversized / Invalid"| Err4xx["Return HTTP 413 or 422"]
    Bound --> Rate["SlidingWindowRateLimiter (Per-Client & Global RPM)"]
    Rate -->|"Limit Exceeded"| Err429["Return HTTP 429"]
    Rate --> Ctx["Retrieve SQLite Context (Bounded to ASKFRED_MAX_CONTEXT_CHARS)"]
    Ctx --> KeyCheck{"LLM_API_KEY Configured?"}
    KeyCheck -->|"No"| Fallback["Deterministic Summary / FTS5 Fallback"]
    KeyCheck -->|"Yes"| Slot["ProviderConcurrencyLimiter Slot -> call_chat_completion (Gemini)"]
    Slot -->|"Concurrency Saturated"| Err429
    Slot -->|"Timeout / HTTP Error / Malformed JSON"| Fallback
    Slot -->|"answered: false"| Unans["Return Honest Unanswerable Response (grounded: false)"]
    Slot -->|"answered: true"| Resolve["Resolve cited_sequences Against Loaded SQLite Segment IDs"]
    Resolve -->|"0 Valid Citations"| Fallback
    Resolve -->|">=1 Valid Citations"| Grounded["Return Grounded Answer + DB-Populated Citations"]
    Fallback --> Render["Render Answer & Provider Attribution Badge"]
    Unans --> Render
    Grounded --> Render
    Render --> Click["Click Citation -> seekTo(start_ms) & Highlight Segment"]
```

### Home Assistant vs. Meeting-Specific AskFred
- **Meeting-Specific AskFred** loads the single target meeting's metadata, summary, chapters, action items, and transcript turns (selecting top FTS5/chronological segments if a meeting exceeds `ASKFRED_MAX_CONTEXT_CHARS`), resolving citations by meeting `sequence_number`.
- **Home & Library Assistant (`POST /api/v1/ask`)** retrieves summaries and action items across the 8 most recent meetings plus FTS5-matched and recent transcript segments, returning cross-meeting citations (`meeting_id`, `meeting_title`, `start_ms`) that navigate to `/meetings/{meeting_id}?t={start_ms}`.
- **AI Trade-offs & Limitations:** Direct `httpx` Gemini calls with structured JSON parsing keep the backend simple without LangChain or an external vector store. Database resolution ensures citation metadata comes only from stored segments in the allowed scope, though it does not guarantee complete semantic faithfulness of the generated prose, and prompt rules reduce rather than completely eliminate prompt injection inside untrusted transcripts.

---

## Repository Structure

```text
fireflies_clone/
├── backend/
│   ├── alembic/                  # Alembic env & 0001_initial_schema migration (tables + FTS5 triggers)
│   ├── app/
│   │   ├── core/                 # Settings, structured exceptions, rate/concurrency limiters, request caps
│   │   ├── models/               # SQLAlchemy 2.0 ORM models (7 relational tables)
│   │   ├── routers/              # FastAPI routers (/api/v1/* and /health)
│   │   ├── schemas/              # Pydantic v2 request/response contracts
│   │   ├── services/             # Business logic, FTS5 search, import/export, LLM client & AskFred
│   │   ├── utils/                # Transcript parser (.txt/.json/Fireflies exports) & timestamp formatting
│   │   ├── database.py           # SQLite engine, WAL/FK/busy_timeout pragma setup, SessionLocal
│   │   └── main.py               # FastAPI app wiring & CORS
│   ├── seeds/                    # Idempotent demo seeder (`--if-empty`, `--refresh-seeded`) & 8 meetings
│   ├── tests/                    # pytest integration, AskFred, DB constraints & audit hardening tests
│   ├── railway.toml              # Railway production start & healthcheck config
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── public/audio/             # Flagship static sample WAV audio (`sprint-planning-sample.wav`)
│   ├── src/
│   │   ├── app/                  # Next.js App Router pages (/, /meetings, /meetings/[id], /search, /settings, /integrations)
│   │   ├── components/           # Shared AppShell, left rail, TopHeaderBar, ProfilePopover, Modal
│   │   ├── features/             # Domain modules (home, meetings, notepad, playback, transcript, askfred, summary, action-items, chapters, search)
│   │   ├── hooks/                # Debounce & keyboard utility hooks
│   │   ├── lib/                  # Typed REST client (`api.ts`) & date/time/clipboard formatters
│   │   ├── providers/            # TanStack Query & Toast providers
│   │   └── types/                # TypeScript API contracts
│   ├── tests/                    # Vitest unit tests & Playwright E2E suite
│   ├── package.json
│   └── .env.example
├── docs/                         # Product research, API spec, DB schema, architecture & README screenshots
└── README.md
```

---

## Local Setup

### Prerequisites
- **Python 3.11+** (tested on Python 3.13)
- **Node.js 20+** and `npm`

### 1. Clone the Repository
```bash
git clone https://github.com/AdityaKundlas/fireflies_clone.git
cd fireflies_clone
```

### 2. Backend Setup (FastAPI + SQLite)
**Windows (PowerShell):**
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
alembic upgrade head
python -m seeds.seed
uvicorn app.main:app --reload --port 8000
```

**macOS / Linux:**
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
alembic upgrade head
python -m seeds.seed
uvicorn app.main:app --reload --port 8000
```

> **Note:** Setting `LLM_API_KEY` in `backend/.env` is optional for local development. Without it, AskFred operates transparently using its deterministic `Meeting Data Fallback` and `Transcript Search Fallback` modes.

### 3. Frontend Setup (Next.js)
In a separate terminal:
```bash
cd frontend
npm install
cp .env.example .env.local   # On Windows PowerShell: Copy-Item .env.example .env.local
npm run dev
```

Open **http://localhost:3000** in your browser. Interactive API documentation (Swagger UI) is available at **http://localhost:8000/docs**.

---

## Environment Variables

### Backend (`backend/.env`) — Server-Only
| Variable | Purpose | Example Value | Required |
| :--- | :--- | :--- | :--- |
| `DATABASE_URL` | SQLite file path | `sqlite:///./data/meetings.db` | Yes |
| `FRONTEND_URL` | Allowed CORS origin(s) (comma-separated supported) | `http://localhost:3000` | Yes |
| `ENVIRONMENT` | `development` or `production` | `development` | Yes |
| `API_V1_PREFIX` | REST route prefix | `/api/v1` | Optional |
| `MAX_IMPORT_BYTES` | Maximum transcript upload size (bytes) | `2097152` | Optional |
| `LLM_API_KEY` | Google AI Studio Gemini API key (**never exposed to frontend**) | *(empty for fallback)* | Optional |
| `LLM_BASE_URL` | OpenAI-compatible Gemini endpoint | `https://generativelanguage.googleapis.com/v1beta/openai` | Optional |
| `LLM_MODEL` | Gemini model ID | `gemini-3.5-flash-lite` | Optional |
| `LLM_TIMEOUT_SECONDS` | Provider HTTP timeout | `20` | Optional |
| `LLM_MAX_OUTPUT_TOKENS` | Max response tokens | `1024` | Optional |
| `ASKFRED_RATE_LIMIT_PER_CLIENT_PER_MINUTE` | Per-IP sliding-window RPM limit | `10` | Optional |
| `ASKFRED_RATE_LIMIT_GLOBAL_PER_MINUTE` | Global backend AskFred RPM limit | `12` | Optional |
| `ASKFRED_MAX_CONCURRENT_REQUESTS` | Max concurrent upstream LLM calls | `4` | Optional |
| `ASKFRED_MAX_CONTEXT_CHARS` | Max prompt context character budget | `24000` | Optional |
| `TRUST_PROXY_HEADERS` | Read first `X-Forwarded-For` hop behind a trusted reverse proxy | `false` (`true` on Railway only if proxy forwards client IP reliably) | Optional |

### Frontend (`frontend/.env.local`)
| Variable | Purpose | Example Value | Required |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | Base URL for FastAPI REST endpoints (includes `/api/v1`) | `http://localhost:8000/api/v1` | Yes |

---

## API Overview

Full request/response schemas are documented in [docs/api.md](docs/api.md) and live OpenAPI `/docs`:

- **Health:** `GET /health`
- **Meetings & Import:** `GET|POST /api/v1/meetings`, `GET|PATCH|DELETE /api/v1/meetings/{id}`, `POST /api/v1/meetings/import/preview`, `POST /api/v1/meetings/import`
- **Transcripts:** `GET|POST /api/v1/meetings/{id}/transcript`, `PATCH|DELETE /api/v1/meetings/{id}/transcript/{segment_id}`
- **Intelligence (Summaries, Chapters, Action Items):** `GET|PATCH /api/v1/meetings/{id}/summary`, `POST /api/v1/meetings/{id}/summary/generate`, `GET|POST /api/v1/meetings/{id}/chapters`, `PATCH|DELETE /api/v1/meetings/{id}/chapters/{chapter_id}`, `GET|POST /api/v1/meetings/{id}/action-items`, `PATCH|DELETE /api/v1/action-items/{id}`
- **Bonus (Search, Bookmarks, Export, AskFred):** `GET /api/v1/search`, `GET|POST /api/v1/meetings/{id}/bookmarks`, `DELETE /api/v1/bookmarks/{id}`, `GET /api/v1/meetings/{id}/export`, `POST /api/v1/meetings/{id}/ask`, `POST /api/v1/ask`

---

## Testing

All suites passed after the final audit stabilization fixes:

| Suite | Command | Verified Result | What It Covers |
| :--- | :--- | :--- | :--- |
| **Backend (`pytest`)** | `.\.venv\Scripts\python.exe -m pytest -q` (from `backend`) | **38 passed**, 0 failed | Meetings/import CRUD & atomic rollbacks, DB constraints & cascades, FTS5 search/bookmarks/exports, AskFred mocked Gemini + fallback + rate limiting, audit hardening & `--if-empty` seed preservation |
| **TypeScript** | `npm run typecheck` (from `frontend`) | **0 errors** | Strict TypeScript type safety across app routes, hooks, and API types |
| **Frontend Unit (`Vitest`)** | `npm run test:unit` (from `frontend`) | **16 passed** (3 files) | Playback clamping & active segment lookup, transcript match offsets, timezone date filters & clipboard helper, AskFred question/history utils |
| **ESLint** | `npm run lint` (from `frontend`) | **0 warnings, 0 errors** | Next.js & React Hook lint rules |
| **Production Build** | `npm run build` (from `frontend`) | **Passed** | Static & dynamic Next.js route compilation |
| **Playwright E2E** | `npx playwright test` (isolated `:8010`/`:3010` + temp SQLite DB) | **7 passed**, 0 failed | Filtering, playback sync, search highlights, action items, import/edit/delete, global search, `Asia/Kolkata` & `America/New_York` timezone regressions, responsive viewports (`390`–`1920px`), AskFred isolation & error retry, invalid route fallback |

---

## Engineering Decisions & Trade-offs

- **FastAPI over Heavier Frameworks:** Chosen for this API-focused Next.js companion because Pydantic v2 request/response schemas align cleanly with TypeScript contracts, async/sync handlers simplify bounded file streaming and `httpx` Gemini calls, and OpenAPI/Swagger docs come built-in without unused server templating or admin layers.
- **SQLite + FTS5 Modular Monolith over Postgres / Vector DB:** Keeps deployment zero-cost and single-node with ACID transactions, relational foreign-key enforcement, WAL concurrency improvements, and `unicode61` `BM25` search inside one database file without external infrastructure. Becomes a bottleneck under multi-writer horizontal scaling.
- **Railway Persistent Volume over Ephemeral Free Hosts:** Free PaaS containers (such as Render Free) wipe local disks on sleep/redeploy; mounting a persistent `/data` volume keeps SQLite writes intact across restarts while accepting single-instance scaling limits.
- **Integer Milliseconds & Single Authoritative Clock:** Storing `start_ms` / `end_ms` / `duration_ms` as integers reduces rounding drift across second/millisecond conversions, and delegating timing to `<audio>` when media exists avoids competing `setInterval` clocks.
- **Database-Validated Citations & Deterministic Fallback:** Resolving `cited_sequences` solely from SQLite records blocks nonexistent or cross-meeting IDs from reaching the UI and degrades transparently to deterministic search/summary fallback on missing keys, timeouts, or provider quota errors.
- **Session-Scoped AskFred History:** Storing Q&A conversation threads in a bounded client-side `Map` keyed by `"home"`, `"library"`, or `meetingId` isolates chats without schema bloat, trading off persistence across full page reloads.

---

## Assumptions & Known Limitations

- **Single Demonstration User:** Opens directly into a default workspace (`Aditya`) without real login/authentication or multi-user permissions.
- **Seeded Demo Content & Playback Audio:** Initial workspace data is seeded from `backend/seeds/data/meetings_seed.py`; Meeting #1 plays a bundled synthetic audio file (`sprint-planning-sample.wav`) while remaining meetings clearly indicate `Simulated Playback`.
- **Unsupported External Integrations:** Live meeting recording, speech-to-text, calendar sync, CRM/Slack/email connectors, and team sharing are out of scope and intentionally represented as honest placeholders.
- **Single-Instance Rate Limiting & Free-Tier Hosting:** AskFred's sliding-window rate limiter and concurrency gate live in process memory (single Uvicorn worker) and reset on server restart; free-tier hosts sleep after idle periods, causing brief cold-start latency on first request, and live Gemini responses depend on free-tier quota limits.

---

## Free Deployment Architecture (₹0)

Hosted at **$0 cost** with no credit card or paid plan attached:
- **Public Frontend (Vercel Hobby — `$0/month`):** [https://fireflies-clone-six-phi.vercel.app](https://fireflies-clone-six-phi.vercel.app) (`Root Directory: frontend`, auto-deployed via GitHub, `NEXT_PUBLIC_API_URL=https://firefliesclone-production-f0fbfc6f.up.railway.app/api/v1`). Subject to Vercel Hobby personal/non-commercial terms (`100 GB` Fast Data Transfer/month).
- **Public Backend & Persistent SQLite (Railway Limited Trial — `$0` / `$5.00` credit / 30 days, no card):** [https://firefliesclone-production-f0fbfc6f.up.railway.app](https://firefliesclone-production-f0fbfc6f.up.railway.app) · [Swagger API Docs](https://firefliesclone-production-f0fbfc6f.up.railway.app/docs) (`Root Directory: backend`, persistent volume mounted at `/data` with `DATABASE_URL=sqlite:////data/meetings.db`, runtime boot `alembic upgrade head && python -m seeds.seed --if-empty && uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}` on port `8080`, `TRUST_PROXY_HEADERS=true`; `/data` volume persistence verified across container restarts). *Limitation:* Railway's Trial expires after 30 days or once `$5.00` credits are consumed unless moved to a Free/Hobby tier. [backend/railway.toml](backend/railway.toml) mirrors the build/start configuration in the repo.
- **Additional Documentation:** [Architecture](docs/architecture.md) · [Database Schema](docs/database.md) · [REST API Reference](docs/api.md) · [Engineering Decisions](docs/decisions.md) · [Product Research](docs/product-research.md)
