# System Architecture

## 1. High-Level Architecture (HLD)

The application is structured as a **modular monolith** with strict separation between a Next.js App Router frontend and a FastAPI + SQLite REST backend.

```text
+-------------------------------------------------------------------+
|                        User Browser                               |
|  Next.js 15+ (App Router, TypeScript Strict, Tailwind CSS)        |
|  - TanStack Query (Server State & Optimistic Mutations)           |
|  - PlaybackContext (Single Source of Truth for Audio/Clock)       |
|  - URL Search Params (Filters, Pagination, ?t=ms Deep Links)      |
+-------------------------------------------------------------------+
                                 |
                    HTTPS / REST / JSON (/api/v1)
                                 |
                                 v
+-------------------------------------------------------------------+
|                       FastAPI Backend                             |
|  - Pydantic v2 Request/Response Schemas                           |
|  - Domain Routers (/meetings, /transcript, /summary, /chapters,   |
|                    /action-items, /bookmarks, /search, /export)   |
|  - Service Layer (Transactional Business Logic & Validation)      |
|  - SQLAlchemy 2.0 ORM + Alembic Migrations                        |
+-------------------------------------------------------------------+
                                 |
                                 v
+-------------------------------------------------------------------+
|                   SQLite Database (WAL + FK ON)                   |
|  - Relational Tables (meetings, participants, transcript_segments,|
|    summaries, action_items, chapters, bookmarks)                  |
|  - FTS5 Virtual Table (transcript_segments_fts for BM25 search)   |
+-------------------------------------------------------------------+
```

---

## 2. Low-Level Backend Architecture (LLD)

### Request Lifecycle
```text
HTTP Request
  -> FastAPI Router (thin controller: parses path/query/body, resolves DB session)
  -> Pydantic Schema Validation (types, ranges, enums -> 422 on invalid input)
  -> Service Function (business rules, cross-meeting FK checks, transaction boundary)
  -> SQLAlchemy 2.0 Session (parameterized queries, eager loading to prevent N+1)
  -> SQLite (WAL mode, busy_timeout=5000, foreign_keys=ON)
  -> Pydantic Response Schema
  -> HTTP Response (200 / 201 / 204 / 400 / 404 / 409 / 422)
```

### Service Modules (`backend/app/services/`)
- `meeting_service.py`: Paginated/filtered listing (`q`, `participant`, `date_from`, `date_to`, `source_type`, `sort`), single-meeting hydrated detail fetch (avoiding N+1 via `selectinload`), metadata updates, cascade deletion.
- `import_service.py`: Orchestrates format detection (`.txt`, `.json`), size/content validation, participant deduplication, duration calculation, atomic transaction insertion of `Meeting + Participants + TranscriptSegments + extractive Summary`, and FTS5 sync.
- `transcript_service.py`: Segment creation, inline text/timestamp updates, boundary checks (`0 <= start_ms < end_ms <= meeting.duration_ms`), same-meeting participant validation, FTS5 sync.
- `summary_service.py`: Fetch/update `overview`, `key_points`, `decisions`, validate any referenced `source_segment_id` belongs to the same meeting, and deterministic extractive summary generation (without overwriting user edits unless `force=true`).
- `chapter_service.py`: CRUD for timestamped chapters with boundary validation against `meeting.duration_ms`.
- `action_item_service.py`: CRUD, assignee & `source_segment_id` cross-meeting integrity checks, status transitions (`pending <-> completed` managing `completed_at`).
- `bookmark_service.py`: Create/list/delete segment bookmarks, duplicate prevention (`409 Conflict` or idempotent handling).
- `search_service.py`: Global full-text search using SQLite FTS5 `BM25` ranking + `snippet()`, sanitized query escaping to prevent FTS syntax errors, with parameterized `LIKE` fallback.
- `export_service.py`: Generates structured Markdown (`.md`) and Plain Text (`.txt`) exports from hydrated meeting data.

---

## 3. Frontend Component Hierarchy

```text
RootLayout (Providers: QueryClientProvider, ToastProvider)
└── AppShell (SidebarRail + TopCommandBar + GlobalSearchDialog[Ctrl+K])
    ├── /meetings (MeetingsLibraryPage)
    │   ├── ChannelsSidebar (All Meetings | My Meetings | Uploads)
    │   ├── MeetingsFilterBar (Debounced Search, Participant, Date Range, Sort)
    │   ├── MeetingsList (Date-grouped rows, hover context menu, pagination)
    │   ├── MeetingDetailsDrawer (Quick metadata & summary preview)
    │   └── Dialogs (Create/ImportMeetingDialog, EditMeetingDialog, DeleteConfirmDialog)
    │
    ├── /meetings/[id] (MeetingNotepadPage)
    │   └── PlaybackProvider (keyed by meetingId, reads ?t=ms)
    │       ├── NotepadHeader (Breadcrumb, Title, Metadata, Export, Copy Link, ... Menu)
    │       ├── NotepadUtilityRail (Collapsed icons / Expanded Index, Bookmarks, Info)
    │       ├── Resizable/Split Workspace
    │       │   ├── LeftPanel: Summary & Intelligence
    │       │   │   ├── SummarySection (Overview, Key Points, Decisions + Timestamp Chips)
    │       │   │   ├── ChaptersSection (Timestamp-linked chapters + Topics)
    │       │   │   └── ActionItemsSection (CRUD, Complete toggle, Assignee, Source Timestamp)
    │       │   └── RightPanel: Transcript & AskFred (`TranscriptPanel`)
    │       │       ├── TranscriptSearchBar (Match count, Next/Prev, Speaker Filter)
    │       │       ├── TranscriptList (Auto-scroll manager + Follow Playback pill)
    │       │       │   └── TranscriptSegmentRow (Avatar, Speaker, Timestamp, Inline Edit, Bookmark)
    │       │       └── AskFredPanel (Suggested Questions, Citations, Composer, `useAskFredConversation`)
    │       └── MediaPlayerBar (Audio element or Simulated Clock, Play/Pause, Seek, Speed, Markers)
    │
    ├── /search (Dedicated Global Search View)
    ├── /integrations (Fireflies-styled Integrations Catalog — Coming Soon)
    └── /settings (Workspace & Audio Preferences — Demo Mode / Coming Soon)
```

---

## 4. Key Data Flows & Sequence Diagrams

### 4.1 Bidirectional Transcript-Player Synchronization
```text
User clicks Transcript Segment (start_ms = 508000)
  -> PlaybackContext.seekTo(508000)
     -> If audio mode: audioRef.current.currentTime = 508.0
     -> Else simulated mode: basePositionMs = 508000; update state immediately
  -> currentTimeMs updates to 508000
  -> Active segment selector finds segment where start_ms <= currentTimeMs < end_ms
  -> Segment row receives active highlight style
  -> URL query (?t=508000) can be copied for deep linking

Audio plays / Simulated timer ticks (every ~100ms via requestAnimationFrame / interval)
  -> PlaybackContext updates currentTimeMs
  -> Active segment ID changes
  -> If autoScrollEnabled == true: TranscriptList smoothly scrolls active row into view
  -> If user scrolls manually: autoScrollEnabled = false; "Follow Playback" pill appears
```

### 4.2 Atomic Transcript Import Flow
```text
Browser (ImportMeetingDialog)
  |-- 1. Upload/paste TXT or JSON -> local preview (optional) or POST /api/v1/meetings/import
  v
FastAPI (import_service)
  |-- 2. Validate file size (<= 2MB), format, non-empty dialogue, timestamp order
  |-- 3. BEGIN TRANSACTION
  |-- 4. INSERT meeting (calculate duration_ms from max segment end_ms)
  |-- 5. INSERT deduplicated participants (assign deterministic avatar colors)
  |-- 6. INSERT transcript_segments (1..N)
  |-- 7. INSERT initial extractive summary (generation_method="mock")
  |-- 8. SYNC FTS5 index (if FTS5 enabled)
  |-- 9. COMMIT (or ROLLBACK completely on any validation/DB error)
  v
Browser
  |-- 10. Invalidate ["meetings"] query & navigate to /meetings/{newId}
```

---

## 5. Deployment Architecture

- **Frontend:** Next.js deployed on Vercel (or Render/Node host), configured with `NEXT_PUBLIC_API_URL=https://<backend-host>/api/v1`. Sample audio file for the flagship meeting served statically from `frontend/public/audio/` (or backend static mount) so zero external object storage is required.
- **Backend:** Single-instance FastAPI + Uvicorn container/service on a platform supporting persistent disk (e.g., Render Web Service with Persistent Disk or Railway Volume) mounted at `/data`.
- **Database:** `DATABASE_URL=sqlite:////data/meetings.db` stored on the persistent volume. Startup runs `alembic upgrade head` (and optionally idempotent seed only via explicit CLI/deploy command or safe non-destructive check), ensuring user mutations survive restarts.
- **CORS:** FastAPI `CORSMiddleware` restricts `allow_origins` to `[settings.FRONTEND_URL]` (plus `http://localhost:3000` in development).
- **AskFred Backend Environment Variables:** Configure `LLM_API_KEY` (Google AI Studio secret, backend-only), `LLM_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai`, `LLM_MODEL=gemini-3.5-flash-lite`, `LLM_TIMEOUT_SECONDS=20`, `LLM_MAX_OUTPUT_TOKENS=1024`, `ASKFRED_RATE_LIMIT_PER_CLIENT_PER_MINUTE=10`, `ASKFRED_RATE_LIMIT_GLOBAL_PER_MINUTE=12`, and `TRUST_PROXY_HEADERS` (according to hosting proxy topology).

---

## 6. AskFred Grounded Q&A Flow

1. **Request & Safeguards (`routers/ask.py`, `core/rate_limiter.py`):** Validates raw payload size (`<= 16 KB`), strict `AskRequest` schema (`extra="forbid"`, `2..1000` chars, `<= 6` history turns), and enforces thread-safe bounded-memory sliding-window per-client & global rate limits (`TRUST_PROXY_HEADERS=false` by default to reject spoofed `X-Forwarded-For`).
2. **Context Construction (`services/ask_service.py`):** Loads strictly the target `meeting_id`'s metadata, participants, chapters, summary/decisions, action items, and `[seq=N | MM:SS | Speaker]` transcript turns. Full transcripts within `ASKFRED_MAX_CONTEXT_CHARS` (`24,000`) are passed whole; oversized transcripts select FTS5 + keyword-matched turns and neighboring context with an explicit subset disclosure.
3. **LLM Call & Citation Validation (`services/llm_client.py`):** Calls the configured OpenAI-compatible Gemini endpoint over `httpx` inside a bounded concurrency slot (`<= 4` concurrent calls, no automatic retries that waste free-tier quota). Parses strict `{answered, answer, cited_sequences}` JSON and resolves `cited_sequences` solely from SQLite rows for that `meeting_id`. If all citations are invalid, the LLM output is discarded and fallback runs.
4. **Intelligent Deterministic Fallback:** When `LLM_API_KEY` is missing or the provider times out / hits quota / returns invalid output, `ask_service` routes overview, decision, action-item, deadline, topic, speaker-specific, and keyword questions to stored meeting intelligence + scoped SQLite FTS5/token matching, returning explicitly labeled `Meeting Data Fallback` or `Transcript Search Fallback` responses (or honest unanswerable replies when evidence is insufficient).
5. **Frontend Conversation State (`useAskFredConversation`):** Session-scoped in-memory map keyed by `meetingId` with request-epoch guards prevents stale responses after `New Chat` or cross-meeting navigation, preserves AskFred threads when switching between `Transcript` and `AskFred` tabs, and connects clickable citations directly to `PlaybackContext.seekTo` + transcript scrolling.
